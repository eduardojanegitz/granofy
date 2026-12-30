"use client";
import { useMemo, useState } from "react";
import { CATEGORIAS, CONTAS, HOJE } from "@/dados/demo";
import { categorizar } from "@/domain/categorias";
import { dataRelativa, mesCurto, mesDe, somarMeses } from "@/domain/datas";
import { dividirEmParcelas, formatarBRL } from "@/domain/dinheiro";
import { interpretar } from "@/domain/lancamento";
import { useLoja } from "@/estado/loja";

const EXEMPLOS = ["45 mercado", "ontem 32,90 uber", "tênis 600 em 6x nubank", "recebi 200 pix"];

export function Lancamento() {
  const { lancar, setLancando, regras, corrigidos } = useLoja();
  const [texto, setTexto] = useState("");
  const [categoriaEscolhida, setCategoria] = useState<string | null>(null);
  const [contaEscolhida, setConta] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);
  const r = useMemo(() => interpretar(texto, HOJE, CONTAS), [texto]);
  const v = r.ok ? r.valor : null;
  const auto = v ? categorizar(v.descricao, regras, corrigidos) : null;
  const categoriaId = categoriaEscolhida ?? auto?.categoriaId ?? null;
  const contaId = contaEscolhida ?? v?.contaId ?? (v?.tipo === "receita" ? "corrente" : "nubank");
  const parcelas = v && v.parcelas > 1 ? dividirEmParcelas(v.valor, v.parcelas) : null;
  const escrever = (t: string) => { setTexto(t); setCategoria(null); setConta(null); setTentou(false); };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (!v || !auto) { setTentou(true); return; }
      lancar({ ...v, categoriaId, contaId, motivo: categoriaEscolhida ? "Você escolheu esta categoria" : auto.motivo });
      setLancando(false);
    }}>
      <label htmlFor="lancamento" className="mb-2 block font-semibold">O que aconteceu?</label>
      <input id="lancamento" data-foco autoComplete="off" enterKeyHint="done" value={texto} onChange={(e) => escrever(e.target.value)} placeholder="45 mercado"
        aria-describedby="leitura" aria-invalid={tentou && !v} className="campo min-h-16 px-4 text-xl font-semibold placeholder:text-[#8f9ac9]" />
      {!texto && (
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Exemplos">
          {EXEMPLOS.map((x) => <button key={x} type="button" className="botao-quieto text-sm" onClick={() => escrever(x)}>{x}</button>)}
        </div>
      )}
      <div id="leitura" aria-live="polite" className="mt-5">
        {texto && !v && <p className={tentou ? "font-semibold" : "text-nevoa"}>Falta o valor. Escreva um número, como 45 ou 32,90.</p>}
        {v && (
          <div className="placa em-creme rounded-3xl p-5">
            <p className="text-lg font-semibold">{v.tipo === "receita" ? "Você recebeu" : "Você gastou"}</p>
            <p className="numero text-5xl">{formatarBRL(v.valor)}</p>
            <p className="mt-2 text-lg"><strong>{v.descricao}</strong>, {dataRelativa(v.data, HOJE).toLowerCase()}</p>
            {parcelas && (
              <p className="mt-1">{parcelas.length}x de {formatarBRL(parcelas.at(-1)!)}{parcelas[0] !== parcelas.at(-1) ? ` (a primeira de ${formatarBRL(parcelas[0]!)})` : ""}, de {mesCurto(mesDe(v.data))} a {mesCurto(mesDe(somarMeses(v.data, parcelas.length - 1)))}. Cada parcela conta no limite do próprio mês.</p>
            )}
            {v.valorIncerto && <p className="mt-2 font-bold">Achei mais de um número. Confira se o valor é este.</p>}
          </div>
        )}
      </div>
      {v && (
        <div className="mt-6 grid gap-4 min-[420px]:grid-cols-2">
          {v.tipo === "gasto" && (
            <label className="font-semibold">Categoria
              <select className="campo mt-1 font-normal" value={categoriaId ?? ""} onChange={(e) => setCategoria(e.target.value || null)}>
                <option value="">Sem categoria</option>
                {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
          )}
          <label className="font-semibold">{v.tipo === "gasto" ? "Pago com" : "Entrou em"}
            <select className="campo mt-1 font-normal" value={contaId} onChange={(e) => setConta(e.target.value)}>{CONTAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          </label>
          {v.tipo === "gasto" && !categoriaEscolhida && auto && <p className="text-sm text-nevoa min-[420px]:col-span-2">{auto.motivo}.</p>}
        </div>
      )}
      <button type="submit" className="botao sticky bottom-1 mt-6 w-full text-lg">{v?.tipo === "receita" ? "Salvar recebimento" : "Salvar gasto"}</button>
    </form>
  );
}
