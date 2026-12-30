"use client";
import Link from "next/link";
import { A_PAGAR, HOJE, LIMITE_GERAL } from "@/dados/demo";
import { dataRelativa } from "@/domain/datas";
import { useLoja } from "@/estado/loja";
import { Capivara } from "@/ui/Capivara";
import { GraficoRitmo } from "@/ui/GraficoRitmo";
import { Icone } from "@/ui/Icone";
import { BotaoLancar, Dinheiro, DinheiroVivo, Estados } from "@/ui/pecas";
import { Remanso } from "@/ui/Remanso";
import { marca } from "@/config/marca";

export default function Inicio() {
  const l = useLoja();
  if (l.vazio)
    return (
      <div className="grid max-w-xl gap-3 py-4">
        <Capivara humor="boas-vindas" className="w-64" />
        <h1 className="text-5xl font-extrabold tracking-tighter">Boas-vindas ao {marca.nome}</h1>
        <p className="text-lg text-nevoa">Lance seu primeiro gasto e veja quanto ainda cabe no mês. Basta escrever algo como “45 mercado”.</p>
        <BotaoLancar>Lançar o primeiro gasto</BotaoLancar>
      </div>
    );
  const { folga: f } = l;
  const passou = f.folga < 0;
  const vencimentos = [...A_PAGAR, { id: "fatura", nome: "Fatura do Nubank", data: "2026-12-26", valor: l.faturaAtual, contaComoGasto: false }];
  return (
    <Estados>
      <h1 className="sr-only">Início</h1>
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <section aria-label="Folga do mês" className="lg:sticky lg:top-6 lg:self-start">
          <Remanso livre={f.folga / f.limite} humor={l.humor} />
          <div className="placa em-creme relative rounded-b-[28px] px-5 pb-5 pt-5 sm:px-7">
            <p className="text-lg font-semibold">{passou ? "Você passou do limite do mês em" : "Você ainda pode gastar"}</p>
            <p className="numero mt-1 text-[clamp(3.4rem,17vw,5.6rem)] lg:text-[clamp(3.6rem,6.4vw,5.6rem)]"><DinheiroVivo valor={Math.abs(f.folga)} /></p>
            <p className="mt-3 text-lg">{passou ? "O próximo mês começa zerado, em 01/01." : <><strong><Dinheiro valor={f.porDia} /> por dia</strong> até 31/12</>}</p>
            <details className="mt-3 border-t-2 border-creme-fundo pt-1">
              <summary className="flex min-h-11 list-none items-center gap-1 font-bold"><Icone nome="seta" className="size-5" />Como chegamos nesse valor</summary>
              <dl className="tabular grid grid-cols-[1fr_auto] gap-y-1.5 pb-1">
                <dt>Limite do mês</dt><dd className="text-right"><Dinheiro valor={f.limite} /></dd>
                <dt>Já gasto</dt><dd className="text-right">menos <Dinheiro valor={f.gasto} /></dd>
                <dt>Contas que ainda vencem</dt><dd className="text-right">menos <Dinheiro valor={f.compromissos} /></dd>
              </dl>
              <p className="mt-2 text-sm">Compras no cartão contam na data da compra. Por isso a fatura não entra de novo aqui.</p>
            </details>
          </div>
        </section>
        <div className="grid min-w-0 content-start gap-9">
          {(l.revisar.length > 0 || l.perto.length > 0) ? (
            <section aria-labelledby="atencao">
              <h2 id="atencao" className="text-2xl font-bold tracking-tight">Pede sua atenção</h2>
              <ul className="mt-2">
                {l.perto.map((c) => (
                  <li key={c.id}><Link href="/demo/limites" className="flex min-h-16 items-center gap-3 border-b border-linha py-2">
                    <Icone nome="alerta" /><span className="flex-1"><strong>{c.nome}</strong> em {Math.round((c.gasto / c.limite) * 100)}% do limite<span className="block text-sm text-nevoa">{c.gasto < c.limite ? <>Restam <Dinheiro valor={c.limite - c.gasto} /></> : <>Passou <Dinheiro valor={c.gasto - c.limite} /></>}</span></span><Icone nome="seta" className="size-5" />
                  </Link></li>
                ))}
                {l.revisar.length > 0 && (
                  <li><Link href="/demo/transacoes?ver=revisar" className="flex min-h-16 items-center gap-3 border-b border-linha py-2">
                    <Icone nome="interrogacao" /><span className="flex-1"><strong>{l.revisar.length} {l.revisar.length === 1 ? "transação" : "transações"}</strong> sem categoria<span className="block text-sm text-nevoa">Leva menos de um minuto</span></span><Icone nome="seta" className="size-5" />
                  </Link></li>
                )}
              </ul>
            </section>
          ) : (
            <p className="flex items-center gap-3 text-lg"><Icone nome="certo" />Nada pede sua atenção agora.</p>
          )}
          <section aria-labelledby="ritmo">
            <h2 id="ritmo" className="text-2xl font-bold tracking-tight">{l.diferenca > 0 ? <>Você está <Dinheiro valor={l.diferenca} /> acima do ritmo</> : <>Você está <Dinheiro valor={-l.diferenca} /> abaixo do ritmo</>}</h2>
            <div className="mt-3"><GraficoRitmo pontos={l.ritmo} limite={LIMITE_GERAL} /></div>
          </section>
          <section aria-labelledby="vence">
            <h2 id="vence" className="text-2xl font-bold tracking-tight">Próximos vencimentos</h2>
            <ul className="mt-2">
              {vencimentos.map((v) => (
                <li key={v.id} className="flex min-h-14 items-center justify-between gap-4 border-b border-linha py-2">
                  <span><strong>{v.nome}</strong><span className="block text-sm text-nevoa">{dataRelativa(v.data, HOJE)}{v.contaComoGasto ? "" : ", compras já contadas no limite"}</span></span>
                  <Dinheiro valor={v.valor} className="font-bold" />
                </li>
              ))}
            </ul>
          </section>
          <Link href="/demo/retrospectiva" className="group flex items-center justify-between gap-4 rounded-[28px] bg-tangerina p-5 text-noite shadow-[0_7px_0_var(--color-tangerina-funda)] focus-visible:outline-creme">
            <span><span className="block font-numero text-3xl font-extrabold leading-none tracking-tight">Seu novembro está pronto</span><span className="mt-2 block font-semibold">Ver a retrospectiva</span></span>
            <Capivara humor="boas-vindas" className="-mb-5 w-32 shrink-0" />
          </Link>
        </div>
      </div>
    </Estados>
  );
}
