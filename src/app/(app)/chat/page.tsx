import { llmConfigured } from "@/server/llm";
import { WANWAN_PERSONA_LIVE } from "@/server/services/chat";
import { ChatClient } from "./chat-client";

export const metadata = { title: { absolute: WANWAN_PERSONA_LIVE ? "Wanwan" : "Chat" } };

export default function ChatPage() {
  if (!llmConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="title-large">{WANWAN_PERSONA_LIVE ? "Wanwan" : "Chat"}</h1>
        <p className="card text-sm text-muted">O chat com IA ainda não está configurado neste servidor (falta <code>OPENROUTER_API_KEY</code>).</p>
      </div>
    );
  }
  return <ChatClient persona={WANWAN_PERSONA_LIVE} />;
}
