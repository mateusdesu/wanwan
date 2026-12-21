import Link from "next/link";
import { Fragment } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Moon, Plus, RotateCcw, Sun, Sunrise, X } from "lucide-react";
import { pageContext } from "@/server/context";
import { getActivePlan } from "@/server/services/plan";
import { getLogs, getWater } from "@/server/services/log";
import { getProfile } from "@/server/services/profile";
import { addDays, dayMonthLabel, hourIn, weekdayLabel } from "@/lib/dates";
import { sumMacros } from "@/lib/nutrition";
import { displayOf, portionText } from "@/lib/display";
import { groupByOption, hasOptions } from "@/lib/plan-options";
import { CountUp, MacroRow, ProgressBar, SubmitButton } from "@/components/ui";
import { Bowl } from "@/components/bowl";
import { EmptyState } from "@/components/empty-state";
import { FoodPicker } from "@/components/food-picker";
import { MealItem } from "@/components/meal-item";
import {
  addExtraItem, drinkWater, markDone, markMealDone, markMealSkipped, markOption, markSkipped, removeLog, substituteItem, undoItem, undoMeal, undoOption,
} from "@/app/actions/log";

export const metadata = { title: "Hoje" };

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return { text: "Bom dia", Icon: Sunrise, color: "text-protein" };
  if (hour >= 12 && hour < 18) return { text: "Boa tarde", Icon: Sun, color: "text-carbs" };
  return { text: "Boa noite", Icon: Moon, color: "text-fat" };
}

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const { user, tz, today, date } = await pageContext(searchParams);
  const [plan, logs, profile, water] = await Promise.all([
    getActivePlan(user.id), getLogs(user.id, date, date), getProfile(user.id), getWater(user.id, date, date),
  ]);
  const counted = logs.filter((l) => l.status !== "skipped");
  const total = sumMacros(counted);
  const byItem = new Map(logs.filter((l) => l.planItemId).map((l) => [l.planItemId!, l]));
  const extras = logs.filter((l) => l.status === "extra");
  const waterMl = water.get(date) ?? 0;
  const waterTarget = profile?.waterTargetMl ?? 2000;
  const isToday = date === today;
  const kcalTarget = profile?.kcalTarget ?? null;
  const d = displayOf(profile);
  const diff = kcalTarget ? Math.round(kcalTarget - total.kcal) : 0;
  const g = greeting(hourIn(tz));
  const first = user.name.trim().split(/\s+/)[0];
  const dayLabel = `${weekdayLabel(date)}, ${dayMonthLabel(date)}`;

  return (
    // Celular: uma coluna (resumo, refeições, água). Desktop: resumo + água presos à esquerda, refeições à direita.
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-8">
      <header className="flex items-end justify-between gap-3 lg:col-span-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted">{isToday ? dayLabel : "Registro do dia"}</p>
          {isToday ? (
            // o ícone fica no fim para não interromper a leitura da saudação
            <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-4xl">
              {g.text}, {first}{" "}
              <span className={`chip chip-in ${g.color}`}><g.Icon className="h-[0.62em] w-[0.62em]" strokeWidth={2.25} aria-hidden /></span>
            </h1>
          ) : (
            <h1 className="text-2xl font-semibold tracking-tight">{dayLabel}</h1>
          )}
          {!isToday && <Link href="/today" className="btn-plain">Voltar para hoje</Link>}
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href={`/today?date=${addDays(date, -1)}`} className="icon-btn bg-card !text-brand" aria-label="Dia anterior">
            <ChevronLeft size={22} aria-hidden />
          </Link>
          <Link href={`/today?date=${addDays(date, 1)}`} className="icon-btn bg-card !text-brand" aria-label="Próximo dia">
            <ChevronRight size={22} aria-hidden />
          </Link>
        </div>
      </header>

      {/* `contents` no celular deixa a água ir para o fim da página; no desktop vira a coluna presa */}
      <aside className="contents lg:sticky lg:top-8 lg:block lg:space-y-6 lg:self-start">
        <section aria-label="Resumo de calorias e macros" className="card space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              {d.hideKcal ? (
                <div>
                  <p className="text-sm text-muted">As calorias estão escondidas.</p>
                  <Link href="/profile" className="btn-plain">Mostrar no Perfil</Link>
                </div>
              ) : (
                <>
                  <div className="figure text-[3.5rem] font-bold leading-none tracking-tight"><CountUp value={total.kcal} /></div>
                  <div className="mt-1 text-sm text-muted">{kcalTarget ? `de ${kcalTarget} kcal` : "kcal"}</div>
                  {kcalTarget ? (
                    <div className="mt-2 text-sm font-semibold text-brand">
                      {diff < 0 ? `+${-diff} kcal` : diff === 0 ? "Na meta de hoje" : `${diff} kcal até a meta`}
                    </div>
                  ) : null}
                </>
              )}
            </div>
            <div className="relative w-[46%] max-w-48 shrink-0">
              <div className="glow pointer-events-none absolute -inset-4" aria-hidden />
              {/* a key por dia evita que ela comemore só porque você trocou de data */}
              <Bowl key={date} kcal={total.kcal} target={kcalTarget} protein={total.protein} carbs={total.carbs} fat={total.fat}
                lines={d.hideKcal ? ["Oi! Tô aqui com você."] : undefined} />
            </div>
          </div>
          {!d.hideGrams && (
            <div className="grid grid-cols-3 gap-3">
              <MacroRow label="Proteína" value={total.protein} target={profile?.proteinTarget} color="bg-protein" />
              <MacroRow label="Carbo" value={total.carbs} target={profile?.carbTarget} color="bg-carbs" />
              <MacroRow label="Gordura" value={total.fat} target={profile?.fatTarget} color="bg-fat" />
            </div>
          )}
          {!kcalTarget && !d.hideKcal && (
            <div className="border-t border-border pt-2">
              <p className="text-sm text-muted">Sem meta de calorias, a tigela não sabe quando está cheia.</p>
              <Link href="/profile" className="btn-plain">Definir meta no Perfil</Link>
            </div>
          )}
        </section>

        <section aria-labelledby="agua" className="card order-last space-y-3 lg:order-none">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="agua" className="section-title">Água</h2>
            <span className="figure text-sm text-muted">{waterMl} / {waterTarget} ml</span>
          </div>
          <ProgressBar value={waterMl} max={waterTarget} color="bg-water" label="Água" warnOver={false} />
          <div className="grid grid-cols-3 gap-2">
            {[200, 300, 500].map((ml) => (
              <form key={ml} action={drinkWater.bind(null, date, ml)} className="grid"><SubmitButton className="btn-ghost">+{ml} ml</SubmitButton></form>
            ))}
          </div>
        </section>
      </aside>

      <div className="space-y-6">
        {!plan ? (
          <section className="card">
            <EmptyState
              title="Nenhum plano ativo"
              action={<Link href="/plan" className="btn">Criar ou importar plano</Link>}
            >
              Com um plano, cada refeição aparece aqui para você marcar o que comeu.
            </EmptyState>
          </section>
        ) : (
          plan.meals.map((meal) => {
            const marked = meal.items.filter((it) => byItem.has(it.id)).length;
            const allMarked = meal.items.length > 0 && marked === meal.items.length;
            const groups = groupByOption(meal.items, meal.options);
            const options = hasOptions(meal.options) ? meal.options : [];
            return (
              <section key={meal.id}>
                <div className="mb-2 px-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="section-title">{meal.name}{meal.time && <span className="ml-2 text-sm font-normal text-muted">{meal.time.slice(0, 5)}</span>}</h2>
                    {!options.length && <span className="figure text-xs text-muted">{marked} de {meal.items.length}</span>}
                  </div>
                  {meal.items.length > 0 && !options.length && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <form action={allMarked ? undoMeal.bind(null, date, meal.id) : markMealDone.bind(null, date, meal.id)}>
                        <SubmitButton
                          className="btn-ghost !min-h-9 !px-3 !text-xs"
                          label={allMarked ? `Desfazer as marcações de ${meal.name}` : `Marcar a refeição inteira: ${meal.name}`}
                        >
                          {allMarked ? <RotateCcw size={15} aria-hidden /> : <Check size={15} aria-hidden />}
                          {allMarked ? "Desfazer" : "Fiz a refeição"}
                        </SubmitButton>
                      </form>
                      {!allMarked && (
                        <form action={markMealSkipped.bind(null, date, meal.id)}>
                          <SubmitButton className="btn-plain !min-h-9 !text-xs" label={`Pular a refeição inteira: ${meal.name}`}>
                            <Minus size={15} aria-hidden />Pulei
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  )}
                  {options.length > 0 && <p className="mt-1 text-xs text-muted">Este plano dá opções: marque a que você comeu.</p>}
                </div>
                <ul className="card divide-y divide-border !py-1">
                  {groups.map((g) => {
                    const groupMarked = g.items.filter((it) => byItem.has(it.id)).length;
                    const groupAll = g.items.length > 0 && groupMarked === g.items.length;
                    return (
                      <Fragment key={g.key}>
                        {g.label !== null && (
                          <li className="flex items-center justify-between gap-2 pt-3">
                            <span className="text-sm font-semibold text-brand">{g.label}</span>
                            {g.optionId && (
                              <form action={groupAll ? undoOption.bind(null, date, meal.id, g.optionId) : markOption.bind(null, date, meal.id, g.optionId)}>
                                <SubmitButton
                                  className="btn-ghost !min-h-8 !px-2.5 !text-xs"
                                  label={groupAll ? `Desfazer ${g.label} de ${meal.name}` : `Marcar ${g.label} de ${meal.name} como comida`}
                                >
                                  {groupAll ? <RotateCcw size={14} aria-hidden /> : <Check size={14} aria-hidden />}
                                  {groupAll ? "Desfazer" : "Comi esta opção"}
                                </SubmitButton>
                              </form>
                            )}
                          </li>
                        )}
                        {g.items.length === 0 && g.label !== null && <li className="py-2 text-xs text-muted">Sem itens nesta opção.</li>}
                        {g.items.map((it) => {
                          const l = byItem.get(it.id);
                          const sub = l?.status === "substituted" ? portionText(l.quantity, "g", l.kcal, d) : "";
                          return (
                            <MealItem
                              key={it.id}
                              name={it.description}
                              detail={portionText(it.quantity, it.unit, it.kcal, d)}
                              status={l?.status ?? null}
                              note={l?.status === "substituted" ? `Substituído por: ${l.description}${sub ? ` (${sub})` : ""}` : undefined}
                              done={markDone.bind(null, date, it.id)}
                              skip={markSkipped.bind(null, date, it.id)}
                              undo={undoItem.bind(null, date, it.id)}
                              substitute={substituteItem.bind(null, date, it.id)}
                              hideKcal={d.hideKcal}
                              hideGrams={d.hideGrams}
                            />
                          );
                        })}
                      </Fragment>
                    );
                  })}
                  {meal.items.length === 0 && <li className="py-3 text-sm text-muted">Sem itens nesta refeição.</li>}
                </ul>
              </section>
            );
          })
        )}

        <section>
          <h2 className="section-title mb-2 px-4">Extras</h2>
          <div className="card !py-1">
            {extras.length === 0 && <p className="border-b border-border py-3 text-sm text-muted">Nada fora do plano.</p>}
            <ul className="divide-y divide-border">
              {extras.map((l) => {
                const p = portionText(l.quantity, "g", l.kcal, d);
                return (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">{l.description}<div className="text-xs text-muted">{l.mealType}{p ? ` · ${p}` : ""}</div></div>
                    <form action={removeLog.bind(null, l.id)}>
                      <SubmitButton className="icon-btn -mr-2" label={`Remover ${l.description}`}><X size={20} aria-hidden /></SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
            <details className={extras.length > 0 ? "border-t border-border" : ""}>
              <summary className="btn-plain flex w-full">
                <Plus size={20} aria-hidden />Adicionar alimento extra<ChevronDown size={16} className="summary-chevron ml-auto text-muted" aria-hidden />
              </summary>
              <div className="pb-3 pt-1">
                <FoodPicker action={addExtraItem.bind(null, date)} hideKcal={d.hideKcal} hideGrams={d.hideGrams}>
                  <label className="field-label">Refeição (opcional)<input className="input" name="mealType" placeholder="Ex.: Lanche" /></label>
                </FoodPicker>
              </div>
            </details>
          </div>
        </section>
      </div>
    </div>
  );
}
