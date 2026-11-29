import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "../db";
import { foodLogs, planItems, planMeals, mealPlans, waterLogs } from "../db/schema";
import { num } from "@/lib/nutrition";

export type FoodLog = typeof foodLogs.$inferSelect;
export type LogMacros = { kcal: number; protein: number; carbs: number; fat: number };

export async function getLogs(userId: string, start: string, end: string) {
  const rows = await db.select().from(foodLogs).where(and(eq(foodLogs.userId, userId), gte(foodLogs.date, start), lte(foodLogs.date, end)));
  return rows.map((r) => ({ ...r, kcal: num(r.kcal), protein: num(r.protein), carbs: num(r.carbs), fat: num(r.fat), quantity: num(r.quantity) }));
}

const s = String;

/** Idempotente: um log por (planItem, dia). */
async function upsertPlanLog(
  userId: string, date: string, planItemId: string,
  data: { status: "planned_done" | "substituted" | "skipped"; mealType: string; description: string; quantity: number; foodId?: string | null } & LogMacros,
) {
  await db.delete(foodLogs).where(and(eq(foodLogs.userId, userId), eq(foodLogs.date, date), eq(foodLogs.planItemId, planItemId)));
  await db.insert(foodLogs).values({
    userId, date, planItemId, mealType: data.mealType, description: data.description, foodId: data.foodId ?? null,
    quantity: s(data.quantity), kcal: s(data.kcal), protein: s(data.protein), carbs: s(data.carbs), fat: s(data.fat),
    status: data.status, source: "plan",
  });
}

async function ownedPlanItem(userId: string, itemId: string) {
  const [r] = await db
    .select({ item: planItems, mealName: planMeals.name })
    .from(planItems)
    .innerJoin(planMeals, eq(planItems.planMealId, planMeals.id))
    .innerJoin(mealPlans, eq(planMeals.planId, mealPlans.id))
    .where(and(eq(planItems.id, itemId), eq(mealPlans.userId, userId)))
    .limit(1);
  if (!r) throw new Error("Item do plano não encontrado");
  return r;
}

export async function markPlanItemDone(userId: string, date: string, itemId: string) {
  const { item, mealName } = await ownedPlanItem(userId, itemId);
  await upsertPlanLog(userId, date, itemId, {
    status: "planned_done", mealType: mealName, description: item.description, quantity: num(item.quantity), foodId: item.foodId,
    kcal: num(item.kcal), protein: num(item.protein), carbs: num(item.carbs), fat: num(item.fat),
  });
}

export async function markPlanItemSkipped(userId: string, date: string, itemId: string) {
  const { item, mealName } = await ownedPlanItem(userId, itemId);
  await upsertPlanLog(userId, date, itemId, {
    status: "skipped", mealType: mealName, description: item.description, quantity: 0, foodId: item.foodId, kcal: 0, protein: 0, carbs: 0, fat: 0,
  });
}

export async function substitutePlanItem(
  userId: string, date: string, itemId: string, d: { description: string; quantity: number; foodId: string | null } & LogMacros,
) {
  const { mealName } = await ownedPlanItem(userId, itemId);
  await upsertPlanLog(userId, date, itemId, { ...d, status: "substituted", mealType: mealName });
}

export async function undoPlanItem(userId: string, date: string, itemId: string) {
  await db.delete(foodLogs).where(and(eq(foodLogs.userId, userId), eq(foodLogs.date, date), eq(foodLogs.planItemId, itemId)));
}

export async function addExtra(
  userId: string, date: string, mealType: string, d: { description: string; quantity: number; foodId: string | null } & LogMacros,
) {
  await db.insert(foodLogs).values({
    userId, date, mealType, description: d.description, foodId: d.foodId, quantity: s(d.quantity),
    kcal: s(d.kcal), protein: s(d.protein), carbs: s(d.carbs), fat: s(d.fat), status: "extra", source: "manual",
  });
}

export async function deleteLog(userId: string, logId: string) {
  await db.delete(foodLogs).where(and(eq(foodLogs.id, logId), eq(foodLogs.userId, userId)));
}

export async function addWater(userId: string, date: string, ml: number) {
  await db.insert(waterLogs).values({ userId, date, ml });
}

export async function getWater(userId: string, start: string, end: string) {
  const rows = await db
    .select({ date: waterLogs.date, ml: sql<number>`sum(${waterLogs.ml})::int` })
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), gte(waterLogs.date, start), lte(waterLogs.date, end)))
    .groupBy(waterLogs.date);
  return new Map(rows.map((r) => [r.date, r.ml]));
}
