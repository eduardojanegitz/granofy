import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { marca } from "@/config/marca";
import { sessaoAtual } from "@/servidor/sessao";
import { Capivara } from "@/ui/Capivara";
import { BotoesDeEntrada } from "./BotoesDeEntrada";

export const metadata: Metadata = { title: "Entrar" };

const ERROS: Record<string, string> = {
  sem_convite: "Este e-mail não tem um convite aceito. Abra o link que você recebeu e entre com o mesmo e-mail convidado.",
  apagada: "Sua conta e seus dados foram apagados.",
};
export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string; error_description?: string; aviso?: string }> }) {
  if (await sessaoAtual()) redirect("/");
  const q = await searchParams;
  const semConvite = /sem_convite|unable_to_create_user/i.test(`${q.error} ${q.error_description}`);
  const mensagem = q.aviso === "apagada" ? ERROS.apagada : semConvite ? ERROS.sem_convite : q.error ? "Não deu para entrar com o Google. Tente de novo." : null;
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-8 px-5 py-10 lg:grid-cols-2 lg:items-center lg:gap-16">
      <Capivara humor="boas-vindas" className="w-64 lg:w-full" />
      <div>
        <h1 className="text-6xl font-extrabold tracking-tighter">{marca.nome}</h1>
        <p className="mt-2 text-xl text-nevoa">{marca.slogan}</p>
        {mensagem && <p role="alert" className="mt-6 rounded-2xl border-2 border-creme px-4 py-3 font-semibold">{mensagem}</p>}
        <BotoesDeEntrada />
        <p className="mt-8 text-nevoa">Só entra quem recebeu um convite.</p>
        <Link href="/demo" className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4">Conhecer com dados de exemplo</Link>
      </div>
    </main>
  );
}
