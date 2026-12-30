import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getEnv } from "./env";
import { auth } from "./auth";

export const getCurrentSession = cache(async () => auth().api.getSession({ headers: await headers() }));
export const isAdmin = (email: string) => email.toLowerCase() === getEnv().ADMIN_EMAIL;

/** Toda página e ação protegida começa por aqui. O id vem da sessão, nunca do navegador. */
export async function requireUser() {
  const s = await getCurrentSession();
  if (!s) redirect("/login");
  return s.user;
}
/** Para quem não é administrador, a página não existe. */
export async function requireAdmin() {
  const u = await requireUser();
  if (!isAdmin(u.email)) notFound();
  return u;
}
