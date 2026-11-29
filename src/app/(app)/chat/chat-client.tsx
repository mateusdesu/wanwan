"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Check, Droplet, MessageSquarePlus, SendHorizontal, Sparkles, Trash2 } from "lucide-react";

type Action = { kind: "logged" | "plan" | "water" | "removed"; text: string };
type Msg = { role: "user" | "assistant"; content: string; actions?: Action[]; error?: boolean };

const STORAGE = "wanwan-chat-v1"; // só na sessão da aba: dados de saúde não ficam no aparelho depois de fechar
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

export function ChatClient() {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE);
      if (!saved) return;
      // Adia o setState para fora do corpo síncrono do effect (regra react-hooks/set-state-in-effect):
      // restaura o histórico após a hidratação, sem causar render em cascata.
      const id = setTimeout(() => setMessages(JSON.parse(saved)), 0);
      return () => clearTimeout(id);
    } catch { /* ignora */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(STORAGE, JSON.stringify(messages.slice(-40))); } catch { /* ignora */ }
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })) }),
      });
      if (res.status === 401) return router.replace("/login");
      const data = (await res.json().catch(() => ({}))) as { reply?: string; actions?: Action[]; error?: string };
      if (!res.ok || !data.reply) {
        setMessages([...next, { role: "assistant", content: data.error ?? "Não consegui responder agora.", error: true }]);
      } else {
        setMessages([...next, { role: "assistant", content: data.reply, actions: data.actions }]);
        if (data.actions?.length) router.refresh(); // atualiza "Hoje"/"Plano" quando algo foi registrado
      }
    } catch {
      setMessages([...next, { role: "assistant", content: "Sem conexão. Tente novamente.", error: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-5rem)]">
      <div className="flex items-center justify-between pb-3">
        <h1 className="text-xl font-bold lg:text-3xl">Chat</h1>
        {messages.length > 0 && (
          <button className="link-quiet fade-in text-xs" onClick={() => setMessages([])}><MessageSquarePlus size={14} aria-hidden />Nova conversa</button>
        )}
      </div>

      <div className="flex-1 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div className="card fade-in space-y-3 text-sm lg:p-7">
            <p className="flex items-start gap-2"><Sparkles size={18} className="mt-px shrink-0 text-brand" aria-hidden />Conte o que você comeu ou pergunte sobre seu plano. Eu registro pra você.</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="btn-ghost btn-sm" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
            <p className="text-xs text-muted">Posso errar nas quantidades: confira os registros. Não substituo nutricionista nem médico.</p>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg-in flex ${m.role === "user" ? "msg-in-user justify-end" : "msg-in-bot justify-start"}`}>
            <div className={`max-w-[85%] space-y-2 lg:max-w-[75%] rounded-3xl px-4 py-2.5 text-sm ${
              m.role === "user" ? "bg-brand text-on-brand" : m.error ? "border border-over/40 bg-card text-over" : "card !p-3"
            }`}>
              <Text text={m.content} />
              {m.actions && m.actions.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-2 text-xs text-muted">
                  {m.actions.map((a, k) => {
                    const Icon = ICON[a.kind];
                    return <li key={k} className="flex items-start gap-1.5"><Icon size={14} className="pop mt-px shrink-0 text-brand" style={{ animationDelay: `${0.15 + k * 0.08}s` }} aria-hidden />{a.text}</li>;
                  })}
                </ul>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="card msg-in msg-in-bot flex w-fit items-center gap-1 !px-4 !py-3.5" role="status" aria-label="Pensando">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="sticky bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] mt-3 flex gap-2 rounded-full border border-border/80 bg-card/85 p-1.5 backdrop-blur-xl transition-[border-color,box-shadow] duration-200 focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/20 lg:bottom-6"
        style={{ boxShadow: "0 12px 32px -14px rgb(40 34 18 / 0.3)" }}
      >
        <input
          className="input !border-transparent !bg-transparent focus:!ring-0 focus-visible:!outline-none" value={input} onChange={(e) => setInput(e.target.value)} maxLength={1500}
          placeholder="Ex.: almocei 150 g de arroz e 1 filé de frango" aria-label="Mensagem"
        />
        <button className="btn group" disabled={loading || !input.trim()}>
          <SendHorizontal size={16} className="transition-transform duration-200 group-enabled:group-hover:translate-x-0.5" aria-hidden />
          <span className="max-sm:sr-only">Enviar</span>
        </button>
      </form>
    </div>
  );
}
