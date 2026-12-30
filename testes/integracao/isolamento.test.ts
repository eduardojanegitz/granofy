import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { bancoDeLogin, comoUsuario } from "@/servidor/banco";
import { cifrar, decifrar } from "@/servidor/cripto";
import { apagarPessoa, exportarTudo, lerPreferencia, salvarPreferencia } from "@/servidor/dados";
import { chamar, comoDono, criarPessoa, entrarComGoogle, limpar } from "../apoio";

/** Tabelas de login e convite: o app as consulta antes de saber quem é a pessoa. */
const FORA_DO_RLS = ["user", "session", "account", "verification", "passkey", "rateLimit", "convite", "_prisma_migrations"];
let a: { id: string }, b: { id: string };
beforeEach(async () => {
  await limpar();
  [a, b] = await Promise.all([criarPessoa("a@exemplo.com"), criarPessoa("b@exemplo.com")]);
  await salvarPreferencia(a.id, true);
  await salvarPreferencia(b.id, true);
});

test("o papel do app não é dono, não é superusuário e não ignora RLS", async () => {
  expect(await comoDono(`SELECT rolsuper, rolbypassrls, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolname='granofy_app'`)).toEqual([{ rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false }]);
  expect(await comoDono(`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner='granofy_app'`)).toEqual([]);
  expect(await bancoDeLogin().$queryRaw`SELECT current_user::text AS papel`).toEqual([{ papel: "granofy_app" }]);
});
test("toda tabela de dados tem RLS e política: uma tabela nova sem proteção quebra este teste", async () => {
  const tabelas = await comoDono<{ nome: string; rls: boolean; leitura: string | null; escrita: string | null }>(
    `SELECT c.relname nome, c.relrowsecurity rls, p.qual leitura, p.with_check escrita FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_policies p ON p.tablename=c.relname AND p.schemaname='public' WHERE n.nspname='public' AND c.relkind='r'`);
  const dados = tabelas.filter((t) => !FORA_DO_RLS.includes(t.nome));
  expect(dados.length).toBeGreaterThan(0);
  for (const t of dados) {
    expect(t.rls, t.nome).toBe(true);
    expect(t.leitura, t.nome).toContain("app.usuario");
    expect(t.escrita, t.nome).toContain("app.usuario");
  }
});
test("A não lê nada de B, mesmo sem filtro na consulta", async () => {
  expect((await comoUsuario(a.id, (tx) => tx.preferencia.findMany())).map((p) => p.userId)).toEqual([a.id]);
  expect(await comoUsuario(a.id, (tx) => tx.preferencia.findUnique({ where: { userId: b.id } }))).toBeNull();
});
test("A não altera, não apaga e não cria nada em nome de B", async () => {
  expect((await comoUsuario(a.id, (tx) => tx.preferencia.updateMany({ data: { valoresOcultos: false } }))).count).toBe(1);
  expect((await comoUsuario(a.id, (tx) => tx.preferencia.deleteMany({ where: { userId: b.id } }))).count).toBe(0);
  await expect(comoUsuario(a.id, (tx) => tx.preferencia.update({ where: { userId: a.id }, data: { userId: b.id } }))).rejects.toThrow();
  const c = await criarPessoa("c@exemplo.com");
  await expect(comoUsuario(a.id, (tx) => tx.preferencia.create({ data: { userId: c.id } }))).rejects.toThrow();
  expect(await lerPreferencia(b.id)).toEqual({ valoresOcultos: true });
});
test("sem usuário definido não aparece nada, nem depois de reaproveitar a conexão", async () => {
  for (let i = 0; i < 12; i++) {
    await comoUsuario(i % 2 ? a.id : b.id, (tx) => tx.preferencia.findMany());
    expect(await bancoDeLogin().preferencia.findMany()).toEqual([]);
  }
  await expect(comoUsuario(a.id, async () => { throw new Error("falha"); })).rejects.toThrow("falha");
  expect(await bancoDeLogin().preferencia.findMany()).toEqual([]);
  expect(() => comoUsuario("", async () => 1)).toThrow();
});
test("acessos simultâneos não se misturam", async () => {
  const r = await Promise.all(Array.from({ length: 40 }, (_, i) => { const id = i % 2 ? a.id : b.id; return comoUsuario(id, async (tx) => (await tx.preferencia.findMany()).every((p) => p.userId === id)); }));
  expect(r.every(Boolean)).toBe(true);
});
test("rotas do login: A não vê, renomeia nem apaga passkey de B, nem encerra a sessão de B", async () => {
  await limpar();
  const db = bancoDeLogin();
  const { cookie } = await entrarComGoogle("admin@exemplo.com");
  const outro = await criarPessoa("b@exemplo.com");
  const pk = await db.passkey.create({ data: { id: randomUUID(), name: "Chave de B", publicKey: "x", userId: outro.id, credentialID: "cred-b", counter: 0, deviceType: "singleDevice", backedUp: false, createdAt: new Date() } });
  await db.session.create({ data: { id: randomUUID(), token: "token-de-b", userId: outro.id, expiresAt: new Date(Date.now() + 1e7) } });
  expect(await (await chamar("/passkey/list-user-passkeys", cookie)).json()).toEqual([]);
  expect((await chamar("/passkey/delete-passkey", cookie, { id: pk.id })).ok).toBe(false);
  expect((await chamar("/passkey/update-passkey", cookie, { id: pk.id, name: "invadida" })).ok).toBe(false);
  await chamar("/revoke-session", cookie, { token: "token-de-b" });
  expect(await (await chamar("/list-sessions", cookie)).text()).not.toContain("token-de-b");
  expect(await db.passkey.findUnique({ where: { id: pk.id } })).toMatchObject({ name: "Chave de B" });
  expect(await db.session.count({ where: { userId: outro.id } })).toBe(1);
});
test("exportar traz só dados da própria pessoa e nenhum segredo", async () => {
  const texto = JSON.stringify(await exportarTudo(a.id));
  expect(texto).toContain("a@exemplo.com");
  expect(texto).not.toMatch(/b@exemplo\.com|"token"|publicKey|credentialID/);
});
test("apagar a conta remove tudo da pessoa e nada das outras", async () => {
  await apagarPessoa(a.id);
  expect(await comoDono(`SELECT "userId" FROM preferencia`)).toEqual([{ userId: b.id }]);
  expect((await comoDono(`SELECT email FROM "user"`))).toEqual([{ email: "b@exemplo.com" }]);
});
test("criptografia: abre só com o mesmo contexto e detecta alteração", () => {
  const c = cifrar("Farmácia Central", `${a.id}:descricao`);
  expect(c).not.toContain("Farm");
  expect(cifrar("Farmácia Central", `${a.id}:descricao`)).not.toBe(c);
  expect(decifrar(c, `${a.id}:descricao`)).toBe("Farmácia Central");
  expect(() => decifrar(c, `${b.id}:descricao`)).toThrow();
  const i = c.length - 5;
  expect(() => decifrar(c.slice(0, i) + (c[i] === "A" ? "B" : "A") + c.slice(i + 1), `${a.id}:descricao`)).toThrow();
});
