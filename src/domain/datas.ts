/** Datas civis "AAAA-MM-DD", sem horário nem fuso. */
export type Data = string;
export type Mes = string;

const p2 = (n: number) => String(n).padStart(2, "0");
const partes = (d: Data) => d.split("-").map(Number) as [number, number, number];

export const mesDe = (d: Data): Mes => d.slice(0, 7);
export const diaDe = (d: Data): number => Number(d.slice(8, 10));

export function diasNoMes(m: Mes): number {
  const [a, mm] = m.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, mm, 0)).getUTCDate();
}
export function somarDias(d: Data, n: number): Data {
  const [a, m, dia] = partes(d);
  return new Date(Date.UTC(a, m - 1, dia + n)).toISOString().slice(0, 10);
}
export function somarMesesAoMes(m: Mes, n: number): Mes {
  const [a, mm] = m.split("-").map(Number) as [number, number];
  const t = a * 12 + (mm - 1) + n;
  return `${Math.floor(t / 12)}-${p2((t % 12) + 1)}`;
}
/** Dia do mês, limitado ao último dia em meses curtos. */
export const diaNoMes = (m: Mes, dia: number): Data => `${m}-${p2(Math.min(dia, diasNoMes(m)))}`;
/** 31/01 + 1 mês = 28/02. Some sempre a partir da data original, para não "encolher" o dia. */
export const somarMeses = (d: Data, n: number): Data => diaNoMes(somarMesesAoMes(mesDe(d), n), diaDe(d));
export const diaDaSemana = (d: Data): number => {
  const [a, m, dia] = partes(d);
  return new Date(Date.UTC(a, m - 1, dia)).getUTCDay();
};
export function dataValida(a: number, m: number, d: number): boolean {
  return m >= 1 && m <= 12 && d >= 1 && d <= diasNoMes(`${a}-${p2(m)}`);
}

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const nomeMes = (m: Mes): string => MESES[Number(m.slice(5, 7)) - 1] ?? "";
export const mesCurto = (m: Mes): string => nomeMes(m).slice(0, 3);
export const dataCurta = (d: Data): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export function dataRelativa(d: Data, hoje: Data): string {
  if (d === hoje) return "Hoje";
  if (d === somarDias(hoje, -1)) return "Ontem";
  if (d === somarDias(hoje, 1)) return "Amanhã";
  const s = DIAS[diaDaSemana(d)] ?? "";
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}, ${dataCurta(d)}`;
}
