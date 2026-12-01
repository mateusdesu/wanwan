"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/session";
import * as log from "@/server/services/log";
import { dateSchema, resolveFoodInput, uuid } from "./shared";

const touch = () => revalidatePath("/", "layout");

export async function markDone(date: string, itemId: string) {
  const u = await requireUser();
  await log.markPlanItemDone(u.id, dateSchema.parse(date), uuid.parse(itemId));
  touch();
}

export async function markSkipped(date: string, itemId: string) {
  const u = await requireUser();
  await log.markPlanItemSkipped(u.id, dateSchema.parse(date), uuid.parse(itemId));
  touch();
}

export async function undoItem(date: string, itemId: string) {
  const u = await requireUser();
  await log.undoPlanItem(u.id, dateSchema.parse(date), uuid.parse(itemId));
  touch();
}

/** Marca a refeição inteira (atalho de "fiz essa refeição"). */
export async function markMealDone(date: string, mealId: string) {
  const u = await requireUser();
  await log.markMealDone(u.id, dateSchema.parse(date), uuid.parse(mealId));
  touch();
}

export async function markMealSkipped(date: string, mealId: string) {
  const u = await requireUser();
  await log.markMealSkipped(u.id, dateSchema.parse(date), uuid.parse(mealId));
  touch();
}

export async function undoMeal(date: string, mealId: string) {
  const u = await requireUser();
  await log.undoMeal(u.id, dateSchema.parse(date), uuid.parse(mealId));
  touch();
}

/** Marca uma opção da refeição ("Opção 1") como comida. */
export async function markOption(date: string, mealId: string, label: string) {
  const u = await requireUser();
  await log.markOptionDone(u.id, dateSchema.parse(date), uuid.parse(mealId), z.string().trim().min(1).max(40).parse(label));
  touch();
}

export async function undoOption(date: string, mealId: string, label: string) {
  const u = await requireUser();
  await log.undoOption(u.id, dateSchema.parse(date), uuid.parse(mealId), z.string().trim().min(1).max(40).parse(label));
  touch();
}

export async function substituteItem(date: string, itemId: string, fd: FormData) {
  const u = await requireUser();
  const f = await resolveFoodInput(u.id, fd);
  await log.substitutePlanItem(u.id, dateSchema.parse(date), uuid.parse(itemId), f);
  touch();
}

export async function addExtraItem(date: string, fd: FormData) {
  const u = await requireUser();
  const f = await resolveFoodInput(u.id, fd);
  const mealType = String(fd.get("mealType") ?? "").trim() || "Extra";
  await log.addExtra(u.id, dateSchema.parse(date), mealType, f);
  touch();
}

export async function removeLog(logId: string) {
  const u = await requireUser();
  await log.deleteLog(u.id, uuid.parse(logId));
  touch();
}

export async function drinkWater(date: string, ml: number) {
  const u = await requireUser();
  if (!Number.isInteger(ml) || ml <= 0 || ml > 5000) throw new Error("Quantidade inválida");
  await log.addWater(u.id, dateSchema.parse(date), ml);
  touch();
}
