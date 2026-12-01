// Histórico do chat: fica só no sessionStorage da aba (nada vai ao servidor nem ao banco).
// A chave é por conta: duas pessoas no mesmo navegador nunca veem a conversa uma da outra.
const PREFIX = "wanwan-chat-";

export const chatKey = (userId: string) => `${PREFIX}v2:${userId}`;

/** Apaga qualquer conversa guardada nesta aba (de todas as contas e da chave antiga). Usado ao sair e ao excluir a conta. */
export function clearChatHistory() {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(PREFIX)) sessionStorage.removeItem(k);
  } catch { /* ignora */ }
}
