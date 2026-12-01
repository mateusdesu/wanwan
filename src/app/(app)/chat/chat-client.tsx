"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { chatKey, clearChatHistory } from "@/lib/chat-storage";
import { ArrowUp, ArrowUpLeft, CalendarCheck, Check, Droplet, SquarePen, Trash2 } from "lucide-react";

type Action = { kind: "logged" | "plan" | "water" | "removed"; text: string };
type Msg = { role: "user" | "assistant"; content: string; actions?: Action[]; error?: boolean };

// Conversa só na sessão da aba (chave por conta, ver chat-storage): dados de saúde não ficam no aparelho depois de fechar
const ICON = { logged: Check, plan: CalendarCheck, water: Droplet, removed: Trash2 } satisfies Record<Action["kind"], unknown>;
const SUGGESTIONS = [
  "Comi 2 ovos mexidos e um pão francês no café",
  "Bebi 500 ml de água",
  "O que tenho no jantar do meu plano?",
  "Como foi minha semana?",
];

/** Renderiza **negrito** e quebras de linha; o resto é texto puro (sem HTML do modelo). */
function Text({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <p key={i} className={line.trim() ? "" : "h-2"}>
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith("**") && part.endsWith("**") ? <b key={j}>{part.slice(2, -2)}</b> : part,
          )}
        </p>
      ))}
    </>
  );
}

export function ChatClient({ persona = false, userId }: { persona?: boolean; userId: string }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  // respostas que chegam depois de "Nova conversa" não podem ressuscitar a conversa antiga
  const generation = useRef(0);
  const storageKey = chatKey(userId);
  // só grava no storage depois de ler: antes, o primeiro render gravava [] por cima da conversa salva
  const restored = useRef(false);

  useEffect(() => {
    try {
      sessionStorage.removeItem("wanwan-chat-v1"); // chave antiga, sem separar contas
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        // Adia o setState para fora do corpo síncrono do effect (regra react-hooks/set-state-in-effect):
        // restaura o histórico após a hidratação, sem causar render em cascata.
        const id = setTimeout(() => { setMessages(JSON.parse(saved)); restored.current = true; }, 0);
        return () => clearTimeout(id);
      }
    } catch { /* ignora */ }
    restored.current = true;
  }, [storageKey]);
  useEffect(() => {
    if (restored.current) { try { sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-40))); } catch { /* ignora */ } }
    if (messages.length === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages, loading, storageKey]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const my = ++generation.current;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    // prazo: sem isso, uma chamada pendurada deixa os pontinhos para sempre
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 95_000);
    const stale = () => my !== generation.current;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })) }),
        signal: ctl.signal,
      });
      if (stale()) return;
      if (res.status === 401) { restored.current = false; clearChatHistory(); setMessages([]); return router.replace("/login"); } // sessão expirada: a conversa não pode reaparecer depois
      const data = (await res.json().catch(() => ({}))) as { reply?: string; actions?: Action[]; error?: string };
      if (stale()) return;
      if (!res.ok || !data.reply) {
        setMessages([...next, { role: "assistant", content: data.error ?? "Não consegui responder agora.", error: true }]);
      } else {
        setMessages([...next, { role: "assistant", content: data.reply, actions: data.actions }]);
        if (data.actions?.length) router.refresh(); // atualiza "Hoje"/"Plano" quando algo foi registrado
      }
    } catch {
      if (stale()) return;
      setInput((prev) => prev || content); // devolve o texto para a pessoa não redigitar
      setMessages([...next.slice(0, -1), { role: "assistant", content: ctl.signal.aborted ? "A resposta demorou demais. Tente enviar de novo." : "Sem conexão. Tente novamente.", error: true }]);
    } finally {
      clearTimeout(timer);
      if (!stale()) setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-5rem)]">
      <header className="flex items-center justify-between gap-3 pb-4">
        <h1 className="title-large">{persona ? "Wanwan" : "Chat"}</h1>
        {messages.length > 0 && (
          <button className="btn-plain" onClick={() => { generation.current++; setMessages([]); setLoading(false); }}><SquarePen size={18} aria-hidden />Nova conversa</button>
        )}
      </header>

      <div className="flex-1 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <p className="px-4 text-muted">{persona ? "Oi, eu sou o Wanwan! Me conta o que você comeu ou pergunta sobre seu plano. Eu anoto com você." : "Escreva o que você comeu ou pergunte sobre o plano. A IA registra e responde."}</p>
            <ul className="card divide-y divide-border !py-1">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left active:opacity-50" onClick={() => send(s)}>
                    {s}<ArrowUpLeft size={18} className="shrink-0 text-brand" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <p className="px-4 text-xs text-muted">A IA pode errar quantidades, então confira os registros. Ela não substitui nutricionista nem médico.</p>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] space-y-2 rounded-[1.25rem] px-4 py-2.5 lg:max-w-[75%] ${
              m.role === "user" ? "bg-brand text-on-brand" : m.error ? "border border-over bg-card text-over" : "bg-card"
            }`}>
              <span className="sr-only">{m.role === "user" ? "Você:" : persona ? "Wanwan:" : "Assistente:"}</span>
              <Text text={m.content} />
              {m.actions && m.actions.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-2 text-xs text-muted">
                  {m.actions.map((a, k) => {
                    const Icon = ICON[a.kind];
                    return <li key={k} className="flex items-start gap-1.5"><Icon size={14} className="mt-0.5 shrink-0 text-brand" aria-hidden />{a.text}</li>;
                  })}
                </ul>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex w-fit items-center gap-1.5 rounded-[1.25rem] bg-card px-4 py-4" role="status" aria-label="Respondendo">
            <span className="typing-dot h-2 w-2 rounded-full bg-muted" />
            <span className="typing-dot h-2 w-2 rounded-full bg-muted" />
            <span className="typing-dot h-2 w-2 rounded-full bg-muted" />
          </div>
        )}
        <div ref={bottom} className="scroll-mb-40" />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="bar sticky bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] mt-3 flex items-center gap-1 rounded-full p-1 focus-within:!border-brand lg:bottom-6"
      >
        <input
          className="min-h-11 min-w-0 flex-1 bg-transparent px-3.5 text-base outline-none placeholder:text-muted focus-visible:outline-none"
          value={input} onChange={(e) => setInput(e.target.value)} maxLength={1500} enterKeyHint="send"
          placeholder="O que você comeu?" aria-label="Mensagem"
        />
        <button className="btn !h-11 !w-11 shrink-0 !p-0" disabled={loading || !input.trim()} aria-label="Enviar">
          <ArrowUp size={22} strokeWidth={2.5} aria-hidden />
        </button>
      </form>
    </div>
  );
}
