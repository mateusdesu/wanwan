import { and, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "../db";
import { foods } from "../db/schema";

export type FoodRow = typeof foods.$inferSelect;

export async function searchFoods(userId: string, q: string, limit = 15): Promise<FoodRow[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const visible = or(isNull(foods.userId), eq(foods.userId, userId));
  return db
    .select()
    .from(foods)
    .where(and(visible, sql`unaccent(${foods.name}) ILIKE unaccent(${"%" + term.replace(/[%_]/g, "") + "%"})`))
    .orderBy(sql`similarity(unaccent(${foods.name}), unaccent(${term})) DESC`, foods.name)
    .limit(limit);
}

export type FoodSuggestion = FoodRow & { score: number };

/**
 * Busca tolerante: combina ILIKE (substring) com similaridade de trigramas (pg_trgm), ordenada por score 0..1.
 * Usada pela IA (chat e importação), onde o texto vem em linguagem natural ("ovo mexido", "batata doce").
 */
export async function suggestFoods(userId: string, term: string, limit = 6): Promise<FoodSuggestion[]> {
  const t = term.trim().slice(0, 80);
  if (t.length < 2) return [];
  const visible = or(isNull(foods.userId), eq(foods.userId, userId));
  const score = sql<number>`(word_similarity(unaccent(${t}), unaccent(${foods.name})) * 0.6 + similarity(unaccent(${t}), unaccent(${foods.name})) * 0.4)`;
  const rows = await db
    .select({ food: foods, score })
    .from(foods)
    .where(and(visible, sql`(unaccent(${foods.name}) ILIKE unaccent(${"%" + t.replace(/[%_]/g, "") + "%"}) OR word_similarity(unaccent(${t}), unaccent(${foods.name})) >= 0.5)`))
    .orderBy(sql`${score} DESC`, foods.name)
    .limit(limit);
  return rows.map((r) => ({ ...r.food, score: Number(r.score) }));
}

export async function getFood(userId: string, id: string): Promise<FoodRow | null> {
  const [f] = await db
    .select()
    .from(foods)
    .where(and(eq(foods.id, id), or(isNull(foods.userId), eq(foods.userId, userId))))
    .limit(1);
  return f ?? null;
}

export async function createCustomFood(
  userId: string,
  data: { name: string; baseGrams: number; kcal: number; protein: number; carbs: number; fat: number },
) {
  const [f] = await db
    .insert(foods)
    .values({
      userId,
      name: data.name,
      baseGrams: String(data.baseGrams),
      kcal: String(data.kcal),
      protein: String(data.protein),
      carbs: String(data.carbs),
      fat: String(data.fat),
      source: "custom",
    })
    .returning();
  return f;
}
