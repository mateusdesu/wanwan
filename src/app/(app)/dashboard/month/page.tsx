import { pageContext } from "@/server/context";
import { loadRange, loadWeights } from "@/server/services/stats";
import { addMonths, monthLabel, monthRange, weekdayIndex } from "@/lib/dates";
import { averageAdherence, averageMacros, currentStreak, longestStreak } from "@/lib/stats";
import { displayOf } from "@/lib/display";
import { DateNav, SubmitButton } from "@/components/ui";
import { saveWeight } from "@/app/actions/profile";

export const metadata = { title: "Resumo do mês" };

const days = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

export default async function MonthDashboard({ searchParams }: PageProps<"/dashboard/month">) {
  const { user, today, date } = await pageContext(searchParams);
  const m = monthRange(date);
  const [{ summaries, profile }, weights] = await Promise.all([loadRange(user.id, m.days, today), loadWeights(user.id, m.start, m.end)]);
  const d = displayOf(profile);
  const avg = averageMacros(summaries);
  const adh = averageAdherence(summaries);
  const logged = summaries.filter((s) => s.hasLogs).length;
  const offset = weekdayIndex(m.start);

  const wMin = Math.min(...weights.map((w) => w.weightKg));
  const wMax = Math.max(...weights.map((w) => w.weightKg));
  const span = Math.max(wMax - wMin, 0.5);
  // x pelo dia do mês (espaçamento honesto entre pesagens); com um só valor, a linha fica no meio
  const pts = weights.map((w) => ({
    x: ((Number(w.date.slice(8)) - 1) / Math.max(m.days.length - 1, 1)) * 100,
    y: weights.length === 1 ? 50 : 88 - ((w.weightKg - wMin) / span) * 76,
    kg: w.weightKg,
  }));
  const points = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  const delta = weights.length > 1 ? weights[weights.length - 1].weightKg - weights[0].weightKg : null;

  return (
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6">
      <div className="lg:col-span-5"><DateNav base="/dashboard/month" prev={addMonths(date, -1)} next={addMonths(date, 1)} label={monthLabel(date)} /></div>

      <dl className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-cols-4 lg:gap-4">
        {[
          { label: "Média do plano", value: adh === null ? "—" : `${adh}%` },
          ...(d.hideKcal ? [] : [{ label: "Média por dia", value: `${Math.round(avg.kcal)} kcal` }]),
          { label: "Sequência atual", value: days(currentStreak(summaries, today)) },
          { label: "Maior sequência", value: days(longestStreak(summaries)) },
        ].map((x) => (
          <div key={x.label} className="card"><dt className="text-xs text-muted">{x.label}</dt><dd className="figure text-2xl font-semibold">{x.value}</dd></div>
        ))}
      </dl>

      <section className="card space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="section-title">Seu plano no mês</h2><span className="text-xs text-muted">{days(logged)} com registro</span></div>
        <div className="grid grid-cols-7 gap-1 text-center text-2xs text-muted" aria-hidden>{["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i}>{d}</span>)}</div>
        <ol className="grid grid-cols-7 gap-1">
          {Array.from({ length: offset }).map((_, i) => <li key={`o${i}`} aria-hidden />)}
          {summaries.map((s) => {
            const value = s.hasLogs ? s.adherence : null;
            const day = Number(s.date.slice(8));
            return (
              <li key={s.date} className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-fill text-xs ${s.date === today ? "ring-2 ring-foreground" : ""}`}>
                {/* o comprimento da barra é a aderência: não depende de cor e não cruza o número */}
                {value !== null && (
                  <span aria-hidden className="absolute inset-x-1.5 bottom-1.5 h-1 overflow-hidden rounded-full bg-card">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
                  </span>
                )}
                <span aria-hidden className={`figure relative ${value === null ? "text-muted" : "font-semibold"}`}>{day}</span>
                <span className="sr-only">Dia {day}: {value === null ? "sem dados" : `${value}% do plano`}</span>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted">A barra de cada dia mostra a parte do plano cumprida.</p>
      </section>

      <section className="card space-y-3 lg:col-span-3">
        <div className="flex items-baseline justify-between gap-3"><h2 className="section-title">Peso</h2><span className="text-xs text-muted">{delta === null ? "" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} kg no mês`}</span></div>
        {weights.length > 0 ? (
          <>
            <div className="relative h-28 lg:h-44" role="img" aria-label={`Tendência de peso: último ${weights[weights.length - 1].weightKg.toFixed(1)} kg`}>
              {/* linha de base tracejada + linha do peso; os pontos são HTML para não deformar */}
              <div className="absolute inset-x-0 bottom-0 border-t border-dashed border-border" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                {pts.length > 1 && <polyline fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={points.join(" ")} />}
              </svg>
              {pts.map((p, i) => (
                <span
                  key={i}
                  title={`${p.kg.toFixed(1)} kg`}
                  className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-brand"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted"><span>{wMin.toFixed(1)} kg</span><span>último: {weights[weights.length - 1].weightKg.toFixed(1)} kg</span><span>{wMax.toFixed(1)} kg</span></div>
          </>
        ) : <p className="text-sm text-muted">Sem pesagens neste mês.</p>}
        <form action={saveWeight.bind(null, today)} className="flex items-end gap-2">
          <label className="field-label min-w-0 flex-1">Peso de hoje (kg)<input className="input" name="weight" type="number" step="0.1" inputMode="decimal" placeholder="Ex.: 68,5" required /></label>
          <SubmitButton>Salvar</SubmitButton>
        </form>
      </section>
    </div>
  );
}
