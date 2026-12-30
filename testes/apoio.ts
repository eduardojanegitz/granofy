import { randomUUID } from "node:crypto";
import pg from "pg";
import { vi } from "vitest";
import { auth } from "@/servidor/auth";
import { bancoDeLogin } from "@/servidor/banco";

export async function comoDono<T extends pg.QueryResultRow>(sql: string, valores: unknown[] = []) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL_DIRETA });
  await c.connect();
  try { return (await c.query<T>(sql, valores)).rows; } finally { await c.end(); }
}
export const criarPessoa = (email: string) =>
  bancoDeLogin().user.create({ data: { id: randomUUID(), name: email.split("@")[0]!, email, emailVerified: true } });
export const limpar = () => comoDono(`TRUNCATE "user", "convite", "verification", "rateLimit" CASCADE`);

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const juntarCookies = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

/** Percorre o login real do Better Auth. Só a resposta do Google é simulada. */
export async function entrarComGoogle(email: string, confirmado = true) {
  const agora = Math.floor(Date.now() / 1000);
  const idToken = `${b64({ alg: "none" })}.${b64({ iss: "https://accounts.google.com", aud: "teste", sub: `g-${email}`, email, email_verified: confirmado, name: "Pessoa Teste", picture: "https://exemplo.com/foto.png", iat: agora, exp: agora + 600 })}.x`;
  const original = globalThis.fetch;
  const espiao = vi.spyOn(globalThis, "fetch").mockImplementation(async (alvo, init) => {
    const url = alvo instanceof Request ? alvo.url : String(alvo);
    if (url.startsWith("https://oauth2.googleapis.com/token")) return Response.json({ access_token: "acesso", refresh_token: "renovacao", id_token: idToken, token_type: "Bearer", expires_in: 3600 });
    if (/^https?:\/\/(?!127\.0\.0\.1|localhost)/.test(url)) throw new Error(`Chamada externa inesperada: ${url}`);
    return original(alvo, init);
  });
  try {
    const inicio = await auth().handler(new Request("http://localhost:3210/api/auth/sign-in/social", {
      method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3210" },
      body: JSON.stringify({ provider: "google", callbackURL: "/", errorCallbackURL: "/entrar" }),
    }));
    const { url } = (await inicio.json()) as { url: string };
    const state = new URL(url).searchParams.get("state")!;
    const fim = await auth().handler(new Request(`http://localhost:3210/api/auth/callback/google?code=abc&state=${state}`, { headers: { cookie: juntarCookies(inicio) } }));
    return { status: fim.status, destino: fim.headers.get("location"), cookie: juntarCookies(fim) };
  } finally { espiao.mockRestore(); }
}
export const chamar = (caminho: string, cookie: string, corpo?: object, origem = "http://localhost:3210") =>
  auth().handler(new Request(`http://localhost:3210/api/auth${caminho}`, { method: corpo ? "POST" : "GET", headers: { cookie, origin: origem, "content-type": "application/json" }, body: corpo && JSON.stringify(corpo) }));
