import Link from "next/link";
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Droplet, Moon, Plus, Repeat2, Sun, Sunrise, X } from "lucide-react";
import { pageContext } from "@/server/context";
import { getActivePlan } from "@/server/services/plan";
import { getLogs, getWater } from "@/server/services/log";
import { getProfile } from "@/server/services/profile";
import { addDays, dayMonthLabel, hourIn, weekdayLabel } from "@/lib/dates";
import { sumMacros } from "@/lib/nutrition";
import { CountUp, MacroRow, ProgressBar, SubmitButton } from "@/components/ui";
import { Bowl } from "@/components/bowl";
import { EmptyState } from "@/components/doodle";
import { FoodPicker } from "@/components/food-picker";
import { addExtraItem, drinkWater, markDone, markSkipped, removeLog, substituteItem, undoItem } from "@/app/actions/log";

export const metadata = { title: "Hoje" };

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return { part: "dia", pre: "Bom", Icon: Sunrise, color: "text-protein" };
  if (hour >= 12 && hour < 18) return { part: "tarde", pre: "Boa", Icon: Sun, color: "text-carbs" };
  return { part: "noite", pre: "Boa", Icon: Moon, color: "text-fat" };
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
  const first = user.name.trim().split(/\s+/)[0];
  const g = greeting(hourIn(tz));

  return (
    // Celular: uma coluna (resumo, refeições, água). Desktop: resumo + água presos à esquerda, refeições à direita.
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-12 lg:gap-y-8">
      <header className="flex items-end justify-between gap-4 lg:col-span-2">
        <div className="min-w-0">
          <p className="text-sm text-muted">{weekdayLabel(date)}, {dayMonthLabel(date)}</p>
          {isToday ? (
            <h1 className="text-[1.85rem] font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {g.pre} <span className={`chip chip-in ${g.color}`}><g.Icon className="h-[0.62em] w-[0.62em]" strokeWidth={2.25} aria-hidden /></span> {g.part},{" "}
              <span className="whitespace-nowrap">{first}</span>
            </h1>
          ) : (
            <h1 className="text-[1.85rem] font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Registro <span className="chip chip-in text-brand" style={{ "--tilt": "5deg" } as React.CSSProperties}><CalendarDays className="h-[0.6em] w-[0.6em]" strokeWidth={2.25} aria-hidden /></span> do dia
            </h1>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {!isToday && <Link href="/today" className="btn-ghost btn-sm hidden sm:inline-flex">Voltar para hoje</Link>}
          <Link href={`/today?date=${addDays(date, -1)}`} className="btn-ghost group w-11 !px-0" aria-label="Dia anterior">
            <ChevronLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
          </Link>
          <Link href={`/today?date=${addDays(date, 1)}`} className="btn-ghost group w-11 !px-0" aria-label="Próximo dia">
            <ChevronRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </header>

      {!profile?.kcalTarget && (
        <Link href="/profile" className="card group flex items-center justify-between gap-3 border-brand/50 text-sm lg:col-span-2">
          <span>Defina sua meta de calorias no <b className="text-brand">Perfil</b> para a tigela saber quando está cheia.</span>
          <ArrowRight size={16} className="shrink-0 text-brand transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
        </Link>
      )}

      {/* `contents` no celular deixa a água ir para o fim da página; no desktop vira a coluna presa */}
      <aside className="contents lg:sticky lg:top-9 lg:block lg:space-y-6 lg:self-start">
        <section className="space-y-5 px-1">
          <div className="flex items-center justify-between gap-4 lg:flex-col-reverse lg:items-stretch lg:gap-2">
            <div>
              <div className="figure text-6xl font-semibold leading-none tracking-tight lg:text-7xl"><CountUp value={total.kcal} /></div>
              <div className="mt-1 text-sm text-muted">kcal{profile?.kcalTarget ? ` de ${profile.kcalTarget}` : ""}</div>
              {profile?.kcalTarget ? (
                <div className={`mt-3 text-sm font-bold transition-colors duration-500 ${total.kcal > profile.kcalTarget ? "text-over" : "text-brand"}`}>
                  {total.kcal > profile.kcalTarget
                    ? `${Math.round(total.kcal - profile.kcalTarget)} acima da meta`
                    : `${Math.round(profile.kcalTarget - total.kcal)} restantes`}
                </div>
              ) : null}
            </div>
            <div className="relative w-1/2 max-w-56 shrink-0 lg:mx-auto lg:w-full lg:max-w-xs">
              <div className="glow absolute -inset-4 -z-0" aria-hidden />
              <Bowl kcal={total.kcal} target={profile?.kcalTarget} protein={total.protein} carbs={total.carbs} fat={total.fat} className="relative w-full" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <MacroRow label="Proteína" value={total.protein} target={profile?.proteinTarget} color="bg-protein" delay={0.2} />
            <MacroRow label="Carbo" value={total.carbs} target={profile?.carbTarget} color="bg-carbs" delay={0.3} />
            <MacroRow label="Gordura" value={total.fat} target={profile?.fatTarget} color="bg-fat" delay={0.4} />
          </div>
        </section>

        <section className="card order-last space-y-3 lg:order-none">
          <div className="flex items-center justify-between text-sm">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><Droplet size={18} className="text-water" aria-hidden />Água</h2>
            <span className="text-muted">{waterMl} / {waterTarget} ml</span>
          </div>
          <ProgressBar value={waterMl} max={waterTarget} color="bg-water" />
          <div className="flex gap-2">
            {[200, 300, 500].map((ml) => (
              <form key={ml} action={drinkWater.bind(null, date, ml)} className="flex-1"><SubmitButton className="btn-ghost w-full hover:text-water">+{ml} ml</SubmitButton></form>
            ))}
          </div>
        </section>
      </aside>

      <div className="space-y-4 lg:col-start-2">
        {!plan ? (
          <section className="card">
            <EmptyState
              title="Nenhum plano ativo"
              action={<Link href="/plan" className="btn"><Plus size={16} aria-hidden />Criar ou importar plano</Link>}
            >
              Com um plano, cada refeição aparece aqui e é só marcar o que comeu.
            </EmptyState>
          </section>
        ) : (
          plan.meals.map((meal) => {
            const doneCount = meal.items.filter((it) => byItem.has(it.id)).length;
            return (
              <section key={meal.id} className="card space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-xl font-semibold">{meal.name}{meal.time && <span className="ml-2 font-sans text-xs font-normal text-muted">{meal.time.slice(0, 5)}</span>}</h2>
                  {meal.items.length > 0 && <span className="text-xs text-muted">{doneCount}/{meal.items.length}</span>}
                </div>
                <ul className="divide-y divide-border">
                  {meal.items.map((it) => {
                    const l = byItem.get(it.id);
                    return (
                      <li key={it.id} className="space-y-2 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 text-sm">
                            <div className={`font-semibold transition-colors duration-300 ${l?.status === "skipped" ? "text-muted line-through" : ""}`}>{it.description}</div>
                            <div className="text-xs text-muted">{Number(it.quantity)} {it.unit} · {Math.round(Number(it.kcal))} kcal</div>
                            {l?.status === "substituted" && <div className="fade-in text-xs text-warn">Substituído por: {l.description} ({l.quantity} g · {Math.round(l.kcal)} kcal)</div>}
                            {l?.status === "skipped" && <div className="fade-in text-xs text-muted">Pulado</div>}
                          </div>
                          <div className="flex shrink-0 gap-1">
                            {l ? (
                              <form action={undoItem.bind(null, date, it.id)}>
                                <SubmitButton className={`btn-ghost btn-sm ${l.status === "planned_done" ? "btn-done" : ""}`}>
                                  {l.status === "planned_done" ? <><Check size={14} strokeWidth={3} className="pop" aria-hidden />Feito</> : "Desfazer"}
                                </SubmitButton>
                              </form>
                            ) : (
                              <>
                                <form action={markDone.bind(null, date, it.id)}><SubmitButton className="btn btn-sm">Comi</SubmitButton></form>
                                <form action={markSkipped.bind(null, date, it.id)}><SubmitButton className="btn-ghost btn-sm">Pular</SubmitButton></form>
                              </>
                            )}
                          </div>
                        </div>
                        {!l && (
                          <details className="text-sm">
                            <summary className="link-quiet text-xs">
                              <Repeat2 size={14} aria-hidden />Comi outra coisa<ChevronDown size={13} className="summary-chevron" aria-hidden />
                            </summary>
                            <div className="pt-2"><FoodPicker action={substituteItem.bind(null, date, it.id)} label="Substituir" /></div>
                          </details>
                        )}
                      </li>
                    );
                  })}
                  {meal.items.length === 0 && <li className="py-2 text-xs text-muted">Sem itens.</li>}
                </ul>
              </section>
            );
          })
        )}

        <section className="card space-y-2">
          <h2 className="text-xl font-semibold">Extras</h2>
          {extras.length === 0 && <p className="text-xs text-muted">Nada fora do plano.</p>}
          <ul className="divide-y divide-border">
            {extras.map((l) => (
              <li key={l.id} className="fade-in flex items-center justify-between py-2 text-sm">
                <div>{l.description}<div className="text-xs text-muted">{l.mealType} · {l.quantity} g · {Math.round(l.kcal)} kcal</div></div>
                <form action={removeLog.bind(null, l.id)}><SubmitButton className="btn-ghost btn-sm w-9 !px-0 text-muted hover:text-over"><X size={16} aria-label="Remover" /></SubmitButton></form>
              </li>
            ))}
          </ul>
          <details>
            <summary className="btn-ghost"><Plus size={16} aria-hidden />Adicionar alimento extra<ChevronDown size={14} className="summary-chevron text-muted" aria-hidden /></summary>
            <div className="pt-3">
              <FoodPicker action={addExtraItem.bind(null, date)}>
                <input className="input" name="mealType" placeholder="Refeição (ex.: Lanche)" />
              </FoodPicker>
            </div>
          </details>
        </section>
      </div>
    </div>
  );
}
