"use client";
import { useState, useTransition } from "react";
import { cancel, invite } from "./actions";

interface Item { id: string; email: string; used: boolean; status: string }
export function Invites({ list }: { list: Item[] }) {
  const [email, setEmail] = useState("");
  const [link, setLink] = useState<{ link: string; email: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const showFailure = () => setMsg("Sem resposta do servidor. Tente de novo.");
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Convites</h1>
      <form className="mt-6" onSubmit={(e) => {
        e.preventDefault(); setMsg(null); setLink(null);
        startTransition(async () => { try { const r = await invite(email); if ("error" in r) setMsg(r.error); else { setLink(r); setEmail(""); } } catch { showFailure(); } });
      }}>
        <label htmlFor="email" className="font-semibold">E-mail do Google da pessoa</label>
        <div className="mt-1 flex flex-col gap-4 sm:flex-row"><input id="email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="amigo@gmail.com" className="field placeholder:text-[#8f9ac9]" /><button type="submit" disabled={busy} className="btn shrink-0">Criar convite</button></div>
      </form>
      {link && (
        <div className="plate on-cream mt-6 rounded-[28px] p-5">
          <p className="font-semibold">Link para {link.email}. Vale por 7 dias e funciona uma vez.</p>
          <input readOnly value={link.link} aria-label="Link do convite" onFocus={(e) => e.target.select()} className="mt-3 h-12 w-full rounded-xl border-2 border-night bg-transparent px-3" />
          <button type="button" className="mt-4 min-h-12 rounded-2xl bg-night px-5 font-bold text-cream" onClick={() => navigator.clipboard.writeText(link.link).then(() => setMsg("Link copiado."), () => setMsg("Selecione o link e copie."))}>Copiar link</button>
          <p className="mt-3 text-sm">Copie agora: ele não aparece de novo. Se perder, crie outro convite para o mesmo e-mail.</p>
        </div>
      )}
      <p role="status" className="mt-4 font-semibold empty:hidden">{msg}</p>
      {list.length === 0 ? <p className="mt-8 text-mist">Ninguém convidado ainda.</p> : (
        <ul className="mt-6">
          {list.map((c) => (
            <li key={c.id} className="flex min-h-16 items-center justify-between gap-3 border-b border-line py-2">
              <span className="min-w-0"><strong className="block truncate">{c.email}</strong><span className="text-sm text-mist">{c.status}</span></span>
              {!c.used && <button type="button" className="btn-quiet" disabled={busy} aria-label={`Cancelar convite de ${c.email}`} onClick={() => startTransition(async () => { try { await cancel(c.id); setMsg("Convite cancelado."); setLink(null); } catch { showFailure(); } })}>Cancelar</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
