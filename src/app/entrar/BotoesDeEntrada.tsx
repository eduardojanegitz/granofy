"use client";
import { useState } from "react";
import { clienteAuth } from "@/ui/auth";

export function BotoesDeEntrada() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const comPasskey = async () => {
    setOcupado(true); setErro(null);
    const r = await clienteAuth.signIn.passkey().catch(() => ({ error: { status: 0 } }));
    if (!r?.error) { window.location.assign("/"); return; }
    setErro(r.error.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo." : "Não deu para usar a passkey. Tente de novo ou entre com o Google.");
    setOcupado(false);
  };
  const comGoogle = async () => {
    setOcupado(true); setErro(null);
    const r = await clienteAuth.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/entrar" }).catch(() => ({ error: { status: 0 } }));
    if (r.error) { setErro(r.error.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo." : "Não deu para falar com o Google. Verifique a conexão."); setOcupado(false); }
  };
  return (
    <div className="mt-8 grid max-w-sm gap-4">
      <button type="button" className="botao text-lg" disabled={ocupado} onClick={comPasskey}>Entrar com passkey</button>
      <button type="button" className="botao-quieto min-h-12" disabled={ocupado} onClick={comGoogle}>Entrar com Google</button>
      <p role="status" className="font-semibold empty:hidden">{erro}</p>
    </div>
  );
}
