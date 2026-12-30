import type { Metadata } from "next";
import Link from "next/link";
import { AVISO_PRIVACIDADE } from "@/config/aviso";
import { marca } from "@/config/marca";
import { buscarConvite } from "@/servidor/convites";
import { Capivara } from "@/ui/Capivara";
import { Aceitar } from "./Aceitar";

export const metadata: Metadata = { title: "Convite", referrer: "no-referrer" };

export default async function Convite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = await buscarConvite(token);
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-5 px-5 py-10">
      <Capivara humor={c ? "boas-vindas" : "sem-dados"} className="w-56" />
      {c ? (
        <>
          <h1 className="text-5xl font-extrabold tracking-tighter">Você foi convidado para o {marca.nome}</h1>
          <p className="text-lg text-nevoa">O convite vale para <strong className="wrap-anywhere text-creme">{c.email}</strong>. Entre com essa conta do Google.</p>
          <section className="placa em-creme rounded-[28px] p-5 sm:p-7" aria-labelledby="antes">
            <h2 id="antes" className="text-2xl font-bold tracking-tight">Antes de entrar, saiba quem pode ver seus dados</h2>
            <p className="mt-2 text-lg">{AVISO_PRIVACIDADE}</p>
          </section>
          <Aceitar token={token} />
        </>
      ) : (
        <>
          <h1 className="text-5xl font-extrabold tracking-tighter">Este convite não vale mais</h1>
          <p className="text-lg text-nevoa">Ele pode ter vencido, já ter sido usado ou ter sido trocado por outro. Peça um novo link a quem convidou você.</p>
          <Link href="/entrar" className="botao-quieto justify-self-start">Já tenho acesso</Link>
        </>
      )}
    </main>
  );
}
