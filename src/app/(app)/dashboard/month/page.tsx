import { pageContext } from "@/server/context";
import { loadRange, loadWeights } from "@/server/services/stats";
import { addMonths, monthLabel, monthRange, weekdayIndex } from "@/lib/dates";
import { averageAdherence, averageMacros, currentStreak, longestStreak } from "@/lib/stats";
import { DateNav, SubmitButton } from "@/components/ui";
import { saveWeight } from "@/app/actions/profile";

export const metadata = { title: "Dashboard mensal" };

const cell = (a: number | null, has: boolean) =>
  !has || a === null ? "bg-border/60" : a >= 90 ? "bg-brand text-on-brand" : a >= 70 ? "bg-brand/45" : a >= 40 ? "bg-carbs/45" : "bg-over/30";

export default async function MonthDashboard({ searchParams }: PageProps<"/dashboard/month">) {
  const { user, today, date } = await pageContext(searchParams);
  const m = monthRange(date);
  const [{ summaries }, weights] = await Promise.all([loadRange(user.id, m.days, today), loadWeights(user.id, m.start, m.end)]);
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
      <div className="lg:col-span-5"><DateNav base="/dashboard/month" date={date} prev={addMonths(date, -1)} next={addMonths(date, 1)} label={monthLabel(date)} /></div>

      <section className="grid grid-cols-2 gap-3 lg:col-span-5 lg:grid-cols-4 lg:gap-4">
        <div className="card"><div className="text-xs text-muted">Aderência média</div><div className="figure text-2xl font-semibold">{adh === null ? "—" : `${adh}%`}</div></div>
        <div className="card"><div className="text-xs text-muted">Média kcal/dia</div><div className="figure text-2xl font-semibold">{Math.round(avg.kcal)}</div></div>
        <div className="card"><div className="text-xs text-muted">Sequência atual</div><div className="figure text-2xl font-semibold">{currentStreak(summaries, today)} d</div></div>
        <div className="card"><div className="text-xs text-muted">Maior sequência</div><div className="figure text-2xl font-semibold">{longestStreak(summaries)} d</div></div>
      </section>

      <section className="card space-y-2 lg:col-span-2">
        <div className="flex justify-between"><h2 className="font-semibold">Calendário de aderência</h2><span className="text-xs text-muted">{logged} dias registrados</span></div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">{["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: offset }).map((_, i) => <div key={`o${i}`} />)}
          {summaries.map((s, i) => (
            <div key={s.date} title={s.adherence === null ? "Sem dados" : `${s.adherence}%`} style={{ "--delay": `${i * 0.012}s` } as React.CSSProperties} className={`cell-in flex aspect-square items-center justify-center rounded-full text-[11px] lg:text-xs ${cell(s.adherence, s.hasLogs)} ${s.date === today ? "ring-2 ring-foreground" : ""}`}>
              {Number(s.date.slice(8))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted">
          <span className="h-3 w-3 rounded-full bg-over/30" />&lt;40 <span className="h-3 w-3 rounded-full bg-carbs/45" />40+ <span className="h-3 w-3 rounded-full bg-brand/45" />70+ <span className="h-3 w-3 rounded-full bg-brand" />90+
        </div>
      </section>

      <section className="card space-y-2 lg:col-span-3">
        <div className="flex justify-between"><h2 className="font-semibold">Peso</h2><span className="text-xs text-muted">{delta === null ? "" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} kg no mês`}</span></div>
        {weights.length > 0 ? (
          <>
            <div className="fade-in relative h-28 lg:h-44" role="img" aria-label={`Tendência de peso: último ${weights[weights.length - 1].weightKg.toFixed(1)} kg`}>
              {/* linha de base tracejada + linha do peso; os pontos são HTML para não deformar */}
              <div className="absolute inset-x-0 bottom-0 border-t border-dashed border-border" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                {pts.length > 1 && <polyline fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={points.join(" ")} />}
              </svg>
              {pts.map((p, i) => (
                <span
                  key={i}
                  title={`${p.kg.toFixed(1)} kg`}
                  className="pop absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-brand"
                  style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${0.2 + i * 0.05}s` }}
                />
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted"><span>{wMin.toFixed(1)} kg</span><span>último: {weights[weights.length - 1].weightKg.toFixed(1)} kg</span><span>{wMax.toFixed(1)} kg</span></div>
          </>
        ) : <p className="text-xs text-muted">Sem pesagens neste mês.</p>}
        <form action={saveWeight.bind(null, today)} className="flex gap-2">
          <input className="input" name="weight" type="number" step="0.1" inputMode="decimal" placeholder="Peso de hoje (kg)" required />
          <SubmitButton>Salvar</SubmitButton>
        </form>
      </section>
    </div>
  );
}
