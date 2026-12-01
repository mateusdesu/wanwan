import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { hasConsent } from "@/lib/consent";
import { ConsentScreen } from "./consent-screen";

export const metadata = { title: { absolute: "Um combinado rapidinho" } };

// Fora do grupo (app): quem ainda não aceitou o texto atual não pode abrir o app, mas precisa chegar aqui sem loop.
export default async function ConsentPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (hasConsent(s.user as { consentAt?: Date | null; consentVersion?: string | null })) redirect("/today");
  return <ConsentScreen />;
}
