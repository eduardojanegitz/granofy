"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/servidor/auth";
import { apagarPessoa, salvarPreferencia } from "@/servidor/dados";
import { exigirUsuario } from "@/servidor/sessao";

export async function definirOcultos(valor: boolean) {
  const u = await exigirUsuario();
  if (typeof valor !== "boolean") throw new Error("Valor inválido");
  await salvarPreferencia(u.id, valor);
}
export async function apagarConta(confirmacao: string): Promise<{ erro: string } | void> {
  const u = await exigirUsuario();
  if (String(confirmacao).trim().toLowerCase() !== "apagar") return { erro: "Escreva apagar para confirmar." };
  await auth().api.signOut({ headers: await headers() }).catch(() => undefined);
  await apagarPessoa(u.id);
  redirect("/entrar?aviso=apagada");
}
