import { beforeEach, expect, test } from "vitest";
import { getAuthDb } from "@/server/db";
import { acceptInvite, findInvite, cancelInvite, createInvite } from "@/server/invites";
import { callAuth, queryAsOwner, signInWithGoogle, resetDb } from "../helpers";

beforeEach(resetDb);
const invite = async (email: string) => {
  const r = await createInvite(email);
  if ("error" in r) throw new Error(r.error);
  return r.token;
};
const countUsers = () => getAuthDb().user.count();

test("administrador entra sem convite, e os tokens e a foto do Google não são guardados", async () => {
  const r = await signInWithGoogle("Admin@exemplo.com");
  expect(r.destination).toBe("/");
  expect(await (await callAuth("/get-session", r.cookie)).json()).toMatchObject({ user: { email: "admin@exemplo.com", image: null } });
  expect(await getAuthDb().account.findFirst()).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  await signInWithGoogle("admin@exemplo.com");
  expect(await getAuthDb().account.findMany()).toMatchObject([{ accessToken: null, refreshToken: null, idToken: null }]);
  expect(await getAuthDb().session.findFirst()).toMatchObject({ ipAddress: null });
});
test("sem convite não entra", async () => {
  const r = await signInWithGoogle("intruso@exemplo.com");
  expect(r.destination).toMatch(/\/login\?.*(no_invite|unable_to_create_user)/);
  expect(r.cookie).not.toContain("session_token=ey");
  expect(await countUsers()).toBe(0);
  expect(await getAuthDb().session.count()).toBe(0);
});
test("convite só vale depois do aceite, uma vez, e só para o e-mail convidado", async () => {
  const token = await invite(" Amigo@Exemplo.com ");
  await signInWithGoogle("amigo@exemplo.com");
  expect(await countUsers()).toBe(0);
  expect(await acceptInvite(token)).toBe(true);
  await signInWithGoogle("outro@exemplo.com");
  expect(await countUsers()).toBe(0);
  expect((await signInWithGoogle("amigo@exemplo.com")).destination).toBe("/");
  expect(await countUsers()).toBe(1);
  expect(await findInvite(token)).toBeNull();
  expect(await acceptInvite(token)).toBe(false);
  expect((await signInWithGoogle("amigo@exemplo.com")).destination).toBe("/");
});
test("e-mail não confirmado pelo Google não entra", async () => {
  await acceptInvite(await invite("amigo@exemplo.com"));
  await signInWithGoogle("amigo@exemplo.com", false);
  expect(await countUsers()).toBe(0);
});
test("convite vencido, cancelado, renovado ou inventado não vale", async () => {
  const oldToken = await invite("amigo@exemplo.com");
  const next = await invite("amigo@exemplo.com");
  expect(await findInvite(oldToken)).toBeNull();
  expect(await findInvite(next)).toMatchObject({ email: "amigo@exemplo.com" });
  await acceptInvite(next);
  await queryAsOwner(`UPDATE invite SET "expiresAt" = now() - interval '1 minute'`);
  expect(await acceptInvite(next)).toBe(false);
  await signInWithGoogle("amigo@exemplo.com");
  expect(await countUsers()).toBe(0);
  const other = await invite("x@exemplo.com");
  await cancelInvite((await getAuthDb().invite.findUniqueOrThrow({ where: { email: "x@exemplo.com" } })).id);
  expect(await findInvite(other)).toBeNull();
  expect(await findInvite("' OR 1=1 --")).toBeNull();
  expect(await createInvite("nada")).toHaveProperty("error");
});
test("o banco guarda só o hash do link", async () => {
  const token = await invite("amigo@exemplo.com");
  expect(JSON.stringify(await getAuthDb().invite.findMany())).not.toContain(token);
});
test("senha não existe, e pedido de outro site é recusado", async () => {
  const next = await callAuth("/sign-up/email", "", { email: "x@exemplo.com", password: "12345678901", name: "X" });
  expect(next.ok).toBe(false);
  const { cookie } = await signInWithGoogle("admin@exemplo.com");
  expect((await callAuth("/sign-out", cookie, {}, "https://site-malicioso.example")).status).toBe(403);
  expect((await callAuth("/get-session", cookie)).ok).toBe(true);
});
test("tentativas de login têm limite", async () => {
  const request = () => callAuth("/sign-in/social", "", { provider: "google", callbackURL: "/" });
  const status: number[] = [];
  for (let i = 0; i < 12; i++) status.push((await request()).status);
  expect(status.slice(0, 10).every((s) => s === 200)).toBe(true);
  expect(status.at(-1)).toBe(429);
});
