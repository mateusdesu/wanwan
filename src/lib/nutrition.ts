export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export const round1 = (n: number) => Math.round(n * 10) / 10;

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (a, m) => ({
      kcal: a.kcal + m.kcal,
      protein: a.protein + m.protein,
      carbs: a.carbs + m.carbs,
      fat: a.fat + m.fat,
    }),
    { ...ZERO },
  );
}

/** Escala macros de um alimento (valores por `baseGrams`) para `grams` gramas. */
export function scaleFood(food: Macros & { baseGrams: number }, grams: number): Macros {
  const f = food.baseGrams > 0 ? grams / food.baseGrams : 0;
  return {
    kcal: round1(food.kcal * f),
    protein: round1(food.protein * f),
    carbs: round1(food.carbs * f),
    fat: round1(food.fat * f),
  };
}

/** Meta de macros padrão (g) a partir de kcal: 25% P / 45% C / 30% G. */
export function defaultMacroTargets(kcal: number) {
  return {
    protein: Math.round((kcal * 0.25) / 4),
    carbs: Math.round((kcal * 0.45) / 4),
    fat: Math.round((kcal * 0.3) / 9),
  };
}

export const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "0").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
