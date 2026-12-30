import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { configurarPapel } from "../scripts/papel-do-app.mjs";
import { iniciarPostgres } from "../scripts/postgres-local.mjs";

/** Banco descartável, com as mesmas migrações e o mesmo papel restrito da produção. */
export default async function preparar() {
  const pg = await iniciarPostgres({ porta: 54330 });
  try {
    execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL_DIRETA: pg.url }, stdio: "pipe" });
    Object.assign(process.env, {
      DATABASE_URL_DIRETA: pg.url,
      DATABASE_URL: await configurarPapel(pg.url),
      BETTER_AUTH_URL: "http://localhost:3210",
      BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
      CHAVE_CAMPOS: randomBytes(32).toString("base64"),
      GOOGLE_CLIENT_ID: "teste",
      GOOGLE_CLIENT_SECRET: "teste",
      ADMIN_EMAIL: "admin@exemplo.com",
    });
  } catch (e) {
    await pg.parar();
    throw e;
  }
  return () => pg.parar();
}
