import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, needsConsent } from "@/server/session";
import { LlmError, llmConfigured } from "@/server/llm";
import { MAX_MESSAGE_CHARS, runChat } from "@/server/services/chat";

export const maxDuration = 120;

const body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(MAX_MESSAGE_CHARS * 2) })).min(1).max(60),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 });
  if (needsConsent(session)) return NextResponse.json({ error: "Para usar o chat, aceite o combinado de dados em Perfil." }, { status: 403 });
  if (!llmConfigured()) return NextResponse.json({ error: "A IA não está configurada neste servidor." }, { status: 503 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Mensagem inválida." }, { status: 400 });

  try {
    const u = session.user as typeof session.user & { timezone?: string };
    return NextResponse.json(await runChat({ id: u.id, name: u.name, timezone: u.timezone }, parsed.data.messages));
  } catch (e) {
    if (e instanceof LlmError) {
      const status = e.kind === "quota" ? 429 : e.kind === "config" ? 503 : e.kind === "invalid" ? 400 : 502;
      return NextResponse.json({ error: e.message }, { status });
    }
    console.error("[chat] erro inesperado", e);
    return NextResponse.json({ error: "Algo deu errado. Tente novamente." }, { status: 500 });
  }
}
