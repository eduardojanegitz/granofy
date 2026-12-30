import type { Metadata } from "next";
import Link from "next/link";
import { PRIVACY_NOTICE } from "@/config/privacy-notice";
import { brand } from "@/config/brand";
import { findInvite } from "@/server/invites";
import { Capybara } from "@/ui/Capybara";
import { AcceptInvite } from "./AcceptInvite";

export const metadata: Metadata = { title: "Convite", referrer: "no-referrer" };

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = await findInvite(token);
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-5 px-5 py-10">
      <Capybara mood={c ? "welcome" : "no-data"} className="w-56" />
      {c ? (
        <>
          <h1 className="text-5xl font-extrabold tracking-tighter">Você foi convidado para o {brand.name}</h1>
          <p className="text-lg text-mist">O convite vale para <strong className="wrap-anywhere text-cream">{c.email}</strong>. Entre com essa conta do Google.</p>
          <section className="plate on-cream rounded-[28px] p-5 sm:p-7" aria-labelledby="before">
            <h2 id="before" className="text-2xl font-bold tracking-tight">Antes de entrar, saiba quem pode ver seus dados</h2>
            <p className="mt-2 text-lg">{PRIVACY_NOTICE}</p>
          </section>
          <AcceptInvite token={token} />
        </>
      ) : (
        <>
          <h1 className="text-5xl font-extrabold tracking-tighter">Este convite não vale mais</h1>
          <p className="text-lg text-mist">Ele pode ter vencido, já ter sido usado ou ter sido trocado por outro. Peça um novo link a quem convidou você.</p>
          <Link href="/login" className="btn-quiet justify-self-start">Já tenho acesso</Link>
        </>
      )}
    </main>
  );
}
