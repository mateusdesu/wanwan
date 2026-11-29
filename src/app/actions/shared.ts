import { z } from "zod";
import { getFood } from "@/server/services/foods";
import { scaleFood, num } from "@/lib/nutrition";
import { isDateStr } from "@/lib/dates";

export const dateSchema = z.string().refine(isDateStr, "Data inválida");
export const uuid = z.string().uuid();

/** Lê foodId + gramas do form, ou campos manuais (nome/kcal/...), e devolve descrição + macros. */
export async function resolveFoodInput(userId: string, fd: FormData) {
  const foodId = String(fd.get("foodId") ?? "");
  const grams = num(fd.get("grams"));
  if (foodId) {
    if (!uuid.safeParse(foodId).success) throw new Error("Alimento inválido");
    if (!(grams > 0)) throw new Error("Informe a quantidade em gramas");
    const food = await getFood(userId, foodId);
    if (!food) throw new Error("Alimento não encontrado");
    const m = scaleFood(
      { baseGrams: num(food.baseGrams), kcal: num(food.kcal), protein: num(food.protein), carbs: num(food.carbs), fat: num(food.fat) },
      grams,
    );
    return { foodId: food.id, description: food.name, quantity: grams, unit: "g", ...m };
  }
  const description = String(fd.get("description") ?? "").trim();
  if (!description) throw new Error("Escolha um alimento ou informe uma descrição");
  return {
    foodId: null, description, quantity: grams > 0 ? grams : 1, unit: String(fd.get("unit") ?? "") || "g",
    kcal: Math.max(0, num(fd.get("kcal"))), protein: Math.max(0, num(fd.get("protein"))),
    carbs: Math.max(0, num(fd.get("carbs"))), fat: Math.max(0, num(fd.get("fat"))),
  };
}
