import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ambiente } from "./ambiente";
import { auth } from "./auth";

export const sessaoAtual = cache(async () => auth().api.getSession({ headers: await headers() }));
export const ehAdmin = (email: string) => email.toLowerCase() === ambiente().ADMIN_EMAIL;

/** Toda página e ação protegida começa por aqui. O id vem da sessão, nunca do navegador. */
export async function exigirUsuario() {
  const s = await sessaoAtual();
  if (!s) redirect("/entrar");
  return s.user;
}
/** Para quem não é administrador, a página não existe. */
export async function exigirAdmin() {
  const u = await exigirUsuario();
  if (!ehAdmin(u.email)) notFound();
  return u;
}
