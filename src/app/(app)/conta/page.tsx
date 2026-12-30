import type { Metadata } from "next";
import { bancoDeLogin } from "@/servidor/banco";
import { lerPreferencia } from "@/servidor/dados";
import { exigirUsuario } from "@/servidor/sessao";
import { Apagar, Ocultar, Passkeys, Sair } from "./Partes";

export const metadata: Metadata = { title: "Conta" };

export default async function Conta() {
  const u = await exigirUsuario();
  const [passkeys, pref] = await Promise.all([
    bancoDeLogin().passkey.findMany({ where: { userId: u.id }, select: { id: true, name: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
    lerPreferencia(u.id),
  ]);
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" });
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Conta</h1>
      <p className="mt-2 text-nevoa">{u.name}, <span className="break-all">{u.email}</span></p>
      <Passkeys lista={passkeys.map((p) => ({ id: p.id, nome: p.name ?? "Passkey", criada: p.createdAt ? data.format(p.createdAt) : null }))} />
      <Ocultar inicial={pref.valoresOcultos} />
      <section className="mt-10">
        <h2 className="text-2xl font-bold tracking-tight">Instalar no celular</h2>
        <p className="mt-2"><strong>iPhone:</strong> abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>
        <p className="mt-1"><strong>Android:</strong> abra no Chrome, toque no menu e em Instalar app.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl font-bold tracking-tight">Seus dados</h2>
        <p className="mt-2 text-nevoa">Baixe uma cópia de tudo o que guardamos sobre você.</p>
        <a href="/api/exportar" download className="botao-quieto mt-3">Baixar meus dados</a>
      </section>
      <Sair />
      <Apagar />
    </div>
  );
}
