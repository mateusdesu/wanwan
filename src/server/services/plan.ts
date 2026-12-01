import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { mealPlans, planItems, planMeals } from "../db/schema";
import type { ImportedPlan } from "./plan-import/spreadsheet";

export type PlanItem = typeof planItems.$inferSelect;
export type PlanMeal = typeof planMeals.$inferSelect & { items: PlanItem[] };
export type FullPlan = typeof mealPlans.$inferSelect & { meals: PlanMeal[] };

export async function listPlans(userId: string) {
  return db.select().from(mealPlans).where(eq(mealPlans.userId, userId)).orderBy(asc(mealPlans.createdAt));
}

export async function getPlan(userId: string, planId: string): Promise<FullPlan | null> {
  const [plan] = await db.select().from(mealPlans).where(and(eq(mealPlans.id, planId), eq(mealPlans.userId, userId))).limit(1);
  if (!plan) return null;
  const meals = await db.select().from(planMeals).where(eq(planMeals.planId, plan.id)).orderBy(asc(planMeals.position), asc(planMeals.time));
  const items = meals.length
    ? await db.select().from(planItems).where(inArray(planItems.planMealId, meals.map((m) => m.id))).orderBy(asc(planItems.optionPosition))
    : [];
  return { ...plan, meals: meals.map((m) => ({ ...m, items: items.filter((i) => i.planMealId === m.id) })) };
}

export async function getActivePlan(userId: string): Promise<FullPlan | null> {
  const [p] = await db.select({ id: mealPlans.id }).from(mealPlans).where(and(eq(mealPlans.userId, userId), eq(mealPlans.active, true))).limit(1);
  return p ? getPlan(userId, p.id) : null;
}

export const countPlanItems = (p: FullPlan | null) => p?.meals.reduce((a, m) => a + m.items.length, 0) ?? 0;

export async function createPlan(userId: string, name: string, imported?: ImportedPlan) {
  const existing = await listPlans(userId);
  const [plan] = await db.insert(mealPlans).values({ userId, name, active: existing.length === 0 }).returning();
  if (imported) {
    for (const [i, m] of imported.meals.entries()) {
      const [meal] = await db.insert(planMeals).values({ planId: plan.id, name: m.name, time: m.time, position: i }).returning();
      if (m.items.length)
        await db.insert(planItems).values(
          m.items.map((it) => ({
            planMealId: meal.id, description: it.description, quantity: String(it.quantity), unit: it.unit,
            kcal: String(it.kcal), protein: String(it.protein), carbs: String(it.carbs), fat: String(it.fat),
          })),
        );
    }
  }
  return plan;
}

async function ownsMeal(userId: string, mealId: string) {
  const [r] = await db
    .select({ id: planMeals.id })
    .from(planMeals)
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planMeals.id, mealId), eq(mealPlans.userId, userId)))
    .limit(1);
  return !!r;
}

export async function ownsPlan(userId: string, planId: string) {
  const [r] = await db.select({ id: mealPlans.id }).from(mealPlans).where(and(eq(mealPlans.id, planId), eq(mealPlans.userId, userId))).limit(1);
  return !!r;
}

export async function addMeal(userId: string, planId: string, name: string, time: string | null) {
  if (!(await ownsPlan(userId, planId))) throw new Error("Plano não encontrado");
  const meals = await db.select({ id: planMeals.id }).from(planMeals).where(eq(planMeals.planId, planId));
  await db.insert(planMeals).values({ planId, name, time, position: meals.length });
}

export async function deleteMeal(userId: string, mealId: string) {
  if (!(await ownsMeal(userId, mealId))) throw new Error("Refeição não encontrada");
  await db.delete(planMeals).where(eq(planMeals.id, mealId));
}

export async function addItem(
  userId: string, mealId: string,
  d: { foodId: string | null; description: string; quantity: number; unit: string; kcal: number; protein: number; carbs: number; fat: number },
  optionLabel?: string | null,
) {
  if (!(await ownsMeal(userId, mealId))) throw new Error("Refeição não encontrada");
  const label = normalizeOption(optionLabel);
  await db.insert(planItems).values({
    planMealId: mealId, foodId: d.foodId, description: d.description, quantity: String(d.quantity), unit: d.unit,
    kcal: String(d.kcal), protein: String(d.protein), carbs: String(d.carbs), fat: String(d.fat),
    optionLabel: label, optionPosition: await optionPositionFor(mealId, label),
  });
}

const normalizeOption = (v?: string | null) => (v ?? "").trim().slice(0, 40) || null;

/** Posição da opção dentro da refeição: a existente, ou uma nova depois das outras. */
async function optionPositionFor(mealId: string, label: string | null) {
  if (!label) return 0;
  const rows = await db.select({ label: planItems.optionLabel, pos: planItems.optionPosition }).from(planItems).where(eq(planItems.planMealId, mealId));
  const same = rows.find((r) => normalizeOption(r.label) === label);
  if (same) return same.pos;
  return rows.reduce((a, r) => Math.max(a, r.pos), -1) + 1;
}

/** Move um item para outra opção (ou tira da opção, com string vazia). */
export async function setItemOption(userId: string, itemId: string, optionLabel: string | null) {
  const [r] = await db
    .select({ id: planItems.id, mealId: planItems.planMealId })
    .from(planItems)
    .innerJoin(planMeals, eq(planItems.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planItems.id, itemId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r) throw new Error("Item não encontrado");
  const label = normalizeOption(optionLabel);
  await db.update(planItems).set({ optionLabel: label, optionPosition: await optionPositionFor(r.mealId, label) }).where(eq(planItems.id, itemId));
}

export async function deleteItem(userId: string, itemId: string) {
  const [r] = await db
    .select({ id: planItems.id })
    .from(planItems)
    .innerJoin(planMeals, eq(planItems.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planItems.id, itemId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r) throw new Error("Item não encontrado");
  await db.delete(planItems).where(eq(planItems.id, itemId));
}

export async function setActivePlan(userId: string, planId: string) {
  if (!(await ownsPlan(userId, planId))) throw new Error("Plano não encontrado");
  await db.update(mealPlans).set({ active: false }).where(eq(mealPlans.userId, userId));
  await db.update(mealPlans).set({ active: true }).where(eq(mealPlans.id, planId));
}

export async function deletePlan(userId: string, planId: string) {
  await db.delete(mealPlans).where(and(eq(mealPlans.id, planId), eq(mealPlans.userId, userId)));
}
