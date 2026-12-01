/**
 * Opções dentro de uma refeição do plano.
 *
 * Um plano de nutricionista costuma oferecer alternativas para a mesma refeição
 * ("Opção 1: arroz, feijão e frango", "Opção 2: macarrão com carne"). Os itens
 * guardam o nome da opção; itens sem nome são a base da refeição e contam sempre.
 */
export type OptionItemLike = { id: string; optionLabel: string | null };

export type OptionGroup<T> = { label: string | null; items: T[] };

export function groupByOption<T extends OptionItemLike>(items: T[]): OptionGroup<T>[] {
  const groups = new Map<string, OptionGroup<T>>();
  for (const it of items) {
    const key = (it.optionLabel ?? "").trim();
    const g = groups.get(key);
    if (g) g.items.push(it);
    else groups.set(key, { label: key || null, items: [it] });
  }
  return [...groups.values()];
}

/** A refeição oferece alternativas? */
export const hasOptions = (items: OptionItemLike[]) => items.some((i) => (i.optionLabel ?? "").trim());

/**
 * Quantos itens do plano contam naquele dia.
 *
 * Sem opções, contam todos. Com opções, contam os itens de base (sem opção) e os
 * da opção usada no dia — a que tem registros; sem registro, a primeira. Assim,
 * comer uma opção vale 100% da refeição, e não 1/3 dela.
 */
export function plannedItemsForDay(meals: { items: OptionItemLike[] }[], loggedIds: Set<string>): Set<string> {
  const counted = new Set<string>();
  for (const meal of meals) {
    const groups = groupByOption(meal.items);
    for (const g of groups) {
      if (g.label === null) g.items.forEach((i) => counted.add(i.id));
    }
    const options = groups.filter((g) => g.label !== null);
    if (!options.length) continue;
    let chosen = options[0];
    let best = -1;
    for (const g of options) {
      const used = g.items.filter((i) => loggedIds.has(i.id)).length;
      if (used > best) { best = used; chosen = g; }
    }
    chosen.items.forEach((i) => counted.add(i.id));
  }
  return counted;
}

export const plannedCountForDay = (meals: { items: OptionItemLike[] }[], loggedIds: Set<string>) =>
  plannedItemsForDay(meals, loggedIds).size;
