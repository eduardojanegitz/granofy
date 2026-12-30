import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { brand } from "@/config/brand";
import { getCurrentSession } from "@/server/session";
import { Capybara } from "@/ui/Capybara";
import { LoginButtons } from "./LoginButtons";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  no_invite: "Este e-mail não tem um convite aceito. Abra o link que você recebeu e entre com o mesmo e-mail convidado.",
  deleted: "Sua conta e seus dados foram apagados.",
};
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; error_description?: string; notice?: string }> }) {
  if (await getCurrentSession()) redirect("/");
  const q = await searchParams;
  const noInvite = /no_invite|unable_to_create_user/i.test(`${q.error} ${q.error_description}`);
  const message = q.notice === "deleted" ? ERRORS.deleted : noInvite ? ERRORS.no_invite : q.error ? "Não deu para entrar com o Google. Tente de novo." : null;
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-8 px-5 py-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <Capybara mood="welcome" className="w-64 lg:w-full" />
      <div>
        <h1 className="text-6xl font-extrabold tracking-tighter">{brand.name}</h1>
        <p className="mt-2 text-xl text-mist">{brand.slogan}</p>
        {message && <p role="alert" className="mt-6 rounded-2xl border-2 border-cream px-4 py-3 font-semibold">{message}</p>}
        <LoginButtons />
        <p className="mt-8 text-mist">Só entra quem recebeu um convite.</p>
        <Link href="/demo" className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4">Conhecer com dados de exemplo</Link>
      </div>
    </main>
  );
}
