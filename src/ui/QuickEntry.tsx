"use client";
import { useMemo, useState } from "react";
import { CATEGORIES, ACCOUNTS, TODAY } from "@/data/demo";
import { categorize } from "@/domain/categories";
import { relativeDate, shortMonth, monthOf, addMonths } from "@/domain/dates";
import { splitInstallments, formatBRL } from "@/domain/money";
import { parseEntry } from "@/domain/quick-entry";
import { useStore } from "@/state/store";

const EXAMPLES = ["45 mercado", "ontem 32,90 uber", "tênis 600 em 6x nubank", "recebi 200 pix"];

export function QuickEntry() {
  const { addEntry, setIsAdding, rules, corrections } = useStore();
  const [text, setText] = useState("");
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [chosenAccount, setChosenAccount] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const r = useMemo(() => parseEntry(text, TODAY, ACCOUNTS), [text]);
  const v = r.ok ? r.entry : null;
  const auto = v ? categorize(v.description, rules, corrections) : null;
  const categoryId = chosenCategory ?? auto?.categoryId ?? null;
  const accountId = chosenAccount ?? v?.accountId ?? (v?.type === "income" ? "checking" : "nubank");
  const installments = v && v.installments > 1 ? splitInstallments(v.amount, v.installments) : null;
  const updateText = (t: string) => { setText(t); setChosenCategory(null); setChosenAccount(null); setAttempted(false); };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (!v || !auto) { setAttempted(true); return; }
      addEntry({ ...v, categoryId, accountId, reason: chosenCategory ? "Você escolheu esta categoria" : auto.reason });
      setIsAdding(false);
    }}>
      <label htmlFor="entry" className="mb-2 block font-semibold">O que aconteceu?</label>
      <input id="entry" data-autofocus autoComplete="off" enterKeyHint="done" value={text} onChange={(e) => updateText(e.target.value)} placeholder="45 mercado"
        aria-describedby="reading" aria-invalid={attempted && !v} className="field min-h-16 px-4 text-xl font-semibold placeholder:text-[#8f9ac9]" />
      {!text && (
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Exemplos">
          {EXAMPLES.map((x) => <button key={x} type="button" className="btn-quiet text-sm" onClick={() => updateText(x)}>{x}</button>)}
        </div>
      )}
      <div id="reading" aria-live="polite" className="mt-5">
        {text && !v && <p className={attempted ? "font-semibold" : "text-mist"}>Falta o valor. Escreva um número, como 45 ou 32,90.</p>}
        {v && (
          <div className="plate on-cream rounded-3xl p-5">
            <p className="text-lg font-semibold">{v.type === "income" ? "Você recebeu" : "Você gastou"}</p>
            <p className="figure text-5xl">{formatBRL(v.amount)}</p>
            <p className="mt-2 text-lg"><strong>{v.description}</strong>, {relativeDate(v.date, TODAY).toLowerCase()}</p>
            {installments && (
              <p className="mt-1">{installments.length}x de {formatBRL(installments.at(-1)!)}{installments[0] !== installments.at(-1) ? ` (a primeira de ${formatBRL(installments[0]!)})` : ""}, de {shortMonth(monthOf(v.date))} a {shortMonth(monthOf(addMonths(v.date, installments.length - 1)))}. Cada parcela conta no limite do próprio mês.</p>
            )}
            {v.amountUncertain && <p className="mt-2 font-bold">Achei mais de um número. Confira se o valor é este.</p>}
          </div>
        )}
      </div>
      {v && (
        <div className="mt-6 grid gap-4 min-[420px]:grid-cols-2">
          {v.type === "expense" && (
            <label className="font-semibold">Categoria
              <select className="field mt-1 font-normal" value={categoryId ?? ""} onChange={(e) => setChosenCategory(e.target.value || null)}>
                <option value="">Sem categoria</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          )}
          <label className="font-semibold">{v.type === "expense" ? "Pago com" : "Entrou em"}
            <select className="field mt-1 font-normal" value={accountId} onChange={(e) => setChosenAccount(e.target.value)}>{ACCOUNTS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          {v.type === "expense" && !chosenCategory && auto && <p className="text-sm text-mist min-[420px]:col-span-2">{auto.reason}.</p>}
        </div>
      )}
      <button type="submit" className="btn sticky bottom-1 mt-6 w-full text-lg">{v?.type === "income" ? "Salvar recebimento" : "Salvar gasto"}</button>
    </form>
  );
}
