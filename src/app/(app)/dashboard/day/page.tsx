import { pageContext } from "@/server/context";
import { loadRange } from "@/server/services/stats";
import { addDays, formatBR, weekdayLabel } from "@/lib/dates";
import { displayOf } from "@/lib/display";
import { plannedItemsForDay } from "@/lib/plan-options";
import { CountUp, DateNav, MacroRow, ProgressBar } from "@/components/ui";

export const metadata = { title: "Resumo do dia" };

export default async function DayDashboard({ searchParams }: PageProps<"/dashboard/day">) {
  const { user, today, date } = await pageContext(searchParams);
  const { plan, logs, profile, summaries, water } = await loadRange(user.id, [date], today);
  const s = summaries[0];
  const d = displayOf(profile);
  const byItem = new Map(logs.filter((l) => l.planItemId).map((l) => [l.planItemId!, l]));
  const kcalT = profile?.kcalTarget ?? null;
  const waterMl = water.get(date) ?? 0;
  const waterT = profile?.waterTargetMl ?? 2000;

  return (
    <div className="space-y-4 lg:columns-2 lg:gap-6 lg:space-y-0 lg:[&>*]:mb-6 [&>*]:break-inside-avoid">
      <div className="lg:[column-span:all]"><DateNav base="/dashboard/day" prev={addDays(date, -1)} next={addDays(date, 1)} label={`${weekdayLabel(date)}, ${formatBR(date)}`} /></div>

      {!d.hideKcal && (
        <section className="card space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div><div className="figure text-4xl font-bold"><CountUp value={s.macros.kcal} /></div><div className="text-xs text-muted">kcal consumidas{kcalT ? ` · meta ${kcalT}` : ""}</div></div>
            {kcalT ? <div className="text-right"><div className="figure font-semibold">{Math.round((s.macros.kcal / kcalT) * 100)}%</div><div className="text-xs text-muted">da meta</div></div> : null}
          </div>
          <ProgressBar value={s.macros.kcal} max={kcalT} label="Calorias" />
        </section>
      )}

      {!d.hideGrams && (
        <section className="card space-y-4">
          <h2 className="section-title">Macros</h2>
          <MacroRow label="Proteína" value={s.macros.protein} target={profile?.proteinTarget} color="bg-protein" />
          <MacroRow label="Carboidrato" value={s.macros.carbs} target={profile?.carbTarget} color="bg-carbs" />
          <MacroRow label="Gordura" value={s.macros.fat} target={profile?.fatTarget} color="bg-fat" />
        </section>
      )}

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between gap-3"><h2 className="section-title">Aderência ao plano</h2><span className="figure section-title">{s.adherence === null ? "—" : `${s.adherence}%`}</span></div>
        <p className="text-xs text-muted">{s.done} de {s.planned} itens do plano cumpridos</p>
        {plan?.meals.map((m) => {
          const ids = plannedItemsForDay([m], new Set(byItem.keys()));
          const done = m.items.filter((i) => ids.has(i.id) && (byItem.get(i.id)?.status === "planned_done" || byItem.get(i.id)?.status === "substituted")).length;
          return (
            <div key={m.id}>
              <div className="mb-1.5 flex justify-between gap-3 text-sm"><span>{m.name}</span><span className="figure text-muted">{done} de {ids.size}</span></div>
              <ProgressBar value={done} max={ids.size} label={m.name} />
            </div>
          );
        })}
      </section>

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between gap-3"><h2 className="section-title">Água</h2><span className="figure text-sm text-muted">{waterMl} / {waterT} ml</span></div>
        <ProgressBar value={waterMl} max={waterT} color="bg-water" label="Água" warnOver={false} />
      </section>
    </div>
  );
}
