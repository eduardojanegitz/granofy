/** Dinheiro é sempre inteiro em centavos. */
export type Centavos = number;

export function formatarBRL(c: Centavos): string {
  const abs = Math.abs(c);
  const reais = String(Math.trunc(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${c < 0 ? "-" : ""}R$\u00a0${reais},${String(abs % 100).padStart(2, "0")}`;
}

/** Aceita "45", "32,90", "32.90", "1.234" e "1.234,56". Não passa por ponto flutuante. */
export function lerCentavos(texto: string): Centavos | null {
  const t = texto.trim().replace(/^r\$\s*/i, "");
  const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(t) ?? /^(\d+)\.(\d{2})$/.exec(t);
  if (!m?.[1]) return null;
  const v = Number(m[1].replace(/\./g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(v) ? v : null;
}

/** Os centavos que sobram vão para a primeira parcela. */
export function dividirEmParcelas(total: Centavos, n: number): Centavos[] {
  if (!Number.isInteger(n) || n < 1) throw new Error("Número de parcelas inválido");
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? base + (total - base * n) : base));
}
