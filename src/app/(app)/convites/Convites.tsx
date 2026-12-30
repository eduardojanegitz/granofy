"use client";
import { useState, useTransition } from "react";
import { cancelar, convidar } from "./acoes";

interface Item { id: string; email: string; usado: boolean; situacao: string }
export function Convites({ lista }: { lista: Item[] }) {
  const [email, setEmail] = useState("");
  const [link, setLink] = useState<{ link: string; email: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const falhou = () => setMsg("Sem resposta do servidor. Tente de novo.");
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Convites</h1>
      <form className="mt-6" onSubmit={(e) => {
        e.preventDefault(); setMsg(null); setLink(null);
        iniciar(async () => { try { const r = await convidar(email); if ("erro" in r) setMsg(r.erro); else { setLink(r); setEmail(""); } } catch { falhou(); } });
      }}>
        <label htmlFor="email" className="font-semibold">E-mail do Google da pessoa</label>
        <div className="mt-1 flex flex-col gap-4 sm:flex-row"><input id="email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="amigo@gmail.com" className="campo placeholder:text-[#8f9ac9]" /><button type="submit" disabled={ocupado} className="botao shrink-0">Criar convite</button></div>
      </form>
      {link && (
        <div className="placa em-creme mt-6 rounded-[28px] p-5">
          <p className="font-semibold">Link para {link.email}. Vale por 7 dias e funciona uma vez.</p>
          <input readOnly value={link.link} aria-label="Link do convite" onFocus={(e) => e.target.select()} className="mt-3 h-12 w-full rounded-xl border-2 border-noite bg-transparent px-3" />
          <button type="button" className="mt-4 min-h-12 rounded-2xl bg-noite px-5 font-bold text-creme" onClick={() => navigator.clipboard.writeText(link.link).then(() => setMsg("Link copiado."), () => setMsg("Selecione o link e copie."))}>Copiar link</button>
          <p className="mt-3 text-sm">Copie agora: ele não aparece de novo. Se perder, crie outro convite para o mesmo e-mail.</p>
        </div>
      )}
      <p role="status" className="mt-4 font-semibold empty:hidden">{msg}</p>
      {lista.length === 0 ? <p className="mt-8 text-nevoa">Ninguém convidado ainda.</p> : (
        <ul className="mt-6">
          {lista.map((c) => (
            <li key={c.id} className="flex min-h-16 items-center justify-between gap-3 border-b border-linha py-2">
              <span className="min-w-0"><strong className="block truncate">{c.email}</strong><span className="text-sm text-nevoa">{c.situacao}</span></span>
              {!c.usado && <button type="button" className="botao-quieto" disabled={ocupado} aria-label={`Cancelar convite de ${c.email}`} onClick={() => iniciar(async () => { try { await cancelar(c.id); setMsg("Convite cancelado."); setLink(null); } catch { falhou(); } })}>Cancelar</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
