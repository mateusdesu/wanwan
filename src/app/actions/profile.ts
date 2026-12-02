"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { requireUser } from "@/server/session";
import { CONSENT_VERSION } from "@/lib/consent";
import { auth } from "@/server/auth";
import { upsertProfile, setWeight } from "@/server/services/profile";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { defaultMacroTargets } from "@/lib/nutrition";
import { dateSchema } from "./shared";

const opt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v == null ? null : Number(String(v).replace(",", "."))), z.number().min(min).max(max).nullable());

// checkbox: marcado vem como "on"; desmarcado não vem no FormData
const flag = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

const schema = z.object({
  weightKg: opt(20, 400),
  heightCm: opt(80, 250).transform((v) => (v === null ? null : Math.round(v))),
  goal: z.string().trim().max(200).nullable().transform((v) => v || null),
  kcalTarget: opt(500, 10000).transform((v) => (v === null ? null : Math.round(v))),
  proteinTarget: opt(0, 1000).transform((v) => (v === null ? null : Math.round(v))),
  carbTarget: opt(0, 2000).transform((v) => (v === null ? null : Math.round(v))),
  fatTarget: opt(0, 1000).transform((v) => (v === null ? null : Math.round(v))),
  waterTargetMl: opt(200, 10000).transform((v) => (v === null ? null : Math.round(v))),
  hideKcal: flag,
  hideGrams: flag,
});

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function saveProfile(_prev: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Verifique os valores informados." };
  const d = parsed.data;
  if (d.kcalTarget && d.proteinTarget === null && d.carbTarget === null && d.fatTarget === null) {
    Object.assign(d, { proteinTarget: defaultMacroTargets(d.kcalTarget).protein, carbTarget: defaultMacroTargets(d.kcalTarget).carbs, fatTarget: defaultMacroTargets(d.kcalTarget).fat });
  }
  await upsertProfile(u.id, d);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveWeight(date: string, fd: FormData) {
  const u = await requireUser();
  const w = z.coerce.number().min(20).max(400).parse(String(fd.get("weight") ?? "").replace(",", "."));
  await setWeight(u.id, dateSchema.parse(date), w);
  revalidatePath("/", "layout");
}

export async function acceptConsent() {
  const u = await requireUser({ allowNoConsent: true });
  await db.update(users).set({ consentAt: new Date(), consentVersion: CONSENT_VERSION }).where(eq(users.id, u.id));
  redirect("/today");
}

/** LGPD: exclusão de conta (cascade apaga todos os dados). */
export async function deleteAccount() {
  const u = await requireUser({ allowNoConsent: true });
  await db.delete(users).where(eq(users.id, u.id));
  await auth.api.signOut({ headers: await headers() }).catch(() => {}); // limpa o cookie
  redirect("/login");
}
