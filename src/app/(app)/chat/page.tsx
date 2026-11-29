import { llmConfigured } from "@/server/llm";
import { ChatClient } from "./chat-client";

export const metadata = { title: "Chat" };

export default function ChatPage() {
  if (!llmConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold lg:text-3xl">Chat</h1>
        <p className="card text-sm text-muted">O chat com IA ainda não está configurado neste servidor (falta <code>OPENROUTER_API_KEY</code>).</p>
      </div>
    );
  }
  return <ChatClient />;
}
