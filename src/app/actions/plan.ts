"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/session";
import * as plan from "@/server/services/plan";
import { importPlanSmart } from "@/server/services/plan-import/smart";
import { suggestFoods } from "@/server/services/foods";
import { LlmError } from "@/server/llm";
import { resolveFoodInput, uuid } from "./shared";

const touch = () => revalidatePath("/", "layout");
const MAX_BYTES = 5 * 1024 * 1024;

export type ImportState = { error?: string; warnings?: string[] } | undefined;

export async function createPlanAction(fd: FormData) {
  const u = await requireUser();
  const name = z.string().trim().min(1).max(80).parse(fd.get("name"));
  await plan.createPlan(u.id, name);
  touch();
}

export async function importPlanAction(_prev: ImportState, fd: FormData): Promise<ImportState> {
  const u = await requireUser();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Selecione um arquivo." };
  if (file.size > MAX_BYTES) return { error: "Arquivo maior que 5 MB." };
  const name = String(fd.get("name") ?? "").trim() || file.name.replace(/\.[^.]+$/, "") || "Meu plano";
  let imported;
  try {
    imported = await importPlanSmart(u.id, file.name, await file.arrayBuffer(), { suggest: (t) => suggestFoods(u.id, t, 3) });
  } catch (e) {
    if (e instanceof LlmError) return { error: e.message };
    return { error: e instanceof Error ? e.message : "Falha ao ler o arquivo." };
  }
  const explicitName = String(fd.get("name") ?? "").trim();
  await plan.createPlan(u.id, explicitName || imported.suggestedName || name, imported.plan);
  touch();
  redirect(imported.via === "ai" ? "/plan?imported=ai" : "/plan?imported=1");
}

export async function addMealAction(planId: string, fd: FormData) {
  const u = await requireUser();
  const name = z.string().trim().min(1).max(60).parse(fd.get("name"));
  const t = String(fd.get("time") ?? "");
  await plan.addMeal(u.id, uuid.parse(planId), name, /^\d{2}:\d{2}$/.test(t) ? t : null);
  touch();
}

export async function deleteMealAction(mealId: string) {
  const u = await requireUser();
  await plan.deleteMeal(u.id, uuid.parse(mealId));
  touch();
}

export async function addItemAction(mealId: string, fd: FormData) {
  const u = await requireUser();
  const f = await resolveFoodInput(u.id, fd);
  const optionId = String(fd.get("optionId") ?? "");
  await plan.addItem(u.id, uuid.parse(mealId), f, optionId ? uuid.parse(optionId) : null);
  touch();
}

/** Cria a próxima opção da refeição (Opção 1, 2, 3...). */
export async function addOptionAction(mealId: string) {
  const u = await requireUser();
  await plan.addOption(u.id, uuid.parse(mealId));
  touch();
}

export async function deleteOptionAction(optionId: string) {
  const u = await requireUser();
  await plan.deleteOption(u.id, uuid.parse(optionId));
  touch();
}

/** Move um item do plano para uma opção (ou tira da opção, com optionId vazio). */
export async function setItemOptionAction(itemId: string, fd: FormData) {
  const u = await requireUser();
  const raw = String(fd.get("optionId") ?? "");
  await plan.setItemOption(u.id, uuid.parse(itemId), raw ? uuid.parse(raw) : null);
  touch();
}

export async function deleteItemAction(itemId: string) {
  const u = await requireUser();
  await plan.deleteItem(u.id, uuid.parse(itemId));
  touch();
}

export async function activatePlanAction(planId: string) {
  const u = await requireUser();
  await plan.setActivePlan(u.id, uuid.parse(planId));
  touch();
}

export async function deletePlanAction(planId: string) {
  const u = await requireUser();
  await plan.deletePlan(u.id, uuid.parse(planId));
  touch();
}
