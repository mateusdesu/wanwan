// Datas são sempre strings "YYYY-MM-DD" (data local do usuário). Aritmética em UTC para evitar bugs de fuso.

export type DateStr = string;

export function todayIn(timezone: string, now: Date = new Date()): DateStr {
  // en-CA formata como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isDateStr(s: unknown): s is DateStr {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function toUTC(s: DateStr): Date {
  return new Date(s + "T00:00:00Z");
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = toUTC(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = segunda ... 6 = domingo */
export function weekdayIndex(s: DateStr): number {
  return (toUTC(s).getUTCDay() + 6) % 7;
}

export function weekRange(s: DateStr): { start: DateStr; end: DateStr; days: DateStr[] } {
  const start = addDays(s, -weekdayIndex(s));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return { start, end: days[6], days };
}

export function monthRange(s: DateStr): { start: DateStr; end: DateStr; days: DateStr[] } {
  const [y, m] = s.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = Array.from({ length: last }, (_, i) => `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`);
  return { start, end: days[last - 1], days };
}

export function addMonths(s: DateStr, n: number): DateStr {
  const [y, m] = s.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export function weekdayLabel(s: DateStr): string {
  return WEEKDAYS[weekdayIndex(s)];
}

export function formatBR(s: DateStr): string {
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
}

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function monthLabel(s: DateStr): string {
  const [y, m] = s.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Hora (0–23) agora no fuso do usuário. */
export function hourIn(timezone: string, now: Date = new Date()): number {
  const h = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" }).format(now);
  return Number(h);
}

const MONTHS_LOWER = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "29 de novembro" */
export function dayMonthLabel(s: DateStr): string {
  const [, m, d] = s.split("-").map(Number);
  return `${d} de ${MONTHS_LOWER[m - 1]}`;
}
