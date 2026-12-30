import { test } from "vitest";
import assert from "node:assert/strict";
import { dividirEmParcelas, formatarBRL, lerCentavos } from "./dinheiro.ts";
import { somarMeses } from "./datas.ts";
import { categorizar } from "./categorias.ts";
import { interpretar } from "./lancamento.ts";
import { calcularFolga, calcularRitmo, gastoNoMes, nivelDoLimite, projetarFechamento } from "./limites.ts";
import { aporteNecessario, faturasPorMes, prever, simularCompra, vencimentoDaCompra } from "./previsao.ts";
import type { Conta, ContaAPagar, Transacao } from "./tipos.ts";

const HOJE = "2026-12-18";
const contas: Conta[] = [
  { id: "conta", nome: "Conta", apelidos: ["conta"] },
  { id: "nu", nome: "Nubank", apelidos: ["nubank"], cartao: { fechamento: 19, vencimento: 26 } },
];
const tx = (p: Partial<Transacao>): Transacao => ({
  id: "x", data: "2026-12-10", descricao: "x", valor: 1000, tipo: "gasto", categoriaId: "mercado", contaId: "nu", origem: "importada", ...p,
});
const ler = (s: string) => {
  const r = interpretar(s, HOJE, contas);
  assert.ok(r.ok, `não entendeu: ${s}`);
  return r.valor;
};

test("dinheiro: lê e formata em centavos", () => {
  assert.equal(lerCentavos("32,90"), 3290);
  assert.equal(lerCentavos("32,9"), 3290);
  assert.equal(lerCentavos("32.90"), 3290);
  assert.equal(lerCentavos("1.234,56"), 123456);
  assert.equal(lerCentavos("1.234"), 123400);
  assert.equal(lerCentavos("abc"), null);
  assert.equal(formatarBRL(-123456), "-R$\u00a01.234,56");
});
test("parcelas: sobra vai para a primeira e a soma fecha", () => {
  assert.deepEqual(dividirEmParcelas(10000, 3), [3334, 3333, 3333]);
  for (let n = 1; n <= 24; n++) assert.equal(dividirEmParcelas(99999, n).reduce((a, b) => a + b), 99999);
});
test("datas: meses curtos e bissexto", () => {
  assert.equal(somarMeses("2027-01-31", 1), "2027-02-28");
  assert.equal(somarMeses("2027-01-31", 2), "2027-03-31");
  assert.equal(somarMeses("2027-12-31", 2), "2028-02-29");
});
test("lançamento: exemplos do documento", () => {
  assert.deepEqual([ler("45 mercado").valor, ler("45 mercado").descricao], [4500, "Mercado"]);
  const u = ler("ontem 32,90 uber");
  assert.deepEqual([u.valor, u.data, u.descricao], [3290, "2026-12-17", "Uber"]);
  const t = ler("tênis 600 em 6x nubank");
  assert.deepEqual([t.valor, t.parcelas, t.contaId, t.descricao], [60000, 6, "nu", "Tênis"]);
  const r = ler("recebi 200 pix");
  assert.deepEqual([r.tipo, r.valor, r.contaId], ["receita", 20000, "conta"]);
});
test("lançamento: casos de borda", () => {
  assert.equal(ler("geladeira 10x de 250").valor, 250000);
  assert.equal(ler("R$ 1.250,00 aluguel dia 5").data, "2026-12-05");
  assert.equal(ler("30 farmácia 25/12").data, "2025-12-25");
  const p = ler("2 pizzas 80");
  assert.deepEqual([p.valor, p.valorIncerto], [8000, true]);
  assert.deepEqual(interpretar("mercado", HOJE, contas), { ok: false, falta: "valor" });
  assert.deepEqual(interpretar("  ", HOJE, contas), { ok: false, falta: "texto" });
});
test("categorias: ordem de decisão", () => {
  assert.equal(categorizar("Uber viagem").categoriaId, "transporte");
  assert.equal(categorizar("Uber viagem", [], { "uber viagem": "lazer" }).categoriaId, "lazer");
  assert.equal(categorizar("Uber viagem", [{ contem: "uber", categoriaId: "compras" }], { "uber viagem": "lazer" }).categoriaId, "compras");
  assert.equal(categorizar("PAG*XPTO").categoriaId, null);
});
test("limites: transferência e fatura não são gasto; estorno reduz a categoria", () => {
  const ts = [tx({ valor: 5000 }), tx({ tipo: "estorno", valor: 2000 }), tx({ tipo: "transferencia", valor: 9999 }),
    tx({ tipo: "pagamento_fatura", valor: 9999 }), tx({ tipo: "receita", valor: 9999 }), tx({ data: "2027-01-10", valor: 700 })];
  assert.equal(gastoNoMes(ts, "2026-12", "mercado"), 3000);
  assert.equal(gastoNoMes(ts, "2027-01"), 700);
});
test("limites: folga desconta contas a vencer, mas não a fatura", () => {
  const cs: ContaAPagar[] = [
    { id: "a", nome: "Internet", data: "2026-12-20", valor: 10000, categoriaId: "moradia", contaComoGasto: true },
    { id: "b", nome: "Fatura", data: "2026-12-26", valor: 50000, categoriaId: null, contaComoGasto: false },
  ];
  const f = calcularFolga([tx({ valor: 60000 })], cs, 100000, HOJE);
  assert.deepEqual([f.folga, f.dias, f.porDia], [30000, 14, 2142]);
  assert.equal(calcularFolga([tx({ valor: 200000 })], cs, 100000, HOJE).porDia, 0);
});
test("limites: avisos em 80% e 100%", () => {
  assert.deepEqual([7999, 8000, 9999, 10000].map((g) => nivelDoLimite(g, 10000)), ["livre", "perto", "perto", "atingido"]);
});
test("limites: projeção não multiplica conta fixa", () => {
  const ts = [tx({ valor: 100000, fixa: true }), tx({ valor: 1800 })];
  assert.equal(projetarFechamento(ts, [], HOJE, "mercado"), 103100);
});
test("ritmo: termina no limite", () => {
  const r = calcularRitmo([tx({ valor: 30000, fixa: true })], [], 100000, HOJE);
  assert.equal(r.at(-1)?.esperado, 100000);
  assert.equal(r[17]?.real, 30000);
  assert.equal(r[18]?.real, null);
});
test("cartão: vencimento conforme fechamento, inclusive virada e mês curto", () => {
  const c = { fechamento: 19, vencimento: 26 };
  assert.equal(vencimentoDaCompra("2026-12-19", c), "2026-12-26");
  assert.equal(vencimentoDaCompra("2026-12-20", c), "2027-01-26");
  assert.equal(vencimentoDaCompra("2027-02-28", { fechamento: 31, vencimento: 7 }), "2027-03-07");
  assert.deepEqual(faturasPorMes([tx({ valor: 500 }), tx({ tipo: "estorno", valor: 200 }), tx({ contaId: "conta" })], contas), { "2026-12": 300 });
});
test("previsão: confere com conta feita à mão", () => {
  const e = { hoje: HOJE, meses: 2, saldo: 100000, receitaMensal: 50000, fixasMensais: 20000, assinaturas: 1000, variavelMedia: 15000,
    variavelDesvio: 1000, aportes: 4000, contasRestantes: 5000, faturas: { "2026-12": 30000, "2027-01": 2000 } };
  const p = prever(e);
  // dez: 1000-50-300=650; jan: +500-200-10-20-150-40=+80; fev: +100
  assert.deepEqual(p.map((x) => x.saldo), [65000, 73000, 83000]);
  assert.deepEqual([p[1]!.min, p[1]!.max], [72000, 74000]);
  const f = simularCompra(e.faturas, 10000, 3, HOJE, { fechamento: 19, vencimento: 26 });
  assert.deepEqual(f, { "2026-12": 33334, "2027-01": 5333, "2027-02": 3333 });
  assert.equal(e.faturas["2026-12"], 30000);
});
test("metas: aporte arredonda para cima", () => {
  assert.equal(aporteNecessario(10000, 0, HOJE, "2027-03"), 3334);
  assert.equal(aporteNecessario(100, 500, HOJE, "2027-03"), 0);
});
