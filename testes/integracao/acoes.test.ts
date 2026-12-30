import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { bancoDeLogin } from "@/servidor/banco";
import { aceitarConvite, criarConvite } from "@/servidor/convites";
import { lerPreferencia } from "@/servidor/dados";
import { entrarComGoogle, limpar } from "../apoio";

let cookie = "";
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie, origin: "http://localhost:3210" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const convites = await import("@/app/(app)/convites/acoes");
const conta = await import("@/app/(app)/conta/acoes");
const exportar = await import("@/app/api/exportar/route");

const digest = (p: Promise<unknown>) => p.then(() => "passou", (e: { digest?: string }) => e.digest ?? String(e));
let admin = "", amigo = "";
beforeEach(async () => {
  await limpar();
  admin = (await entrarComGoogle("admin@exemplo.com")).cookie;
  const r = await criarConvite("amigo@exemplo.com");
  if ("erro" in r) throw new Error(r.erro);
  await aceitarConvite(r.token);
  amigo = (await entrarComGoogle("amigo@exemplo.com")).cookie;
});
test("chamando a ação direto, só o administrador convida e cancela", async () => {
  cookie = admin;
  expect(await convites.convidar("x@exemplo.com")).toHaveProperty("link");
  const alvo = await bancoDeLogin().convite.findUniqueOrThrow({ where: { email: "x@exemplo.com" } });
  cookie = amigo;
  expect(await digest(convites.convidar("y@exemplo.com"))).toMatch(/404/);
  expect(await digest(convites.cancelar(alvo.id))).toMatch(/404/);
  expect(await bancoDeLogin().convite.count({ where: { email: { in: ["x@exemplo.com", "y@exemplo.com"] } } })).toBe(1);
});
test("sem sessão, nenhuma ação roda", async () => {
  cookie = "";
  for (const p of [convites.convidar("y@exemplo.com"), convites.cancelar("x"), conta.definirOcultos(true), conta.apagarConta("apagar")]) expect(await digest(p)).toMatch(/NEXT_REDIRECT.*\/entrar/);
  expect((await exportar.GET()).status).toBe(401);
  expect(await bancoDeLogin().user.count()).toBe(2);
});
test("cada ação atinge só quem está na sessão", async () => {
  const [a, b] = await Promise.all(["admin@exemplo.com", "amigo@exemplo.com"].map((email) => bancoDeLogin().user.findUniqueOrThrow({ where: { email } })));
  cookie = amigo;
  await conta.definirOcultos(true);
  expect([(await lerPreferencia(a!.id)).valoresOcultos, (await lerPreferencia(b!.id)).valoresOcultos]).toEqual([false, true]);
  const texto = await (await exportar.GET()).text();
  expect(texto).toContain("amigo@exemplo.com");
  expect(texto).not.toContain("admin@exemplo.com");
  expect(await digest(conta.apagarConta("apagar"))).toMatch(/aviso=apagada/);
  expect((await bancoDeLogin().user.findMany()).map((u) => u.email)).toEqual(["admin@exemplo.com"]);
});
test("toda rota nova é classificada: página, ação ou API esquecida quebra este teste", () => {
  const PUBLICAS = [/^demo\//, /^entrar\//, /^convite\//, /^api\/auth\//];
  const arquivos = readdirSync("src/app", { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/")).filter((f) => /(^|\/)(page\.tsx|route\.ts|acoes\.ts)$/.test(f));
  expect(arquivos.length).toBeGreaterThan(8);
  for (const f of arquivos.filter((x) => !PUBLICAS.some((r) => r.test(x)))) {
    const codigo = readFileSync(join("src/app", f), "utf8");
    if (f.endsWith("acoes.ts")) {
      const acoes = codigo.split(/export async function /).slice(1);
      for (const a of acoes) expect(a.split("\n")[1], `${f}: ${a.slice(0, 20)}`).toMatch(/await exigir(Usuario|Admin)\(\)/);
    } else expect(codigo, f).toMatch(/exigirUsuario\(\)|exigirAdmin\(\)|sessaoAtual\(\)/);
  }
});
