/** Postgres embutido para desenvolvimento e testes. Não é usado em produção. */
import { randomBytes } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

function resolveBinaries() {
  const os = { win32: "windows", darwin: "darwin", linux: "linux" }[process.platform];
  const packageName = `@embedded-postgres/${os}-${process.arch}`;
  const root = createRequire(import.meta.url).resolve("embedded-postgres");
  let dir = dirname(root);
  while (!existsSync(join(dir, "node_modules", packageName))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`Pacote ${packageName} não encontrado`);
    dir = parent;
  }
  const source = join(dir, "node_modules", packageName, "native");
  if (process.platform !== "win32") return source;
  // O Windows não executa caminhos com mais de 260 caracteres: usa uma cópia em pasta curta.
  const destination = join(tmpdir(), "granofy-pg-18.4");
  if (!existsSync(destination)) {
    const partial = `${destination}-${process.pid}`;
    cpSync(source, partial, { recursive: true });
    renameSync(partial, destination);
  }
  return destination;
}

export async function startPostgres({ port, dataDir }) {
  const base = resolveBinaries();
  const exe = (n) => join(base, "bin", process.platform === "win32" ? `${n}.exe` : n);
  const ephemeral = !dataDir;
  const dbDir = dataDir ?? mkdtempSync(join(tmpdir(), "granofy-teste-"));
  const password = "local-only";
  if (!existsSync(join(dbDir, "PG_VERSION"))) {
    mkdirSync(dbDir, { recursive: true });
    const file = join(tmpdir(), `granofy-${randomBytes(6).toString("hex")}`);
    writeFileSync(file, password, { mode: 0o600 });
    try {
      await exec(exe("initdb"), ["-D", dbDir, "-U", "owner", "--auth=scram-sha-256", `--pwfile=${file}`, "-E", "UTF8", "--locale=C"]);
    } finally {
      rmSync(file, { force: true });
    }
  }
  const child = spawn(exe("postgres"), ["-D", dbDir, "-p", String(port), "-h", "127.0.0.1"], { stdio: ["ignore", "ignore", "pipe"] });
  let output = "";
  await new Promise((ok, reject) => {
    const timer = setTimeout(() => reject(new Error(`Postgres não iniciou:\n${output}`)), 30_000);
    child.stderr.on("data", (d) => {
      output = (output + d).slice(-4000);
      if (output.includes("ready to accept connections")) { clearTimeout(timer); ok(); }
    });
    child.once("exit", (c) => { clearTimeout(timer); reject(new Error(`Postgres saiu com ${c}:\n${output}`)); });
  });
  return {
    url: `postgresql://owner:${password}@127.0.0.1:${port}/postgres`,
    async stop() {
      await exec(exe("pg_ctl"), ["stop", "-D", dbDir, "-m", "fast", "-w"]).catch(() => child.kill());
      if (ephemeral) rmSync(dbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
