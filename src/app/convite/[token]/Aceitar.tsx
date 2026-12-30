"use client";
import { useState } from "react";
import { clienteAuth } from "@/ui/auth";
import { aceitar } from "./acoes";

export function Aceitar({ token }: { token: string }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const seguir = async () => {
    setOcupado(true); setErro(null);
    try {
      if (!(await aceitar(token))) setErro("Este convite não vale mais. Peça um novo link.");
      else {
        const r = await clienteAuth.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/entrar" });
        if (!r.error) return;
        setErro("Não deu para falar com o Google. Tente de novo.");
      }
    } catch { setErro("Sem resposta do servidor. Verifique a conexão e tente de novo."); }
    setOcupado(false);
  };
  return (
    <div className="mt-3">
      <button type="button" className="botao text-lg" disabled={ocupado} onClick={seguir}>Entendi, entrar com Google</button>
      <p role="alert" className="mt-4 font-semibold empty:hidden">{erro}</p>
    </div>
  );
}
