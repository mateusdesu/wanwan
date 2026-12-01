// Cliente LLM (OpenRouter) com dois caminhos:
//   1) `complete`/`callModel` — chamada única de chat completions, usada pela importação de planilha (JSON).
//   2) `chatModel` — provider do Vercel AI SDK, usado pelo agente de chat (tool calling em loop).
//
// Privacidade: os dados de saúde vão para um terceiro. Por isso enviamos `provider.zdr = true`
// (só endpoints com Zero Data Retention) e `data_collection: "deny"`.
//
// Modelo: LLM_TEXT_MODEL (padrão openai/gpt-6-luna) com fallback automático para LLM_FALLBACK_MODEL
// (padrão anthropic/claude-haiku-4.5, que tem endpoints ZDR) — a OpenRouter tenta o próximo da lista
// se o primeiro não tiver endpoint elegível/disponível.

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ToolDef = { type: "function"; function: { name: string; description: string; parameters: Record<string, unknown> } };

export type LlmResult = {
  message: { content: string | null; tool_calls?: ToolCall[] };
  model: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
};

export class LlmError extends Error {
  constructor(message: string, readonly kind: "config" | "quota" | "upstream" | "invalid" = "upstream") {
    super(message);
  }
}

export const llmConfigured = () => !!process.env.OPENROUTER_API_KEY;

export const textModels = () =>
  [process.env.LLM_TEXT_MODEL || "openai/gpt-6-luna", process.env.LLM_FALLBACK_MODEL || "anthropic/claude-haiku-4.5"].filter(
    (m, i, a) => a.indexOf(m) === i,
  );

type CallOpts = {
  messages: ChatMessage[];
  tools?: ToolDef[];
  json?: boolean; // força resposta JSON
  maxTokens?: number;
  timeoutMs?: number;
};

/** Uma chamada ao modelo. Não registra uso — use `complete()` para isso. */
export async function callModel(o: CallOpts): Promise<LlmResult> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new LlmError("OPENROUTER_API_KEY não configurada.", "config");

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "x-title": "Wanwan" },
    signal: AbortSignal.timeout(o.timeoutMs ?? 60_000),
    body: JSON.stringify({
      models: textModels(),
      messages: o.messages,
      ...(o.tools?.length ? { tools: o.tools, tool_choice: "auto" } : {}),
      ...(o.json ? { response_format: { type: "json_object" } } : {}),
      max_tokens: o.maxTokens ?? 2000,
      // Sem `temperature`: o endpoint ZDR do gpt-6-luna não aceita o parâmetro e, com require_parameters,
      // a OpenRouter o descartaria, caindo sempre no fallback.
      reasoning: { enabled: false }, // respostas rápidas/baratas; o raciocínio extra não compensa aqui
      provider: { zdr: true, data_collection: "deny", require_parameters: !!(o.tools?.length || o.json) },
    }),
  }).catch((e: unknown) => {
    throw new LlmError(e instanceof Error && e.name === "TimeoutError" ? "A IA demorou demais para responder." : "Não consegui falar com a IA.");
  });

  const body = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    model?: string;
    choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  } | null;

  const message = body?.choices?.[0]?.message;
  if (!res.ok || !message) {
    console.error("[llm] erro", res.status, body?.error?.message?.slice(0, 300));
    throw new LlmError("A IA não está disponível no momento. Tente novamente em instantes.");
  }
  return {
    message: { content: message.content ?? null, tool_calls: message.tool_calls },
    model: body?.model ?? textModels()[0],
    tokensIn: body?.usage?.prompt_tokens ?? 0,
    tokensOut: body?.usage?.completion_tokens ?? 0,
    costUsd: body?.usage?.cost ?? 0,
  };
}

// ---------- uso e cota (tabela ai_usage) ----------

export const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 150; // chamadas ao modelo por usuário/dia

async function usage() {
  // import tardio: permite testar o cliente sem banco
  const [{ db }, schema, orm] = await Promise.all([import("./db"), import("./db/schema"), import("drizzle-orm")]);
  return { db, ...schema, ...orm };
}

export async function assertQuota(userId: string) {
  const { db, aiUsage, and, eq, gte, sql } = await usage();
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(aiUsage).where(and(eq(aiUsage.userId, userId), gte(aiUsage.createdAt, since)));
  if ((r?.n ?? 0) >= DAILY_LIMIT) throw new LlmError("Você atingiu o limite diário de uso da IA. Volte amanhã.", "quota");
}

export async function recordUsage(userId: string, feature: string, data: { model: string; tokensIn: number; tokensOut: number; costUsd: number }) {
  try {
    const { db, aiUsage } = await usage();
    await db.insert(aiUsage).values({
      userId, feature, model: data.model, tokensIn: data.tokensIn, tokensOut: data.tokensOut, costUsd: String(data.costUsd),
    });
  } catch (e) {
    console.error("[llm] falha ao registrar uso", e); // nunca derruba a resposta ao usuário
  }
}

/** Chamada completa: checa cota, chama o modelo e registra uso/custo. */
export async function complete(userId: string, feature: string, o: CallOpts): Promise<LlmResult> {
  await assertQuota(userId);
  const r = await callModel(o);
  await recordUsage(userId, feature, { model: r.model, tokensIn: r.tokensIn, tokensOut: r.tokensOut, costUsd: r.costUsd });
  return r;
}

// ---------- provider do Vercel AI SDK (agente de chat) ----------

// O `@ai-sdk/openai-compatible` fala o formato OpenAI; a OpenRouter é compatível.
// `transformRequestBody` injeta os campos específicos da OpenRouter (lista `models` p/ fallback,
// `provider.zdr` e `reasoning`). GPT-6 Luna exige reasoning "none" para tool calling — `enabled:false`
// desativa o raciocínio e atende a isso.
const openrouterProvider = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: () => process.env.OPENROUTER_API_KEY ?? "",
  headers: { "x-title": "Wanwan" },
  transformRequestBody: (body) => ({
    ...body,
    model: undefined,
    models: textModels(),
    reasoning: { enabled: false },
    provider: { zdr: true, data_collection: "deny", require_parameters: true },
  }),
  metadataExtractor: {
    extractMetadata: async ({ parsedBody }) => {
      const b = parsedBody as { model?: string; usage?: { cost?: number } } | undefined;
      return { openrouter: { model: b?.model, cost: typeof b?.usage?.cost === "number" ? b.usage.cost : 0 } };
    },
    createStreamExtractor: () => ({ processChunk() {}, buildMetadata() { return undefined; } }),
  },
});

/** Modelo de linguagem do AI SDK apontando para a OpenRouter (usa o modelo principal da lista). */
export const chatModel = () => openrouterProvider(textModels()[0]);

/** Extrai o primeiro objeto JSON de um texto (modelos às vezes embrulham em ```json). */
export function parseJsonLoose<T = unknown>(text: string | null): T {
  if (!text) throw new LlmError("Resposta vazia da IA.", "invalid");
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(t) as T;
  } catch {
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) {
      try { return JSON.parse(t.slice(a, b + 1)) as T; } catch { /* cai no erro abaixo */ }
    }
    throw new LlmError("A IA devolveu uma resposta que não consegui interpretar.", "invalid");
  }
}
