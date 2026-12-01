/**
 * O que a pessoa escolheu ver na interface.
 *
 * `hideKcal` esconde calorias (o número que mais incomoda) e `hideGrams` esconde
 * quantidades em gramas/ml. São independentes de propósito: tem gente que quer
 * seguir o plano em gramas sem ver calorie.
 */
export type Display = { hideKcal: boolean; hideGrams: boolean };

export const SHOW_ALL: Display = { hideKcal: false, hideGrams: false };

export function displayOf(p: { hideKcal?: boolean | null; hideGrams?: boolean | null } | null | undefined): Display {
  return { hideKcal: !!p?.hideKcal, hideGrams: !!p?.hideGrams };
}

const n = (v: number | string) => Math.round(Number(v));

/** "150 g · 195 kcal", respeitando o que está escondido. Pode voltar vazio. */
export function portionText(quantity: number | string, unit: string, kcal: number | string, d: Display): string {
  const parts: string[] = [];
  if (!d.hideGrams) parts.push(`${Number(quantity)} ${unit}`);
  if (!d.hideKcal) parts.push(`${n(kcal)} kcal`);
  return parts.join(" · ");
}

/** "195 kcal" ou null quando calorias estão escondidas. */
export function kcalText(kcal: number | string, d: Display): string | null {
  return d.hideKcal ? null : `${n(kcal)} kcal`;
}

/** "Prot. 5 g · Carb. 22 g · Gord. 2 g" ou null quando gramas estão escondidas. */
export function macrosText(m: { protein: number | string; carbs: number | string; fat: number | string }, d: Display): string | null {
  if (d.hideGrams) return null;
  return `Prot. ${n(m.protein)} g · Carb. ${n(m.carbs)} g · Gord. ${n(m.fat)} g`;
}
