import { randomUUID } from "node:crypto";
import pg from "pg";
import { vi } from "vitest";
import { auth } from "@/server/auth";
import { getAuthDb } from "@/server/db";

export async function queryAsOwner<T extends pg.QueryResultRow>(sql: string, values: unknown[] = []) {
  const c = new pg.Client({ connectionString: process.env.DIRECT_DATABASE_URL });
  await c.connect();
  try { return (await c.query<T>(sql, values)).rows; } finally { await c.end(); }
}
export const createUser = (email: string) =>
  getAuthDb().user.create({ data: { id: randomUUID(), name: email.split("@")[0]!, email, emailVerified: true } });
export const resetDb = () => queryAsOwner(`TRUNCATE "user", "invite", "verification", "rateLimit" CASCADE`);

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const joinCookies = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

/** Percorre o login real do Better Auth. Só a resposta do Google é simulada. */
export async function signInWithGoogle(email: string, verified = true) {
  const now = Math.floor(Date.now() / 1000);
  const idToken = `${b64({ alg: "none" })}.${b64({ iss: "https://accounts.google.com", aud: "teste", sub: `g-${email}`, email, email_verified: verified, name: "Pessoa Teste", picture: "https://exemplo.com/foto.png", iat: now, exp: now + 600 })}.x`;
  const original = globalThis.fetch;
  const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (target, init) => {
    const url = target instanceof Request ? target.url : String(target);
    if (url.startsWith("https://oauth2.googleapis.com/token")) return Response.json({ access_token: "acesso", refresh_token: "renovacao", id_token: idToken, token_type: "Bearer", expires_in: 3600 });
    if (/^https?:\/\/(?!127\.0\.0\.1|localhost)/.test(url)) throw new Error(`Chamada externa inesperada: ${url}`);
    return original(target, init);
  });
  try {
    const start = await auth().handler(new Request("http://localhost:3210/api/auth/sign-in/social", {
      method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3210" },
      body: JSON.stringify({ provider: "google", callbackURL: "/", errorCallbackURL: "/login" }),
    }));
    const { url } = (await start.json()) as { url: string };
    const state = new URL(url).searchParams.get("state")!;
    const finished = await auth().handler(new Request(`http://localhost:3210/api/auth/callback/google?code=abc&state=${state}`, { headers: { cookie: joinCookies(start) } }));
    return { status: finished.status, destination: finished.headers.get("location"), cookie: joinCookies(finished) };
  } finally { spy.mockRestore(); }
}
export const callAuth = (path: string, cookie: string, body?: object, source = "http://localhost:3210") =>
  auth().handler(new Request(`http://localhost:3210/api/auth${path}`, { method: body ? "POST" : "GET", headers: { cookie, origin: source, "content-type": "application/json" }, body: body && JSON.stringify(body) }));
