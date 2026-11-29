import { pageContext } from "@/server/context";
import { loadRange } from "@/server/services/stats";
import { addDays, formatBR, weekdayLabel } from "@/lib/dates";
import { Droplet } from "lucide-react";
import { CountUp, DateNav, MacroRow, ProgressBar } from "@/components/ui";

export const metadata = { title: "Dashboard diário" };

export default async function DayDashboard({ searchParams }: PageProps<"/dashboard/day">) {
  const { user, today, date } = await pageContext(searchParams);
  const { plan, logs, profile, summaries, water } = await loadRange(user.id, [date], today);
  const s = summaries[0];
  const byItem = new Map(logs.filter((l) => l.planItemId).map((l) => [l.planItemId!, l]));
  const kcalT = profile?.kcalTarget ?? null;
  const waterMl = water.get(date) ?? 0;

  return (
    <div className="space-y-4 lg:columns-2 lg:gap-6 lg:space-y-0 [&>*]:break-inside-avoid lg:[&>*]:mb-6">
      <div className="lg:[column-span:all]"><DateNav base="/dashboard/day" date={date} prev={addDays(date, -1)} next={addDays(date, 1)} label={`${weekdayLabel(date)}, ${formatBR(date)}`} /></div>

      <section className="card space-y-2">
        <div className="flex items-end justify-between">
          <div><div className="figure text-4xl font-semibold"><CountUp value={s.macros.kcal} /></div><div className="text-xs text-muted">kcal consumidas{kcalT ? ` · meta ${kcalT}` : ""}</div></div>
          {kcalT ? <div className="text-right text-sm"><div className="font-semibold">{Math.round((s.macros.kcal / kcalT) * 100)}%</div><div className="text-xs text-muted">da meta</div></div> : null}
        </div>
        <ProgressBar value={s.macros.kcal} max={kcalT} />
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Macros</h2>
        <MacroRow label="Proteína" value={s.macros.protein} target={profile?.proteinTarget} color="bg-protein" delay={0.15} />
        <MacroRow label="Carboidrato" value={s.macros.carbs} target={profile?.carbTarget} color="bg-carbs" delay={0.25} />
        <MacroRow label="Gordura" value={s.macros.fat} target={profile?.fatTarget} color="bg-fat" delay={0.35} />
      </section>

      <section className="card space-y-2">
        <div className="flex justify-between"><h2 className="font-semibold">Aderência ao plano</h2><span className="font-semibold text-brand">{s.adherence === null ? "—" : `${s.adherence}%`}</span></div>
        <p className="text-xs text-muted">{s.done} de {s.planned} itens do plano cumpridos</p>
        {plan?.meals.map((m, idx) => {
          const done = m.items.filter((i) => { const l = byItem.get(i.id); return l && (l.status === "planned_done" || l.status === "substituted"); }).length;
          return (
            <div key={m.id}>
              <div className="mb-1 flex justify-between text-xs"><span>{m.name}</span><span className="text-muted">{done}/{m.items.length}</span></div>
              <ProgressBar value={done} max={m.items.length} delay={0.15 + idx * 0.06} />
            </div>
          );
        })}
      </section>

      <section className="card space-y-2">
        <div className="flex justify-between text-sm"><h2 className="flex items-center gap-1.5 font-semibold"><Droplet size={16} className="text-water" aria-hidden />Água</h2><span className="text-muted">{waterMl} / {profile?.waterTargetMl ?? 2000} ml</span></div>
        <ProgressBar value={waterMl} max={profile?.waterTargetMl ?? 2000} color="bg-water" />
      </section>
    </div>
  );
}
