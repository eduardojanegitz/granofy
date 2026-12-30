/** Postgres embutido para desenvolvimento e testes. Não é usado em produção. */
import { randomBytes } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

function binarios() {
  const so = { win32: "windows", darwin: "darwin", linux: "linux" }[process.platform];
  const pacote = `@embedded-postgres/${so}-${process.arch}`;
  const raiz = createRequire(import.meta.url).resolve("embedded-postgres");
  let dir = dirname(raiz);
  while (!existsSync(join(dir, "node_modules", pacote))) {
    const acima = dirname(dir);
    if (acima === dir) throw new Error(`Pacote ${pacote} não encontrado`);
    dir = acima;
  }
  const origem = join(dir, "node_modules", pacote, "native");
  if (process.platform !== "win32") return origem;
  // O Windows não executa caminhos com mais de 260 caracteres: usa uma cópia em pasta curta.
  const destino = join(tmpdir(), "granofy-pg-18.4");
  if (!existsSync(destino)) {
    const parcial = `${destino}-${process.pid}`;
    cpSync(origem, parcial, { recursive: true });
    renameSync(parcial, destino);
  }
  return destino;
}

export async function iniciarPostgres({ porta, dados }) {
  const base = binarios();
  const exe = (n) => join(base, "bin", process.platform === "win32" ? `${n}.exe` : n);
  const efemero = !dados;
  const pasta = dados ?? mkdtempSync(join(tmpdir(), "granofy-teste-"));
  const senha = "somente-local";
  if (!existsSync(join(pasta, "PG_VERSION"))) {
    mkdirSync(pasta, { recursive: true });
    const arquivo = join(tmpdir(), `granofy-${randomBytes(6).toString("hex")}`);
    writeFileSync(arquivo, senha, { mode: 0o600 });
    try {
      await exec(exe("initdb"), ["-D", pasta, "-U", "dono", "--auth=scram-sha-256", `--pwfile=${arquivo}`, "-E", "UTF8", "--locale=C"]);
    } finally {
      rmSync(arquivo, { force: true });
    }
  }
  const processo = spawn(exe("postgres"), ["-D", pasta, "-p", String(porta), "-h", "127.0.0.1"], { stdio: ["ignore", "ignore", "pipe"] });
  let saida = "";
  await new Promise((ok, falha) => {
    const limite = setTimeout(() => falha(new Error(`Postgres não iniciou:\n${saida}`)), 30_000);
    processo.stderr.on("data", (d) => {
      saida = (saida + d).slice(-4000);
      if (saida.includes("ready to accept connections")) { clearTimeout(limite); ok(); }
    });
    processo.once("exit", (c) => { clearTimeout(limite); falha(new Error(`Postgres saiu com ${c}:\n${saida}`)); });
  });
  return {
    url: `postgresql://dono:${senha}@127.0.0.1:${porta}/postgres`,
    async parar() {
      await exec(exe("pg_ctl"), ["stop", "-D", pasta, "-m", "fast", "-w"]).catch(() => processo.kill());
      if (efemero) rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
