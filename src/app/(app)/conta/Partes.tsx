"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clienteAuth } from "@/ui/auth";
import { Icone } from "@/ui/Icone";
import { apagarConta, definirOcultos } from "./acoes";

function nomeDoAparelho() {
  const a = navigator.userAgent;
  return /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Mac/.test(a) ? "Mac" : /Windows/.test(a) ? "Windows" : "Este aparelho";
}
export function Passkeys({ lista }: { lista: { id: string; nome: string; criada: string | null }[] }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [removendo, setRemovendo] = useState<string | null>(null);
  const criar = async () => {
    setOcupado(true); setMsg(null);
    const r = await clienteAuth.passkey.addPasskey({ name: nomeDoAparelho() }).catch(() => ({ error: { status: 0 } }));
    setOcupado(false);
    if (r?.error) setMsg(r.error.status === 403 ? "Por segurança, saia e entre de novo antes de criar uma passkey." : "A passkey não foi criada. Tente de novo.");
    else { setMsg("Passkey criada."); router.refresh(); }
  };
  const remover = async (id: string) => {
    setOcupado(true); setMsg(null);
    const r = await clienteAuth.passkey.deletePasskey({ id }).catch(() => ({ error: true }));
    setOcupado(false); setRemovendo(null);
    setMsg(r.error ? "A passkey não foi removida. Tente de novo." : "Passkey removida.");
    router.refresh();
  };
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold tracking-tight">Passkeys</h2>
      <p className="mt-2 text-nevoa">Entre com a digital, o rosto ou o PIN do aparelho. Se perder a passkey, use o Google.</p>
      <ul className="mt-2">
        {lista.map((p) => (
          <li key={p.id} className="flex min-h-16 items-center justify-between gap-3 border-b border-linha py-2">
            <span><strong>{p.nome}</strong>{p.criada && <span className="block text-sm text-nevoa">Criada em {p.criada}</span>}</span>
            {removendo === p.id
              ? <span className="flex gap-2"><button type="button" className="botao-quieto" onClick={() => setRemovendo(null)}>Manter</button><button type="button" className="botao-quieto" disabled={ocupado} onClick={() => remover(p.id)}>Remover mesmo</button></span>
              : <button type="button" className="botao-quieto" aria-label={`Remover passkey ${p.nome}`} onClick={() => setRemovendo(p.id)}>Remover</button>}
          </li>
        ))}
      </ul>
      <button type="button" className={`${lista.length ? "botao-quieto" : "botao"} mt-4`} disabled={ocupado} onClick={criar}>{lista.length ? "Criar outra passkey" : "Criar passkey"}</button>
      <p role="status" className="mt-3 font-semibold empty:hidden">{msg}</p>
    </section>
  );
}
export function Ocultar({ inicial }: { inicial: boolean }) {
  const [ligado, setLigado] = useState(inicial);
  const [erro, setErro] = useState(false);
  const [, iniciar] = useTransition();
  const mudar = () => {
    const novo = !ligado;
    setLigado(novo); setErro(false);
    iniciar(async () => { try { await definirOcultos(novo); } catch { setLigado(!novo); setErro(true); } });
  };
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold tracking-tight">Privacidade na tela</h2>
      <button type="button" role="switch" aria-checked={ligado} onClick={mudar} className="mt-2 flex min-h-16 w-full items-center justify-between gap-4 border-b border-linha text-left">
        <span><strong>Abrir com valores ocultos</strong><span className="block text-sm text-nevoa">Você mostra os valores tocando no olho</span></span>
        <span className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${ligado ? "justify-end bg-creme text-noite" : "bg-relevo"}`} aria-hidden><span className={`grid size-6 place-items-center rounded-full ${ligado ? "bg-noite text-creme" : "bg-nevoa"}`}>{ligado && <Icone nome="certo" className="size-4" />}</span></span>
      </button>
      {erro && <p role="alert" className="mt-2 font-semibold">Não deu para salvar. Tente de novo.</p>}
    </section>
  );
}
export function Sair() {
  const [erro, setErro] = useState(false);
  return (
    <section className="mt-10">
      <button type="button" className="botao-quieto" onClick={async () => { const r = await clienteAuth.signOut().catch(() => ({ error: true })); if (r.error) setErro(true); else window.location.assign("/entrar"); }}>Sair deste aparelho</button>
      {erro && <p role="alert" className="mt-2 font-semibold">Não deu para sair. Verifique a conexão.</p>}
    </section>
  );
}
export function Apagar() {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <details className="mt-10 border-t border-linha">
      <summary className="flex min-h-14 list-none items-center gap-2 font-bold"><Icone nome="seta" className="size-5" />Apagar minha conta</summary>
      <form className="max-w-md pb-4" onSubmit={(e) => { e.preventDefault(); setErro(null); iniciar(async () => { const r = await apagarConta(texto); if (r?.erro) setErro(r.erro); }); }}>
        <p>Isso apaga seu acesso, suas passkeys e todos os seus dados. Não dá para desfazer. Para voltar, você vai precisar de outro convite.</p>
        <label className="mt-4 block font-semibold">Escreva apagar para confirmar<input value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" autoCapitalize="none" className="campo mt-1" /></label>
        <button type="submit" disabled={ocupado} className="botao mt-4">Apagar conta e dados</button>
        <p role="alert" className="mt-3 font-semibold empty:hidden">{erro}</p>
      </form>
    </details>
  );
}
