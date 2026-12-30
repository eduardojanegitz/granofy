import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { configureRole } from "../scripts/app-role.mjs";
import { startPostgres } from "../scripts/postgres-local.mjs";

/** Banco descartável, com as mesmas migrações e o mesmo papel restrito da produção. */
export default async function setup() {
  const pg = await startPostgres({ port: 54330 });
  try {
    execSync("npx prisma migrate deploy", { env: { ...process.env, DIRECT_DATABASE_URL: pg.url }, stdio: "pipe" });
    Object.assign(process.env, {
      DIRECT_DATABASE_URL: pg.url,
      DATABASE_URL: await configureRole(pg.url),
      BETTER_AUTH_URL: "http://localhost:3210",
      BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
      FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
      GOOGLE_CLIENT_ID: "teste",
      GOOGLE_CLIENT_SECRET: "teste",
      ADMIN_EMAIL: "admin@exemplo.com",
    });
  } catch (e) {
    await pg.stop();
    throw e;
  }
  return () => pg.stop();
}
