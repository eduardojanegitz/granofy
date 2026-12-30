import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { NOTICE_VERSION } from "@/config/privacy-notice";
import { getEnv } from "./env";
import { getAuthDb } from "./db";

const VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Cria ou renova o convite. O link anterior deixa de valer. O token só existe neste retorno. */
export async function createInvite(input: string): Promise<{ token: string; email: string } | { error: string }> {
  const r = emailSchema.safeParse(input);
  if (!r.success) return { error: "Escreva um e-mail válido." };
  const email = r.data;
  const db = getAuthDb();
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) return { error: "Essa pessoa já tem acesso." };
  const token = randomBytes(32).toString("base64url");
  const payload = { tokenHash: hash(token), expiresAt: new Date(Date.now() + VALIDITY_MS), acceptedAt: null, noticeVersion: null, usedAt: null };
  await db.invite.upsert({ where: { email }, create: { email, ...payload }, update: payload });
  return { token, email };
}
export async function findInvite(token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const c = await getAuthDb().invite.findUnique({ where: { tokenHash: hash(token) } });
  return c && !c.usedAt && c.expiresAt > new Date() ? { email: c.email, expiresAt: c.expiresAt } : null;
}
/** Registra que a pessoa abriu o link e aceitou o aviso de privacidade. */
export async function acceptInvite(token: string): Promise<boolean> {
  if (!(await findInvite(token))) return false;
  const r = await getAuthDb().invite.updateMany({
    where: { tokenHash: hash(token), usedAt: null, expiresAt: { gt: new Date() } },
    data: { acceptedAt: new Date(), noticeVersion: NOTICE_VERSION },
  });
  return r.count === 1;
}
/** Só entra e-mail confirmado pelo Google que seja do administrador ou tenha convite aceito e válido. */
export async function canCreateAccount(email: string, verified: boolean): Promise<boolean> {
  if (!verified) return false;
  const e = email.toLowerCase();
  if (e === getEnv().ADMIN_EMAIL) return true;
  const c = await getAuthDb().invite.findUnique({ where: { email: e } });
  return !!c && !!c.acceptedAt && !c.usedAt && c.expiresAt > new Date();
}
export async function markInviteUsed(email: string) {
  await getAuthDb().invite.updateMany({ where: { email: email.toLowerCase(), usedAt: null }, data: { usedAt: new Date() } });
}
export const listInvites = () =>
  getAuthDb().invite.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, email: true, expiresAt: true, acceptedAt: true, usedAt: true } });
export async function cancelInvite(id: string) {
  await getAuthDb().invite.deleteMany({ where: { id, usedAt: null } });
}
