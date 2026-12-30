/** Datas civis "AAAA-MM-DD", sem horário nem fuso. */
export type CivilDate = string;
export type Month = string;

const p2 = (n: number) => String(n).padStart(2, "0");
const parts = (d: CivilDate) => d.split("-").map(Number) as [number, number, number];

export const monthOf = (d: CivilDate): Month => d.slice(0, 7);
export const dayOf = (d: CivilDate): number => Number(d.slice(8, 10));

export function daysInMonth(m: Month): number {
  const [a, mm] = m.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, mm, 0)).getUTCDate();
}
export function addDays(d: CivilDate, n: number): CivilDate {
  const [a, m, day] = parts(d);
  return new Date(Date.UTC(a, m - 1, day + n)).toISOString().slice(0, 10);
}
export function shiftMonth(m: Month, n: number): Month {
  const [a, mm] = m.split("-").map(Number) as [number, number];
  const t = a * 12 + (mm - 1) + n;
  return `${Math.floor(t / 12)}-${p2((t % 12) + 1)}`;
}
/** Dia do mês, limitado ao último dia em meses curtos. */
export const dayInMonth = (m: Month, day: number): CivilDate => `${m}-${p2(Math.min(day, daysInMonth(m)))}`;
/** 31/01 + 1 mês = 28/02. Some sempre a partir da data original, para não "encolher" o dia. */
export const addMonths = (d: CivilDate, n: number): CivilDate => dayInMonth(shiftMonth(monthOf(d), n), dayOf(d));
export const dayOfWeek = (d: CivilDate): number => {
  const [a, m, day] = parts(d);
  return new Date(Date.UTC(a, m - 1, day)).getUTCDay();
};
export function isValidDate(a: number, m: number, d: number): boolean {
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(`${a}-${p2(m)}`);
}

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const monthName = (m: Month): string => MONTHS[Number(m.slice(5, 7)) - 1] ?? "";
export const shortMonth = (m: Month): string => monthName(m).slice(0, 3);
export const shortDate = (d: CivilDate): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export function relativeDate(d: CivilDate, today: CivilDate): string {
  if (d === today) return "Hoje";
  if (d === addDays(today, -1)) return "Ontem";
  if (d === addDays(today, 1)) return "Amanhã";
  const s = WEEKDAYS[dayOfWeek(d)] ?? "";
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}, ${shortDate(d)}`;
}
