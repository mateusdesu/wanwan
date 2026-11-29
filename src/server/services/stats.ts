import { countPlanItems, getActivePlan } from "./plan";
import { getLogs, getWater } from "./log";
import { getProfile, getWeights } from "./profile";
import { summarizeRange } from "@/lib/stats";
import { num } from "@/lib/nutrition";

/** Carrega e agrega um intervalo de dias. Agregação feita em memória (≤ 31 dias por usuário). */
export async function loadRange(userId: string, days: string[], today: string) {
  const start = days[0];
  const end = days[days.length - 1];
  const [plan, logs, profile, water] = await Promise.all([
    getActivePlan(userId), getLogs(userId, start, end), getProfile(userId), getWater(userId, start, end),
  ]);
  const plannedCount = countPlanItems(plan);
  const summaries = summarizeRange(days, logs, plannedCount, today);
  return { plan, logs, profile, summaries, plannedCount, water };
}

export async function loadWeights(userId: string, start: string, end: string) {
  return (await getWeights(userId, start, end)).map((w) => ({ date: w.date, weightKg: num(w.weightKg) }));
}
