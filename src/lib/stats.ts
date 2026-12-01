import { type Macros, ZERO, sumMacros, round1 } from "./nutrition";
import type { DateStr } from "./dates";

export type LogLike = Macros & {
  date: DateStr;
  status: "planned_done" | "substituted" | "extra" | "skipped";
  planItemId: string | null;
};

export type DaySummary = {
  date: DateStr;
  macros: Macros;
  planned: number; // itens do plano no dia
  resolved: number; // planned_done + substituted + skipped? (veja abaixo)
  done: number; // planned_done + substituted
  adherence: number | null; // 0..100, null se não há plano
  hasLogs: boolean;
};

/**
 * Aderência = itens do plano comidos (conforme ou substituídos) / itens do plano.
 * Itens "pulados" contam como não cumpridos. Extras não contam para aderência, só para kcal.
 */
export function summarizeDay(date: DateStr, logs: LogLike[], planned: number | Set<string>): DaySummary {
  const plannedIds = planned instanceof Set ? planned : null;
  const dayLogs = logs.filter((l) => l.date === date);
  const counted = dayLogs.filter((l) => l.status !== "skipped");
  const macros = sumMacros(counted);
  // com opções no plano, só os itens da opção do dia entram na conta da aderência
  const relevant = plannedIds ? dayLogs.filter((l) => !!l.planItemId && plannedIds.has(l.planItemId)) : dayLogs;
  const done = relevant.filter((l) => l.status === "planned_done" || l.status === "substituted").length;
  const resolved = relevant.filter((l) => l.planItemId && l.status !== "extra").length;
  const plannedCount = plannedIds ? plannedIds.size : typeof planned === "number" ? planned : 0;
  return {
    date,
    macros,
    planned: plannedCount,
    resolved,
    done,
    adherence: plannedCount > 0 ? Math.min(100, Math.round((done / plannedCount) * 100)) : null,
    hasLogs: dayLogs.length > 0,
  };
}

export function summarizeRange(
  days: DateStr[], logs: LogLike[], planned: number | ((date: DateStr) => number | Set<string>), today: DateStr,
): DaySummary[] {
  const plannedFor = typeof planned === "function" ? planned : () => planned;
  return days.map((d) => (d > today ? { ...summarizeDay(d, [], plannedFor(d)), adherence: null } : summarizeDay(d, logs, plannedFor(d))));
}

/** Média de macros considerando só dias com registro. */
export function averageMacros(summaries: DaySummary[]): Macros {
  const active = summaries.filter((s) => s.hasLogs);
  if (!active.length) return { ...ZERO };
  const t = sumMacros(active.map((s) => s.macros));
  const n = active.length;
  return { kcal: round1(t.kcal / n), protein: round1(t.protein / n), carbs: round1(t.carbs / n), fat: round1(t.fat / n) };
}

export function averageAdherence(summaries: DaySummary[]): number | null {
  const withAd = summaries.filter((s) => s.adherence !== null && s.hasLogs);
  if (!withAd.length) return null;
  return Math.round(withAd.reduce((a, s) => a + (s.adherence ?? 0), 0) / withAd.length);
}

export function bestWorstDay(summaries: DaySummary[]) {
  const withAd = summaries.filter((s) => s.adherence !== null && s.hasLogs);
  if (!withAd.length) return { best: null, worst: null };
  const sorted = [...withAd].sort((a, b) => (b.adherence ?? 0) - (a.adherence ?? 0));
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

/** Sequência atual de dias consecutivos (terminando hoje ou ontem) com aderência >= threshold. */
export function currentStreak(summaries: DaySummary[], today: DateStr, threshold = 70): number {
  const byDate = new Map(summaries.map((s) => [s.date, s]));
  const ok = (d: DateStr) => (byDate.get(d)?.adherence ?? -1) >= threshold;
  const sorted = summaries.map((s) => s.date).filter((d) => d <= today).sort();
  let i = sorted.length - 1;
  // hoje ainda pode estar em andamento: se não bate a meta, começa por ontem
  if (i >= 0 && sorted[i] === today && !ok(today)) i--;
  let streak = 0;
  for (; i >= 0 && ok(sorted[i]); i--) streak++;
  return streak;
}

export function longestStreak(summaries: DaySummary[], threshold = 70): number {
  let best = 0;
  let cur = 0;
  for (const s of [...summaries].sort((a, b) => a.date.localeCompare(b.date))) {
    if ((s.adherence ?? -1) >= threshold) best = Math.max(best, ++cur);
    else cur = 0;
  }
  return best;
}
