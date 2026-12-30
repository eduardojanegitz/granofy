import { beforeEach, expect, test } from "vitest";
import { bancoDeLogin } from "@/servidor/banco";
import { aceitarConvite, buscarConvite, cancelarConvite, criarConvite } from "@/servidor/convites";
import { chamar, comoDono, entrarComGoogle, limpar } from "../apoio";

beforeEach(limpar);
const convidar = async (email: string) => {
  const r = await criarConvite(email);
  if ("erro" in r) throw new Error(r.erro);
  return r.token;
};
const pessoas = () => bancoDeLogin().user.count();

test("administrador entra sem convite, e os tokens e a foto do Google não são guardados", async () => {
  const r = await entrarComGoogle("Admin@exemplo.com");
  expect(r.destino).toBe("/");
  expect(await (await chamar("/get-session", r.cookie)).json()).toMatchObject({ user: { email: "admin@exemplo.com", image: null } });
  expect(await bancoDeLogin().account.findFirst()).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  await entrarComGoogle("admin@exemplo.com");
  expect(await bancoDeLogin().account.findMany()).toMatchObject([{ accessToken: null, refreshToken: null, idToken: null }]);
  expect(await bancoDeLogin().session.findFirst()).toMatchObject({ ipAddress: null });
});
test("sem convite não entra", async () => {
  const r = await entrarComGoogle("intruso@exemplo.com");
  expect(r.destino).toMatch(/\/entrar\?.*(sem_convite|unable_to_create_user)/);
  expect(r.cookie).not.toContain("session_token=ey");
  expect(await pessoas()).toBe(0);
  expect(await bancoDeLogin().session.count()).toBe(0);
});
test("convite só vale depois do aceite, uma vez, e só para o e-mail convidado", async () => {
  const token = await convidar(" Amigo@Exemplo.com ");
  await entrarComGoogle("amigo@exemplo.com");
  expect(await pessoas()).toBe(0);
  expect(await aceitarConvite(token)).toBe(true);
  await entrarComGoogle("outro@exemplo.com");
  expect(await pessoas()).toBe(0);
  expect((await entrarComGoogle("amigo@exemplo.com")).destino).toBe("/");
  expect(await pessoas()).toBe(1);
  expect(await buscarConvite(token)).toBeNull();
  expect(await aceitarConvite(token)).toBe(false);
  expect((await entrarComGoogle("amigo@exemplo.com")).destino).toBe("/");
});
test("e-mail não confirmado pelo Google não entra", async () => {
  await aceitarConvite(await convidar("amigo@exemplo.com"));
  await entrarComGoogle("amigo@exemplo.com", false);
  expect(await pessoas()).toBe(0);
});
test("convite vencido, cancelado, renovado ou inventado não vale", async () => {
  const antigo = await convidar("amigo@exemplo.com");
  const novo = await convidar("amigo@exemplo.com");
  expect(await buscarConvite(antigo)).toBeNull();
  expect(await buscarConvite(novo)).toMatchObject({ email: "amigo@exemplo.com" });
  await aceitarConvite(novo);
  await comoDono(`UPDATE convite SET "expiraEm" = now() - interval '1 minute'`);
  expect(await aceitarConvite(novo)).toBe(false);
  await entrarComGoogle("amigo@exemplo.com");
  expect(await pessoas()).toBe(0);
  const outro = await convidar("x@exemplo.com");
  await cancelarConvite((await bancoDeLogin().convite.findUniqueOrThrow({ where: { email: "x@exemplo.com" } })).id);
  expect(await buscarConvite(outro)).toBeNull();
  expect(await buscarConvite("' OR 1=1 --")).toBeNull();
  expect(await criarConvite("nada")).toHaveProperty("erro");
});
test("o banco guarda só o hash do link", async () => {
  const token = await convidar("amigo@exemplo.com");
  expect(JSON.stringify(await bancoDeLogin().convite.findMany())).not.toContain(token);
});
test("senha não existe, e pedido de outro site é recusado", async () => {
  const novo = await chamar("/sign-up/email", "", { email: "x@exemplo.com", password: "12345678901", name: "X" });
  expect(novo.ok).toBe(false);
  const { cookie } = await entrarComGoogle("admin@exemplo.com");
  expect((await chamar("/sign-out", cookie, {}, "https://site-malicioso.example")).status).toBe(403);
  expect((await chamar("/get-session", cookie)).ok).toBe(true);
});
test("tentativas de login têm limite", async () => {
  const pedir = () => chamar("/sign-in/social", "", { provider: "google", callbackURL: "/" });
  const status: number[] = [];
  for (let i = 0; i < 12; i++) status.push((await pedir()).status);
  expect(status.slice(0, 10).every((s) => s === 200)).toBe(true);
  expect(status.at(-1)).toBe(429);
});
