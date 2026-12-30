import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import pg from "pg";

async function sql(q: string, v: unknown[] = []) {
  const { url } = JSON.parse(readFileSync(join(tmpdir(), "granofy-e2e.json"), "utf8")) as { url: string };
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return (await c.query(q, v)).rows; } finally { await c.end(); }
}
/** Sessão criada no banco e assinada como o Better Auth faz: o Google não roda em teste. */
async function entrar(ctx: BrowserContext, email: string) {
  const { segredo } = JSON.parse(readFileSync(join(tmpdir(), "granofy-e2e.json"), "utf8")) as { segredo: string };
  const id = randomUUID(), token = randomUUID().replace(/-/g, "");
  await sql(`INSERT INTO "user"(id,name,email,"emailVerified","updatedAt") VALUES($1,$2,$3,true,now())`, [id, "Marina Teste", email]);
  await sql(`INSERT INTO session(id,token,"userId","expiresAt","updatedAt") VALUES($1,$2,$3,now()+interval '1 day',now())`, [randomUUID(), token, id]);
  const assinatura = createHmac("sha256", segredo).update(token).digest("base64");
  await ctx.addCookies([{ name: "better-auth.session_token", value: encodeURIComponent(`${token}.${assinatura}`), url: "http://localhost:3230", httpOnly: true, sameSite: "Lax" }]);
  return id;
}
const problemas = (p: Page) => { const l: string[] = []; p.on("console", (m) => { if (m.type() === "error") l.push(m.text()); }); p.on("pageerror", (e) => l.push(String(e))); return l; };
test.beforeEach(() => sql(`TRUNCATE "user", convite, "rateLimit", verification CASCADE`));

test("sem sessão, nada protegido abre", async ({ page, request }) => {
  for (const r of ["/", "/conta", "/convites"]) { await page.goto(r); await expect(page).toHaveURL(/\/entrar$/); }
  expect((await request.get("/api/exportar")).status()).toBe(401);
});
test("quem não administra não vê convites", async ({ page, context }) => {
  await entrar(context, "amiga@exemplo.com");
  expect((await page.goto("/"))?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Convites" })).toHaveCount(0);
  await page.goto("/convites");
  await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
});
test("convite: criar, abrir, aceitar o aviso e seguir para o Google", async ({ page, context, browser }) => {
  await entrar(context, "admin@exemplo.com");
  await page.goto("/convites");
  await page.getByLabel("E-mail do Google da pessoa").fill("amigo@exemplo.com");
  await page.getByRole("button", { name: "Criar convite" }).click();
  const link = await page.getByLabel("Link do convite").inputValue();
  await expect(page.getByText("Esperando abrir o link")).toBeVisible();
  const outro = await browser.newContext(); const p2 = await outro.newPage();
  await p2.route("https://accounts.google.com/**", (r) => r.fulfill({ body: "google" }));
  await p2.goto(link);
  await expect(p2.getByText("quem administra o app tem acesso técnico")).toBeVisible();
  await p2.getByRole("button", { name: "Entendi, entrar com Google" }).click();
  await p2.waitForURL(/accounts\.google\.com/);
  const u = new URL(p2.url());
  expect(u.searchParams.get("redirect_uri")).toBe("http://localhost:3230/api/auth/callback/google");
  expect(u.searchParams.get("scope")?.split(" ").sort()).toEqual(["email", "openid", "profile"]);
  await outro.close();
  await page.reload();
  await expect(page.getByText("Aceitou o aviso, ainda não entrou")).toBeVisible();
  await page.goto("/convite/inventado");
  await expect(page.getByRole("heading", { name: "Este convite não vale mais" })).toBeVisible();
});
test("passkey: criar, sair e entrar só com ela", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await entrar(context, "amiga@exemplo.com");
  await page.goto("/conta");
  await page.getByRole("button", { name: "Criar passkey" }).click();
  await expect(page.getByText("Passkey criada.")).toBeVisible();
  await page.getByRole("button", { name: "Sair deste aparelho" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.getByRole("button", { name: "Entrar com passkey" }).click();
  await expect(page.getByRole("heading", { name: "Oi, Marina" })).toBeVisible();
});
test("preferência salva, exportação e exclusão da conta", async ({ page, context }) => {
  const erros = problemas(page);
  await entrar(context, "amiga@exemplo.com");
  await page.goto("/conta");
  await page.getByRole("switch").click();
  await expect.poll(async () => (await sql(`SELECT "valoresOcultos" v FROM preferencia`))[0]?.v).toBe(true);
  await page.goto("/demo");
  await expect(page.getByText("R$ ••••").first()).toBeVisible();
  const json = await (await context.request.get("/api/exportar")).json() as { perfil: { email: string } };
  expect(json.perfil.email).toBe("amiga@exemplo.com");
  await page.goto("/conta");
  await page.getByText("Apagar minha conta").click();
  await page.getByRole("button", { name: "Apagar conta e dados" }).click();
  await expect(page.getByText("Escreva apagar para confirmar.", { exact: true })).toBeVisible();
  await page.getByLabel("Escreva apagar para confirmar").fill("apagar");
  await page.getByRole("button", { name: "Apagar conta e dados" }).click();
  await expect(page.getByText("Sua conta e seus dados foram apagados.")).toBeVisible();
  expect(await sql(`SELECT (SELECT count(*) FROM "user")::int + (SELECT count(*) FROM session)::int + (SELECT count(*) FROM preferencia)::int n`)).toEqual([{ n: 0 }]);
  expect(erros).toEqual([]);
});
test("cabeçalhos, política de conteúdo, manifesto e exemplo sem erros", async ({ page, request }) => {
  const erros = problemas(page);
  const r = await page.goto("/entrar");
  const h = r!.headers();
  expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic';/);
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-powered-by"]).toBeUndefined();
  for (const p of ["", "/transacoes", "/limites", "/previsao", "/metas", "/retrospectiva", "/mascote"]) {
    await page.goto(`/demo${p}`);
    await expect(page.locator("h1").first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const m = await (await request.get("/manifest.webmanifest")).json() as { display: string; icons: { src: string }[] };
  expect(m.display).toBe("standalone");
  for (const i of m.icons) expect((await request.get(i.src)).status()).toBe(200);
  expect(erros).toEqual([]);
});
test("sem internet, mostra a tela offline e não guarda páginas", async ({ page, context }) => {
  await page.goto("/entrar");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.goto("/conta");
  await expect(page.getByRole("heading", { name: "Sem conexão" })).toBeVisible();
  await context.setOffline(false);
  const guardado = await page.goto("/entrar").then(() => page.evaluate(async () => { const r: string[] = []; for (const n of await caches.keys()) for (const q of await (await caches.open(n)).keys()) r.push(new URL(q.url).pathname); return r.sort(); }));
  expect(guardado).toEqual(["/icone.svg", "/offline.html"]);
});
