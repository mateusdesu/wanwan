import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { mealPlans, planItems, planMealOptions, planMeals } from "../db/schema";
import type { ImportedPlan } from "./plan-import/spreadsheet";

export type PlanItem = typeof planItems.$inferSelect;
export type PlanOption = typeof planMealOptions.$inferSelect;
export type PlanMeal = typeof planMeals.$inferSelect & { items: PlanItem[]; options: PlanOption[] };
export type FullPlan = typeof mealPlans.$inferSelect & { meals: PlanMeal[] };

export async function listPlans(userId: string) {
  return db.select().from(mealPlans).where(eq(mealPlans.userId, userId)).orderBy(asc(mealPlans.createdAt));
}

export async function getPlan(userId: string, planId: string): Promise<FullPlan | null> {
  const [plan] = await db.select().from(mealPlans).where(and(eq(mealPlans.id, planId), eq(mealPlans.userId, userId))).limit(1);
  if (!plan) return null;
  const meals = await db.select().from(planMeals).where(eq(planMeals.planId, plan.id)).orderBy(asc(planMeals.position), asc(planMeals.time));
  if (!meals.length) return { ...plan, meals: [] };
  const mealIds = meals.map((m) => m.id);
  const [items, options] = await Promise.all([
    db.select().from(planItems).where(inArray(planItems.planMealId, mealIds)),
    db.select().from(planMealOptions).where(inArray(planMealOptions.planMealId, mealIds)).orderBy(asc(planMealOptions.position)),
  ]);
  return {
    ...plan,
    meals: meals.map((m) => ({
      ...m,
      items: items.filter((i) => i.planMealId === m.id),
      options: options.filter((o) => o.planMealId === m.id),
    })),
  };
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
      // opções usadas pela planilha (podem vir com buracos, ex.: 1 e 3): renumera para 1..n sem lacunas
      const used = [...new Set(m.items.map((it) => it.option).filter((o): o is number => !!o))].sort((a, b) => a - b);
      const optionIds = new Map<number, string>();
      for (const [k, n] of used.entries()) {
        const [o] = await db.insert(planMealOptions).values({ planMealId: meal.id, position: k + 1 }).returning();
        optionIds.set(n, o.id);
      }
      if (m.items.length)
        await db.insert(planItems).values(
          m.items.map((it) => ({
            planMealId: meal.id, description: it.description, quantity: String(it.quantity), unit: it.unit,
            kcal: String(it.kcal), protein: String(it.protein), carbs: String(it.carbs), fat: String(it.fat),
            optionId: it.option ? optionIds.get(it.option) ?? null : null,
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
  optionId?: string | null,
) {
  if (!(await ownsMeal(userId, mealId))) throw new Error("Refeição não encontrada");
  const target = await ownedOption(userId, optionId, mealId);
  await db.insert(planItems).values({
    planMealId: mealId, foodId: d.foodId, description: d.description, quantity: String(d.quantity), unit: d.unit,
    kcal: String(d.kcal), protein: String(d.protein), carbs: String(d.carbs), fat: String(d.fat),
    optionId: target,
  });
}

/** Confere que a opção existe e é daquela refeição. */
async function ownedOption(userId: string, optionId: string | null | undefined, mealId?: string) {
  if (!optionId) return null;
  const [r] = await db
    .select({ id: planMealOptions.id, mealId: planMealOptions.planMealId })
    .from(planMealOptions)
    .innerJoin(planMeals, eq(planMealOptions.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planMealOptions.id, optionId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r || (mealId && r.mealId !== mealId)) throw new Error("Opção não encontrada");
  return r.id;
}

/** Cria a próxima opção da refeição ("Opção N+1"). */
export async function addOption(userId: string, mealId: string) {
  if (!(await ownsMeal(userId, mealId))) throw new Error("Refeição não encontrada");
  const rows = await db.select({ position: planMealOptions.position }).from(planMealOptions).where(eq(planMealOptions.planMealId, mealId));
  const position = rows.reduce((a, r) => Math.max(a, r.position), 0) + 1;
  await db.insert(planMealOptions).values({ planMealId: mealId, position });
}

/** Remove a opção (e os itens dela) e renumera as que ficaram. */
export async function deleteOption(userId: string, optionId: string) {
  const [r] = await db
    .select({ id: planMealOptions.id, mealId: planMealOptions.planMealId })
    .from(planMealOptions)
    .innerJoin(planMeals, eq(planMealOptions.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planMealOptions.id, optionId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r) throw new Error("Opção não encontrada");
  await db.delete(planItems).where(eq(planItems.optionId, optionId));
  await db.delete(planMealOptions).where(eq(planMealOptions.id, optionId));
  // sem buracos na numeração: Opção 1, 2, 3...
  const rest = await db.select().from(planMealOptions).where(eq(planMealOptions.planMealId, r.mealId)).orderBy(asc(planMealOptions.position));
  for (const [i, o] of rest.entries()) {
    if (o.position !== i + 1) await db.update(planMealOptions).set({ position: i + 1 }).where(eq(planMealOptions.id, o.id));
  }
}

/** Move um item para outra opção (ou tira da opção, com null). */
export async function setItemOption(userId: string, itemId: string, optionId: string | null) {
  const [r] = await db
    .select({ id: planItems.id, mealId: planItems.planMealId })
    .from(planItems)
    .innerJoin(planMeals, eq(planItems.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planItems.id, itemId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r) throw new Error("Item não encontrado");
  const target = await ownedOption(userId, optionId, r.mealId);
  await db.update(planItems).set({ optionId: target }).where(eq(planItems.id, itemId));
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
