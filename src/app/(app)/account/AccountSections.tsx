"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { authClient } from "@/ui/auth-client";
import { Icon } from "@/ui/Icon";
import { deleteAccount, setHideAmounts } from "./actions";

function deviceName() {
  const a = navigator.userAgent;
  return /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Mac/.test(a) ? "Mac" : /Windows/.test(a) ? "Windows" : "Este aparelho";
}
export function Passkeys({ list }: { list: { id: string; name: string; createdLabel: string | null }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const create = async () => {
    setBusy(true); setMsg(null);
    const r = await authClient.passkey.addPasskey({ name: deviceName() }).catch(() => ({ error: { status: 0 } }));
    setBusy(false);
    if (r?.error) setMsg(r.error.status === 403 ? "Por segurança, saia e entre de novo antes de criar uma passkey." : "A passkey não foi criada. Tente de novo.");
    else { setMsg("Passkey criada."); router.refresh(); }
  };
  const remove = async (id: string) => {
    setBusy(true); setMsg(null);
    const r = await authClient.passkey.deletePasskey({ id }).catch(() => ({ error: true }));
    setBusy(false); setRemoving(null);
    setMsg(r.error ? "A passkey não foi removida. Tente de novo." : "Passkey removida.");
    router.refresh();
  };
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold tracking-tight">Passkeys</h2>
      <p className="mt-2 text-mist">Entre com a digital, o rosto ou o PIN do aparelho. Se perder a passkey, use o Google.</p>
      <ul className="mt-2">
        {list.map((p) => (
          <li key={p.id} className="flex min-h-16 items-center justify-between gap-3 border-b border-line py-2">
            <span><strong>{p.name}</strong>{p.createdLabel && <span className="block text-sm text-mist">Criada em {p.createdLabel}</span>}</span>
            {removing === p.id
              ? <span className="flex gap-2"><button type="button" className="btn-quiet" onClick={() => setRemoving(null)}>Manter</button><button type="button" className="btn-quiet" disabled={busy} onClick={() => remove(p.id)}>Remover mesmo</button></span>
              : <button type="button" className="btn-quiet" aria-label={`Remover passkey ${p.name}`} onClick={() => setRemoving(p.id)}>Remover</button>}
          </li>
        ))}
      </ul>
      <button type="button" className={`${list.length ? "btn-quiet" : "btn"} mt-4`} disabled={busy} onClick={create}>{list.length ? "Criar outra passkey" : "Criar passkey"}</button>
      <p role="status" className="mt-3 font-semibold empty:hidden">{msg}</p>
    </section>
  );
}
export function HideAmounts({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();
  const change = () => {
    const next = !enabled;
    setEnabled(next); setError(false);
    startTransition(async () => { try { await setHideAmounts(next); } catch { setEnabled(!next); setError(true); } });
  };
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold tracking-tight">Privacidade na tela</h2>
      <button type="button" role="switch" aria-checked={enabled} onClick={change} className="mt-2 flex min-h-16 w-full items-center justify-between gap-4 border-b border-line text-left">
        <span><strong>Abrir com valores ocultos</strong><span className="block text-sm text-mist">Você mostra os valores tocando no olho</span></span>
        <span className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${enabled ? "justify-end bg-cream text-night" : "bg-raised"}`} aria-hidden><span className={`grid size-6 place-items-center rounded-full ${enabled ? "bg-night text-cream" : "bg-mist"}`}>{enabled && <Icon name="check" className="size-4" />}</span></span>
      </button>
      {error && <p role="alert" className="mt-2 font-semibold">Não deu para salvar. Tente de novo.</p>}
    </section>
  );
}
export function SignOut() {
  const [error, setError] = useState(false);
  return (
    <section className="mt-10">
      <button type="button" className="btn-quiet" onClick={async () => { const r = await authClient.signOut().catch(() => ({ error: true })); if (r.error) setError(true); else window.location.assign("/login"); }}>Sair deste aparelho</button>
      {error && <p role="alert" className="mt-2 font-semibold">Não deu para sair. Verifique a conexão.</p>}
    </section>
  );
}
export function DeleteAccount() {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  return (
    <details className="mt-10 border-t border-line">
      <summary className="flex min-h-14 list-none items-center gap-2 font-bold"><Icon name="chevron" className="size-5" />Apagar minha conta</summary>
      <form className="max-w-md pb-4" onSubmit={(e) => { e.preventDefault(); setError(null); startTransition(async () => { const r = await deleteAccount(text); if (r?.error) setError(r.error); }); }}>
        <p>Isso apaga seu acesso, suas passkeys e todos os seus dados. Não dá para desfazer. Para voltar, você vai precisar de outro convite.</p>
        <label className="mt-4 block font-semibold">Escreva apagar para confirmar<input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" className="field mt-1" /></label>
        <button type="submit" disabled={busy} className="btn mt-4">Apagar conta e dados</button>
        <p role="alert" className="mt-3 font-semibold empty:hidden">{error}</p>
      </form>
    </details>
  );
}
