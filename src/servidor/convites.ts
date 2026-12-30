import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { VERSAO_AVISO } from "@/config/aviso";
import { ambiente } from "./ambiente";
import { bancoDeLogin } from "./banco";

const VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;
export const esquemaEmail = z.string().trim().toLowerCase().pipe(z.email());
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Cria ou renova o convite. O link anterior deixa de valer. O token só existe neste retorno. */
export async function criarConvite(entrada: string): Promise<{ token: string; email: string } | { erro: string }> {
  const r = esquemaEmail.safeParse(entrada);
  if (!r.success) return { erro: "Escreva um e-mail válido." };
  const email = r.data;
  const db = bancoDeLogin();
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) return { erro: "Essa pessoa já tem acesso." };
  const token = randomBytes(32).toString("base64url");
  const dados = { tokenHash: hash(token), expiraEm: new Date(Date.now() + VALIDADE_MS), aceitoEm: null, versaoAviso: null, usadoEm: null };
  await db.convite.upsert({ where: { email }, create: { email, ...dados }, update: dados });
  return { token, email };
}
export async function buscarConvite(token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const c = await bancoDeLogin().convite.findUnique({ where: { tokenHash: hash(token) } });
  return c && !c.usadoEm && c.expiraEm > new Date() ? { email: c.email, expiraEm: c.expiraEm } : null;
}
/** Registra que a pessoa abriu o link e aceitou o aviso de privacidade. */
export async function aceitarConvite(token: string): Promise<boolean> {
  if (!(await buscarConvite(token))) return false;
  const r = await bancoDeLogin().convite.updateMany({
    where: { tokenHash: hash(token), usadoEm: null, expiraEm: { gt: new Date() } },
    data: { aceitoEm: new Date(), versaoAviso: VERSAO_AVISO },
  });
  return r.count === 1;
}
/** Só entra e-mail confirmado pelo Google que seja do administrador ou tenha convite aceito e válido. */
export async function podeCriarConta(email: string, confirmado: boolean): Promise<boolean> {
  if (!confirmado) return false;
  const e = email.toLowerCase();
  if (e === ambiente().ADMIN_EMAIL) return true;
  const c = await bancoDeLogin().convite.findUnique({ where: { email: e } });
  return !!c && !!c.aceitoEm && !c.usadoEm && c.expiraEm > new Date();
}
export async function marcarConviteUsado(email: string) {
  await bancoDeLogin().convite.updateMany({ where: { email: email.toLowerCase(), usadoEm: null }, data: { usadoEm: new Date() } });
}
export const listarConvites = () =>
  bancoDeLogin().convite.findMany({ orderBy: { criadoEm: "desc" }, select: { id: true, email: true, expiraEm: true, aceitoEm: true, usadoEm: true } });
export async function cancelarConvite(id: string) {
  await bancoDeLogin().convite.deleteMany({ where: { id, usadoEm: null } });
}
