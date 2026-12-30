"use client";
import { useState } from "react";
import { authClient } from "@/ui/auth-client";
import { accept } from "./actions";

export function AcceptInvite({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const proceed = async () => {
    setBusy(true); setError(null);
    try {
      if (!(await accept(token))) setError("Este convite não vale mais. Peça um novo link.");
      else {
        const r = await authClient.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/login" });
        if (!r.error) return;
        setError("Não deu para falar com o Google. Tente de novo.");
      }
    } catch { setError("Sem resposta do servidor. Verifique a conexão e tente de novo."); }
    setBusy(false);
  };
  return (
    <div className="mt-3">
      <button type="button" className="btn text-lg" disabled={busy} onClick={proceed}>Entendi, entrar com Google</button>
      <p role="alert" className="mt-4 font-semibold empty:hidden">{error}</p>
    </div>
  );
}
