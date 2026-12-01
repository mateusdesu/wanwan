/**
 * Opções dentro de uma refeição do plano.
 *
 * Planos de nutricionista costumam oferecer alternativas para a mesma refeição
 * ("Opção 1: arroz, feijão e frango", "Opção 2: macarrão com carne"). A opção é
 * uma entidade da refeição (com posição), não um texto escrito à mão: o nome é
 * sempre "Opção N", na ordem, e o plano pode ter quantas opções quiser.
 */
export type OptionItemLike = { id: string; optionId: string | null };
export type PlanOptionLike = { id: string; position: number };

export type OptionGroup<T> = { key: string; label: string | null; optionId: string | null; items: T[] };

export const optionLabel = (position: number) => `Opção ${position}`;

const byPosition = (a: PlanOptionLike, b: PlanOptionLike) => a.position - b.position;

/**
 * Agrupa os itens da refeição: primeiro os que não têm opção (base), depois as
 * opções na ordem da posição. Opção vazia também aparece — é onde o próximo
 * item vai entrar.
 */
export function groupByOption<T extends OptionItemLike>(items: T[], options: PlanOptionLike[]): OptionGroup<T>[] {
  const groups: OptionGroup<T>[] = [];
  const base = items.filter((i) => !i.optionId);
  if (base.length) groups.push({ key: "base", label: null, optionId: null, items: base });
  for (const o of [...options].sort(byPosition)) {
    groups.push({ key: o.id, label: optionLabel(o.position), optionId: o.id, items: items.filter((i) => i.optionId === o.id) });
  }
  return groups;
}

/** A refeição oferece alternativas? */
export const hasOptions = (options: PlanOptionLike[]) => options.length > 0;

/**
 * Itens do plano que contam naquele dia.
 *
 * Sem opções, contam todos. Com opções, contam os itens de base (sem opção) e os
 * da opção usada no dia — a que tem registros; sem registro, a primeira. Assim,
 * comer uma opção vale 100% da refeição, e não 1/5 dela.
 */
export function plannedItemsForDay(
  meals: { items: OptionItemLike[]; options: PlanOptionLike[] }[], loggedIds: Set<string>,
): Set<string> {
  const counted = new Set<string>();
  for (const meal of meals) {
    for (const it of meal.items) if (!it.optionId) counted.add(it.id);
    if (!meal.options.length) continue;
    const order = [...meal.options].sort(byPosition);
    let chosen = order[0];
    let best = -1;
    for (const o of order) {
      const used = meal.items.filter((i) => i.optionId === o.id && loggedIds.has(i.id)).length;
      if (used > best) { best = used; chosen = o; }
    }
    for (const it of meal.items) if (it.optionId === chosen.id) counted.add(it.id);
  }
  return counted;
}

export const plannedCountForDay = (meals: { items: OptionItemLike[]; options: PlanOptionLike[] }[], loggedIds: Set<string>) =>
  plannedItemsForDay(meals, loggedIds).size;
