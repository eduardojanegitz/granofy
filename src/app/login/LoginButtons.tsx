"use client";
import { useState } from "react";
import { authClient } from "@/ui/auth-client";

export function LoginButtons() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signInWithPasskey = async () => {
    setBusy(true); setError(null);
    const r = await authClient.signIn.passkey().catch(() => ({ error: { status: 0 } }));
    if (!r?.error) { window.location.assign("/"); return; }
    setError(r.error.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo." : "Não deu para usar a passkey. Tente de novo ou entre com o Google.");
    setBusy(false);
  };
  const signInWithGoogle = async () => {
    setBusy(true); setError(null);
    const r = await authClient.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/login" }).catch(() => ({ error: { status: 0 } }));
    if (r.error) { setError(r.error.status === 429 ? "Muitas tentativas. Espere um minuto e tente de novo." : "Não deu para falar com o Google. Verifique a conexão."); setBusy(false); }
  };
  return (
    <div className="mt-8 grid max-w-sm gap-4">
      <button type="button" className="btn text-lg" disabled={busy} onClick={signInWithPasskey}>Entrar com passkey</button>
      <button type="button" className="btn-quiet min-h-12" disabled={busy} onClick={signInWithGoogle}>Entrar com Google</button>
      <p role="status" className="font-semibold empty:hidden">{error}</p>
    </div>
  );
}
