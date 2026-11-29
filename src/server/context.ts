import "server-only";
import { requireUser } from "./session";
import { isDateStr, todayIn } from "@/lib/dates";

/** Usuário da sessão + data de referência (query ?date=, senão hoje no fuso do usuário). */
export async function pageContext(searchParams: Promise<{ [k: string]: string | string[] | undefined }>) {
  const user = await requireUser();
  const tz = user.timezone || "America/Sao_Paulo";
  const today = todayIn(tz);
  const sp = await searchParams;
  const raw = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const date = isDateStr(raw) ? raw : today;
  return { user, tz, today, date, sp };
}
