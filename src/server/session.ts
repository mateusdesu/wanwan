import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** userId SEMPRE vem da sessão, nunca do cliente. */
export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s.user as typeof s.user & { timezone?: string };
}
