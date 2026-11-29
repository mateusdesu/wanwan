import { pageContext } from "@/server/context";
import { loadRange } from "@/server/services/stats";
import { addDays, formatBR, weekRange, weekdayLabel } from "@/lib/dates";
import { averageAdherence, averageMacros, bestWorstDay } from "@/lib/stats";
import { DateNav } from "@/components/ui";
import { SproutDoodle } from "@/components/doodle";

export const metadata = { title: "Dashboard semanal" };

const delay = (i: number, base = 0.05) => ({ "--delay": `${base + i * 0.05}s` }) as React.CSSProperties;

export default async function WeekDashboard({ searchParams }: PageProps<"/dashboard/week">) {
  const { user, today, date } = await pageContext(searchParams);
  const w = weekRange(date);
  const { profile, summaries } = await loadRange(user.id, w.days, today);
  const avg = averageMacros(summaries);
  const adh = averageAdherence(summaries);
  const { best, worst } = bestWorstDay(summaries);
  const target = profile?.kcalTarget ?? 0;
  const maxKcal = Math.max(target, ...summaries.map((s) => s.macros.kcal), 1);

  return (
    <div className="grid gap-4 lg:grid-cols-3 lg:items-start lg:gap-6">
      <div className="lg:col-span-3">
        <DateNav base="/dashboard/week" date={date} prev={addDays(w.start, -7)} next={addDays(w.start, 7)} label={`${formatBR(w.start).slice(0, 5)} – ${formatBR(w.end).slice(0, 5)}`} />
      </div>

      <section className="card space-y-3 lg:col-span-2 lg:row-span-2">
        <h2 className="font-semibold">Calorias por dia</h2>
        <div className="relative flex h-40 items-end gap-2 lg:h-64 lg:gap-4">
          {!summaries.some((s) => s.hasLogs) && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 text-center text-sm text-muted">
              <SproutDoodle className="h-14 w-14" />
              Nada registrado nesta semana.
            </div>
          )}
          {target > 0 && <div className="fade-in absolute inset-x-0 border-t border-dashed border-brand/60" style={{ bottom: `${(target / maxKcal) * 100}%` }} title={`Meta ${target} kcal`} />}
          {summaries.map((s, i) => (
            <div key={s.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-muted lg:text-xs">{s.hasLogs ? Math.round(s.macros.kcal) : ""}</span>
              <div
                className={`grow-y w-full max-w-12 rounded-t-[0.9rem] rounded-b-sm ${target && s.macros.kcal > target ? "bg-over" : "bg-brand"}`}
                style={{ height: `${(s.macros.kcal / maxKcal) * 100}%`, minHeight: s.hasLogs ? 2 : 0, ...delay(i) }}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2 lg:gap-4">{summaries.map((s) => <span key={s.date} className="flex-1 text-center text-[10px] text-muted lg:text-xs">{weekdayLabel(s.date)}</span>)}</div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:row-span-2 lg:gap-4">
        <div className="card"><div className="text-xs text-muted">Aderência média</div><div className="figure text-2xl font-semibold">{adh === null ? "—" : `${adh}%`}</div></div>
        <div className="card"><div className="text-xs text-muted">Média kcal/dia</div><div className="figure text-2xl font-semibold">{Math.round(avg.kcal)}</div></div>
        <div className="card"><div className="text-xs text-muted">Melhor dia</div><div className="font-semibold">{best ? `${weekdayLabel(best.date)} · ${best.adherence}%` : "—"}</div></div>
        <div className="card"><div className="text-xs text-muted">Pior dia</div><div className="font-semibold">{worst ? `${weekdayLabel(worst.date)} · ${worst.adherence}%` : "—"}</div></div>
      </section>

      <section className="card space-y-2 lg:col-span-1">
        <h2 className="font-semibold">Média de macros</h2>
        <div className="grid grid-cols-3 text-center">
          <div><div className="figure text-lg font-semibold text-protein">{Math.round(avg.protein)} g</div><div className="text-xs text-muted">Proteína</div></div>
          <div><div className="figure text-lg font-semibold text-carbs">{Math.round(avg.carbs)} g</div><div className="text-xs text-muted">Carbo</div></div>
          <div><div className="figure text-lg font-semibold text-fat">{Math.round(avg.fat)} g</div><div className="text-xs text-muted">Gordura</div></div>
        </div>
      </section>

      <section className="card space-y-1 lg:col-span-2">
        <h2 className="font-semibold">Aderência por dia</h2>
        {summaries.map((s, i) => (
          <div key={s.date} className="flex items-center gap-2 text-xs">
            <span className="w-8 text-muted">{weekdayLabel(s.date)}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-border"><div className="grow-x h-full bg-brand" style={{ width: `${s.adherence ?? 0}%`, ...delay(i, 0.2) }} /></div>
            <span className="w-9 text-right">{s.adherence === null ? "—" : `${s.adherence}%`}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
