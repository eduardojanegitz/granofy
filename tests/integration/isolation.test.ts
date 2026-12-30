import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { getAuthDb, withUser } from "@/server/db";
import { encrypt, decrypt } from "@/server/crypto";
import { deleteUser, exportUserData, getPreferences, savePreferences } from "@/server/user-data";
import { callAuth, queryAsOwner, createUser, signInWithGoogle, resetDb } from "../helpers";

/** Tabelas de login e convite: o app as consulta antes de saber quem é a pessoa. */
const OUTSIDE_RLS = ["user", "session", "account", "verification", "passkey", "rateLimit", "invite", "_prisma_migrations"];
let a: { id: string }, b: { id: string };
beforeEach(async () => {
  await resetDb();
  [a, b] = await Promise.all([createUser("a@exemplo.com"), createUser("b@exemplo.com")]);
  await savePreferences(a.id, true);
  await savePreferences(b.id, true);
});

test("o papel do app não é dono, não é superusuário e não ignora RLS", async () => {
  expect(await queryAsOwner(`SELECT rolsuper, rolbypassrls, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolname='granofy_app'`)).toEqual([{ rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false }]);
  expect(await queryAsOwner(`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner='granofy_app'`)).toEqual([]);
  expect(await getAuthDb().$queryRaw`SELECT current_user::text AS role`).toEqual([{ role: "granofy_app" }]);
});
test("toda tabela de dados tem RLS e política: uma tabela nova sem proteção quebra este teste", async () => {
  const tables = await queryAsOwner<{ name: string; rls: boolean; reads: string | null; writes: string | null }>(
    `SELECT c.relname name, c.relrowsecurity rls, p.qual reads, p.with_check writes FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_policies p ON p.tablename=c.relname AND p.schemaname='public' WHERE n.nspname='public' AND c.relkind='r'`);
  const dataTables = tables.filter((t) => !OUTSIDE_RLS.includes(t.name));
  expect(dataTables.length).toBeGreaterThan(0);
  for (const t of dataTables) {
    expect(t.rls, t.name).toBe(true);
    expect(t.reads, t.name).toContain("app.user_id");
    expect(t.writes, t.name).toContain("app.user_id");
  }
});
test("A não lê nada de B, mesmo sem filtro na consulta", async () => {
  expect((await withUser(a.id, (tx) => tx.preference.findMany())).map((p) => p.userId)).toEqual([a.id]);
  expect(await withUser(a.id, (tx) => tx.preference.findUnique({ where: { userId: b.id } }))).toBeNull();
});
test("A não altera, não apaga e não cria nada em nome de B", async () => {
  expect((await withUser(a.id, (tx) => tx.preference.updateMany({ data: { hideAmounts: false } }))).count).toBe(1);
  expect((await withUser(a.id, (tx) => tx.preference.deleteMany({ where: { userId: b.id } }))).count).toBe(0);
  await expect(withUser(a.id, (tx) => tx.preference.update({ where: { userId: a.id }, data: { userId: b.id } }))).rejects.toThrow();
  const c = await createUser("c@exemplo.com");
  await expect(withUser(a.id, (tx) => tx.preference.create({ data: { userId: c.id } }))).rejects.toThrow();
  expect(await getPreferences(b.id)).toEqual({ hideAmounts: true });
});
test("sem usuário definido não aparece nada, nem depois de reaproveitar a conexão", async () => {
  for (let i = 0; i < 12; i++) {
    await withUser(i % 2 ? a.id : b.id, (tx) => tx.preference.findMany());
    expect(await getAuthDb().preference.findMany()).toEqual([]);
  }
  await expect(withUser(a.id, async () => { throw new Error("falha"); })).rejects.toThrow("falha");
  expect(await getAuthDb().preference.findMany()).toEqual([]);
  expect(() => withUser("", async () => 1)).toThrow();
});
test("acessos simultâneos não se misturam", async () => {
  const r = await Promise.all(Array.from({ length: 40 }, (_, i) => { const id = i % 2 ? a.id : b.id; return withUser(id, async (tx) => (await tx.preference.findMany()).every((p) => p.userId === id)); }));
  expect(r.every(Boolean)).toBe(true);
});
test("rotas do login: A não vê, renomeia nem apaga passkey de B, nem encerra a sessão de B", async () => {
  await resetDb();
  const db = getAuthDb();
  const { cookie } = await signInWithGoogle("admin@exemplo.com");
  const other = await createUser("b@exemplo.com");
  const pk = await db.passkey.create({ data: { id: randomUUID(), name: "Chave de B", publicKey: "x", userId: other.id, credentialID: "cred-b", counter: 0, deviceType: "singleDevice", backedUp: false, createdAt: new Date() } });
  await db.session.create({ data: { id: randomUUID(), token: "token-de-b", userId: other.id, expiresAt: new Date(Date.now() + 1e7) } });
  expect(await (await callAuth("/passkey/list-user-passkeys", cookie)).json()).toEqual([]);
  expect((await callAuth("/passkey/delete-passkey", cookie, { id: pk.id })).ok).toBe(false);
  expect((await callAuth("/passkey/update-passkey", cookie, { id: pk.id, name: "invadida" })).ok).toBe(false);
  await callAuth("/revoke-session", cookie, { token: "token-de-b" });
  expect(await (await callAuth("/list-sessions", cookie)).text()).not.toContain("token-de-b");
  expect(await db.passkey.findUnique({ where: { id: pk.id } })).toMatchObject({ name: "Chave de B" });
  expect(await db.session.count({ where: { userId: other.id } })).toBe(1);
});
test("exportar traz só dados da própria pessoa e nenhum segredo", async () => {
  const text = JSON.stringify(await exportUserData(a.id));
  expect(text).toContain("a@exemplo.com");
  expect(text).not.toMatch(/b@exemplo\.com|"token"|publicKey|credentialID/);
});
test("apagar a conta remove tudo da pessoa e nada das outras", async () => {
  await deleteUser(a.id);
  expect(await queryAsOwner(`SELECT "userId" FROM preference`)).toEqual([{ userId: b.id }]);
  expect((await queryAsOwner(`SELECT email FROM "user"`))).toEqual([{ email: "b@exemplo.com" }]);
});
test("criptografia: abre só com o mesmo contexto e detecta alteração", () => {
  const c = encrypt("Farmácia Central", `${a.id}:descricao`);
  expect(c).not.toContain("Farm");
  expect(encrypt("Farmácia Central", `${a.id}:descricao`)).not.toBe(c);
  expect(decrypt(c, `${a.id}:descricao`)).toBe("Farmácia Central");
  expect(() => decrypt(c, `${b.id}:descricao`)).toThrow();
  const i = c.length - 5;
  expect(() => decrypt(c.slice(0, i) + (c[i] === "A" ? "B" : "A") + c.slice(i + 1), `${a.id}:descricao`)).toThrow();
});
