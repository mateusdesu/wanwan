import { pageContext } from "@/server/context";
import { loadRange } from "@/server/services/stats";
import { addDays, formatBR, weekRange, weekdayLabel } from "@/lib/dates";
import { averageAdherence, averageMacros, bestWorstDay } from "@/lib/stats";
import { displayOf } from "@/lib/display";
import { DateNav, ProgressBar } from "@/components/ui";

export const metadata = { title: "Resumo da semana" };

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 py-2">
      <dt>{label}</dt>
      <dd className="figure text-right font-semibold">{value}</dd>
    </div>
  );
}

export default async function WeekDashboard({ searchParams }: PageProps<"/dashboard/week">) {
  const { user, today, date } = await pageContext(searchParams);
  const w = weekRange(date);
  const { profile, summaries } = await loadRange(user.id, w.days, today);
  const d = displayOf(profile);
  const avg = averageMacros(summaries);
  const adh = averageAdherence(summaries);
  const { best, worst } = bestWorstDay(summaries);
  const target = profile?.kcalTarget ?? 0;
  const maxKcal = Math.max(target, ...summaries.map((s) => s.macros.kcal), 1);
  const hasLogs = summaries.some((s) => s.hasLogs);
  const macros = [
    { label: "Proteína", value: avg.protein, dot: "bg-protein" },
    { label: "Carbo", value: avg.carbs, dot: "bg-carbs" },
    { label: "Gordura", value: avg.fat, dot: "bg-fat" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3 lg:items-start lg:gap-6">
      <div className="lg:col-span-3">
        <DateNav base="/dashboard/week" prev={addDays(w.start, -7)} next={addDays(w.start, 7)} label={`${formatBR(w.start).slice(0, 5)} – ${formatBR(w.end).slice(0, 5)}`} />
      </div>

      {!d.hideKcal && (
      <section className="card space-y-3 lg:col-span-2">
        <h2 className="section-title">Calorias por dia</h2>
        {target > 0 && <p className="text-xs text-muted">Linha tracejada: meta de {target} kcal. ▲ marca os dias acima dela.</p>}
        <div className="relative pt-6">
          <ol className="relative flex h-40 items-end gap-1.5 lg:h-64 lg:gap-4">
            {!hasLogs && <li className="absolute inset-0 flex items-center justify-center text-sm text-muted">Nada registrado nesta semana.</li>}
            {target > 0 && <li aria-hidden className="absolute inset-x-0 border-t border-dashed border-control" style={{ bottom: `${(target / maxKcal) * 100}%` }} />}
            {summaries.map((s) => {
              const over = !!target && s.macros.kcal > target;
              return (
                <li key={s.date} className="flex h-full flex-1 flex-col items-center justify-end">
                  <span className="figure whitespace-nowrap text-2xs text-muted" aria-hidden>{s.hasLogs ? `${over ? "▲" : ""}${Math.round(s.macros.kcal)}` : ""}</span>
                  <span className="sr-only">{weekdayLabel(s.date)}: {s.hasLogs ? `${Math.round(s.macros.kcal)} kcal${over ? ", acima da meta" : ""}` : "sem registro"}</span>
                  <span aria-hidden className={`w-full max-w-10 rounded-t-md ${over ? "bg-over" : "bg-brand"}`} style={{ height: `${(s.macros.kcal / maxKcal) * 100}%`, minHeight: s.hasLogs ? 2 : 0 }} />
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex gap-1.5 lg:gap-4" aria-hidden>{summaries.map((s) => <span key={s.date} className="flex-1 text-center text-2xs text-muted lg:text-xs">{weekdayLabel(s.date)}</span>)}</div>
      </section>
      )}

      <dl className="card divide-y divide-border !py-1">
        <Stat label="Aderência média" value={adh === null ? "—" : `${adh}%`} />
        {!d.hideKcal && <Stat label="Média por dia" value={`${Math.round(avg.kcal)} kcal`} />}
        <Stat label="Melhor dia" value={best ? `${weekdayLabel(best.date)} · ${best.adherence}%` : "—"} />
        <Stat label="Pior dia" value={worst ? `${weekdayLabel(worst.date)} · ${worst.adherence}%` : "—"} />
      </dl>

      {!d.hideGrams && (
      <section className="card space-y-3">
        <h2 className="section-title">Média de macros</h2>
        <dl className="grid grid-cols-3 gap-3">
          {macros.map((m) => (
            <div key={m.label}>
              <dt className="flex items-center gap-1.5 text-xs text-muted"><span className={`h-2 w-2 rounded-full ${m.dot}`} aria-hidden />{m.label}</dt>
              <dd className="figure text-xl font-semibold">{Math.round(m.value)} g</dd>
            </div>
          ))}
        </dl>
      </section>
      )}

      <section className="card space-y-3 lg:col-span-2">
        <h2 className="section-title">Aderência por dia</h2>
        {summaries.map((s) => (
          <div key={s.date} className="flex items-center gap-3 text-xs">
            <span className="w-8 text-muted">{weekdayLabel(s.date)}</span>
            <div className="flex-1"><ProgressBar value={s.adherence ?? 0} max={100} label={`Aderência de ${weekdayLabel(s.date)}`} /></div>
            <span className="figure w-10 text-right">{s.adherence === null ? "—" : `${s.adherence}%`}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
