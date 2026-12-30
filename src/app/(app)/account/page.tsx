import type { Metadata } from "next";
import { getAuthDb } from "@/server/db";
import { getPreferences } from "@/server/user-data";
import { requireUser } from "@/server/session";
import { DeleteAccount, HideAmounts, Passkeys, SignOut } from "./AccountSections";

export const metadata: Metadata = { title: "Conta" };

export default async function Account() {
  const u = await requireUser();
  const [passkeys, preferences] = await Promise.all([
    getAuthDb().passkey.findMany({ where: { userId: u.id }, select: { id: true, name: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
    getPreferences(u.id),
  ]);
  const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" });
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Conta</h1>
      <p className="mt-2 text-mist">{u.name}, <span className="break-all">{u.email}</span></p>
      <Passkeys list={passkeys.map((p) => ({ id: p.id, name: p.name ?? "Passkey", createdLabel: p.createdAt ? dateFormat.format(p.createdAt) : null }))} />
      <HideAmounts initial={preferences.hideAmounts} />
      <section className="mt-10">
        <h2 className="text-2xl font-bold tracking-tight">Instalar no celular</h2>
        <p className="mt-2"><strong>iPhone:</strong> abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>
        <p className="mt-1"><strong>Android:</strong> abra no Chrome, toque no menu e em Instalar app.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl font-bold tracking-tight">Seus dados</h2>
        <p className="mt-2 text-mist">Baixe uma cópia de tudo o que guardamos sobre você.</p>
        <a href="/api/export" download className="btn-quiet mt-3">Baixar meus dados</a>
      </section>
      <SignOut />
      <DeleteAccount />
    </div>
  );
}
