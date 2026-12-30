/**
 * Define uma senha aleatória para o papel do app e grava DATABASE_URL no .env.
 * Não mostra segredos na tela. Rode depois das migrações: npm run db:papel
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

export async function configurarPapel(urlDono) {
  const senha = randomBytes(32).toString("hex");
  const c = new pg.Client({ connectionString: urlDono });
  await c.connect();
  try {
    // A senha é hexadecimal, gerada aqui: não há texto externo nesta instrução.
    await c.query(`ALTER ROLE granofy_app LOGIN PASSWORD '${senha}'`);
  } finally {
    await c.end();
  }
  const url = new URL(urlDono);
  url.username = "granofy_app";
  url.password = senha;
  // No Neon, o app usa o endereço com pool ("-pooler").
  if (url.hostname.endsWith(".neon.tech") && !url.hostname.includes("-pooler")) url.hostname = url.hostname.replace(/^([^.]+)/, "$1-pooler");
  // Fixa a verificação do certificado: versões futuras do pg afrouxam o "require".
  if (url.searchParams.has("sslmode")) url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
export function gravarNoEnv(valores, arquivo = ".env") {
  let texto = existsSync(arquivo) ? readFileSync(arquivo, "utf8") : "";
  for (const [k, v] of Object.entries(valores)) {
    const linha = `${k}="${v}"`;
    const re = new RegExp(`^${k}=.*$`, "m");
    texto = re.test(texto) ? texto.replace(re, () => linha) : `${texto}${texto && !texto.endsWith("\n") ? "\n" : ""}${linha}\n`;
  }
  writeFileSync(arquivo, texto, { mode: 0o600 });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  dotenv.config({ quiet: true });
  if (!process.env.DATABASE_URL_DIRETA) { console.error("Falta DATABASE_URL_DIRETA no .env"); process.exit(1); }
  gravarNoEnv({ DATABASE_URL: await configurarPapel(process.env.DATABASE_URL_DIRETA) });
  console.log("Papel do app configurado. DATABASE_URL foi gravada no .env.");
}
