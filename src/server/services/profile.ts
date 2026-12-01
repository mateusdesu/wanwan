import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "../db";
import { bodyMetrics, profiles } from "../db/schema";

export async function getProfile(userId: string) {
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return p ?? null;
}

export type ProfileInput = {
  weightKg: number | null; heightCm: number | null; goal: string | null;
  kcalTarget: number | null; proteinTarget: number | null; carbTarget: number | null; fatTarget: number | null;
  waterTargetMl: number | null;
  hideKcal: boolean; hideGrams: boolean;
};

export async function upsertProfile(userId: string, d: ProfileInput) {
  const values = {
    weightKg: d.weightKg === null ? null : String(d.weightKg),
    heightCm: d.heightCm, goal: d.goal,
    kcalTarget: d.kcalTarget, proteinTarget: d.proteinTarget, carbTarget: d.carbTarget, fatTarget: d.fatTarget,
    waterTargetMl: d.waterTargetMl ?? 2000,
    hideKcal: d.hideKcal, hideGrams: d.hideGrams,
  };
  await db.insert(profiles).values({ userId, ...values }).onConflictDoUpdate({ target: profiles.userId, set: values });
}

/** Só as preferências de exibição: não mexe nas metas nem no peso. */
export async function setDisplayPrefs(userId: string, prefs: { hideKcal: boolean; hideGrams: boolean }) {
  await db
    .insert(profiles)
    .values({ userId, ...prefs })
    .onConflictDoUpdate({ target: profiles.userId, set: prefs });
}

export async function setWeight(userId: string, date: string, weightKg: number) {
  await db
    .insert(bodyMetrics)
    .values({ userId, date, weightKg: String(weightKg) })
    .onConflictDoUpdate({ target: [bodyMetrics.userId, bodyMetrics.date], set: { weightKg: String(weightKg) } });
}

export async function getWeights(userId: string, start: string, end: string) {
  return db
    .select({ date: bodyMetrics.date, weightKg: bodyMetrics.weightKg })
    .from(bodyMetrics)
    .where(and(eq(bodyMetrics.userId, userId), gte(bodyMetrics.date, start), lte(bodyMetrics.date, end)))
    .orderBy(bodyMetrics.date);
}

export async function getLatestWeight(userId: string) {
  const [r] = await db.select().from(bodyMetrics).where(eq(bodyMetrics.userId, userId)).orderBy(desc(bodyMetrics.date)).limit(1);
  return r ?? null;
}
