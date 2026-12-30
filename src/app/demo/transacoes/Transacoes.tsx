"use client";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CONTAS, HOJE } from "@/dados/demo";
import { chaveEstabelecimento, normalizar } from "@/domain/categorias";
import { dataRelativa } from "@/domain/datas";
import type { Transacao } from "@/domain/tipos";
import { precisaRevisar, useLoja, type Escopo } from "@/estado/loja";
import { Icone } from "@/ui/Icone";
import { BotaoLancar, Dinheiro, Estados, Titulo } from "@/ui/pecas";

type Filtro = "todas" | "revisar" | "gastos" | "receitas";
const FILTROS: { id: Filtro; nome: string }[] = [{ id: "todas", nome: "Todas" }, { id: "revisar", nome: "A revisar" }, { id: "gastos", nome: "Gastos" }, { id: "receitas", nome: "Receitas" }];
const TIPO: Partial<Record<Transacao["tipo"], string>> = { transferencia: "Entre suas contas, não conta como gasto", pagamento_fatura: "Fatura, não conta como gasto", estorno: "Estorno", receita: "Receita" };
const suave = { duration: 0.24, ease: [0.12, 0.9, 0.2, 1] as const };

function Valor({ t, className = "" }: { t: Transacao; className?: string }) {
  const entra = t.tipo === "receita" || t.tipo === "estorno";
  return <span className={`tabular inline-flex items-center gap-1 font-bold ${entra ? "text-entrou" : ""} ${className}`}>{entra && <><Icone nome="entrou" className="size-4" /><span className="sr-only">Entrada de </span></>}<Dinheiro valor={t.valor} /></span>;
}

export function Transacoes({ inicial }: { inicial: Filtro }) {
  const l = useLoja();
  const [filtro, setFiltro] = useState<Filtro>(inicial);
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const lista = l.passadas
    .filter((t) => (filtro === "revisar" ? precisaRevisar(t) : filtro === "gastos" ? t.tipo === "gasto" : filtro === "receitas" ? t.tipo === "receita" || t.tipo === "estorno" : true))
    .filter((t) => !busca || normalizar(t.descricao).includes(normalizar(busca)))
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  const dias = [...new Set(lista.map((t) => t.data))];
  const selecionada = l.transacoes.find((t) => t.id === aberta);

  return (
    <Estados vazio={{ titulo: "Nenhuma transação ainda", texto: "Escreva seu primeiro gasto em uma linha. A importação de OFX e CSV chega na etapa 3.", acao: <BotaoLancar /> }}>
      <Titulo>Transações</Titulo>
      <div className="mb-6 flex flex-col gap-3 xl:flex-row">
        <label className="relative flex-1"><span className="sr-only">Buscar por descrição</span><Icone nome="busca" className="pointer-events-none absolute left-3.5 top-3 size-6 text-nevoa" /><input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar" className="campo pl-12 placeholder:text-nevoa" /></label>
        <div role="group" aria-label="Filtro" className="flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="min-h-11 rounded-xl border-[1.5px] border-[#6d7ab8] px-3 text-sm font-bold aria-pressed:border-creme aria-pressed:bg-creme aria-pressed:text-noite">{f.nome}{f.id === "revisar" && l.revisar.length > 0 ? ` (${l.revisar.length})` : ""}</button>
          ))}
        </div>
      </div>
      <LayoutGroup>
        {lista.length === 0 && (
          <div className="py-8"><p className="text-xl font-bold">{filtro === "revisar" && !busca ? "Tudo revisado" : "Nada encontrado"}</p><p className="text-nevoa">{filtro === "revisar" && !busca ? "Todas as transações têm categoria." : "Tente outra palavra ou outro filtro."}</p>
            <button type="button" className="botao-quieto mt-4" onClick={() => { setFiltro("todas"); setBusca(""); }}>Ver todas</button></div>
        )}
        <div className="xl:columns-2 xl:gap-12">
          {dias.map((d) => (
            <section key={d} className="mb-7 break-inside-avoid" aria-label={dataRelativa(d, HOJE)}>
              <h2 className="font-sans text-base font-bold text-nevoa">{dataRelativa(d, HOJE)}</h2>
              <ul>
                {lista.filter((t) => t.data === d).map((t) => {
                  const c = l.categorias.find((x) => x.id === t.categoriaId);
                  return (
                    <li key={t.id} className="border-b border-linha">
                      <button type="button" onClick={() => setAberta(t.id)} className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
                        <Icone nome={c?.icone ?? (t.tipo === "gasto" ? "interrogacao" : t.tipo === "receita" || t.tipo === "estorno" ? "entrou" : "repetir")} cor={c?.cor} />
                        <span className="min-w-0 flex-1">
                          <motion.span layoutId={`d-${t.id}`} layout="position" transition={suave} className="block truncate font-bold">{t.descricao}</motion.span>
                          <span className="block text-sm text-nevoa">{c?.nome ?? TIPO[t.tipo] ?? "Sem categoria"}{t.parcela ? `, parcela ${t.parcela.n} de ${t.parcela.total}` : ""}{t.pendente ? ", pendente" : ""}{t.naFila ? ", na fila" : ""}</span>
                        </span>
                        <motion.span layoutId={`v-${t.id}`} layout="position" transition={suave}><Valor t={t} /></motion.span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <AnimatePresence>{selecionada && <Detalhe key={selecionada.id} t={selecionada} fechar={() => setAberta(null)} />}</AnimatePresence>
      </LayoutGroup>
    </Estados>
  );
}

function Detalhe({ t, fechar }: { t: Transacao; fechar: () => void }) {
  const l = useLoja();
  const ref = useRef<HTMLDialogElement>(null);
  const [nova, setNova] = useState<string | null>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  const atual = l.categorias.find((c) => c.id === t.categoriaId);
  const parecidas = l.transacoes.filter((x) => x.id !== t.id && chaveEstabelecimento(x.descricao) === chaveEstabelecimento(t.descricao)).length;
  const aplicar = (e: Escopo) => { if (nova) l.recategorizar(t, nova, e); fechar(); };
  return (
    <dialog ref={ref} aria-label={`Detalhe de ${t.descricao}`} onCancel={(e) => { e.preventDefault(); fechar(); }} onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none bg-transparent p-0 sm:m-auto sm:max-w-lg">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={suave} className="max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-superficie p-5 pb-8 sm:rounded-[28px]">
        <div className="flex items-start justify-between gap-3">
          <motion.h2 layoutId={`d-${t.id}`} layout="position" transition={suave} className="text-2xl font-bold tracking-tight">{t.descricao}</motion.h2>
          <button type="button" onClick={fechar} aria-label="Fechar" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center"><Icone nome="fechar" /></button>
        </div>
        <motion.p layoutId={`v-${t.id}`} layout="position" transition={suave} className="numero mt-1 text-5xl"><Valor t={t} /></motion.p>
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
          <dt className="text-nevoa">Data</dt><dd>{dataRelativa(t.data, HOJE)}</dd>
          <dt className="text-nevoa">Conta</dt><dd>{CONTAS.find((c) => c.id === t.contaId)?.nome}</dd>
          {t.parcela && <><dt className="text-nevoa">Parcela</dt><dd>{t.parcela.n} de {t.parcela.total}</dd></>}
          {t.pendente && <><dt className="text-nevoa">Situação</dt><dd>Pendente. O valor ainda pode mudar.</dd></>}
          {t.tipo === "gasto" || t.tipo === "estorno" ? <><dt className="text-nevoa">Categoria</dt><dd>{atual?.nome ?? "Sem categoria"}{t.motivo && <span className="block text-sm text-nevoa">{t.motivo}</span>}</dd></> : <><dt className="text-nevoa">Tipo</dt><dd>{TIPO[t.tipo]}</dd></>}
        </dl>
        {(t.tipo === "gasto" || t.tipo === "estorno") && (
          <fieldset className="mt-6">
            <legend className="mb-2 font-bold">{atual ? "Mudar categoria" : "Escolher categoria"}</legend>
            <div className="grid grid-cols-2 gap-2">
              {l.categorias.map((c) => (
                <label key={c.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-linha px-2.5 text-[0.9rem] font-semibold has-checked:border-creme has-checked:bg-relevo has-focus-visible:outline-3 has-focus-visible:outline-tangerina">
                  <input type="radio" name="categoria" className="sr-only" checked={(nova ?? t.categoriaId) === c.id} onChange={() => setNova(c.id)} /><Icone nome={c.icone} cor={c.cor} className="size-5" /><span className="min-w-0 truncate">{c.nome}</span>
                </label>
              ))}
            </div>
            {nova && nova !== t.categoriaId && (
              <div className="mt-5 grid gap-3" aria-live="polite">
                <p className="font-bold">Aplicar em quais?</p>
                <button type="button" className="botao" onClick={() => aplicar("futuras")}>Todas e as futuras</button>
                {parecidas > 0 && <button type="button" className="botao-quieto" onClick={() => aplicar("parecidas")}>Esta e {parecidas === 1 ? "mais 1 parecida" : `mais ${parecidas} parecidas`}</button>}
                <button type="button" className="botao-quieto" onClick={() => aplicar("esta")}>Só esta</button>
              </div>
            )}
          </fieldset>
        )}
      </motion.div>
    </dialog>
  );
}
