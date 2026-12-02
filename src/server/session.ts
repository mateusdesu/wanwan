import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { hasConsent } from "@/lib/consent";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** userId SEMPRE vem da sessão, nunca do cliente. */
export async function requireUser(opts?: { allowNoConsent?: boolean }) {
  const s = await getSession();
  if (!s) redirect("/login");
  const user = s.user as typeof s.user & { timezone?: string; consentAt?: Date | null; consentVersion?: string | null };
  // Sem o aceite da versão atual do texto, só a tela de consentimento, exportar e excluir ficam abertos.
  if (!opts?.allowNoConsent && !hasConsent(user)) redirect("/consentimento");
  return user;
}

/** Para rotas de API: true quando a sessão existe mas ainda não aceitou o texto atual. */
export function needsConsent(s: { user: unknown }) {
  return !hasConsent(s.user as { consentAt?: Date | null; consentVersion?: string | null });
}
