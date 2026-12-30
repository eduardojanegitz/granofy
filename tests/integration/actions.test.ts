import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { getAuthDb } from "@/server/db";
import { acceptInvite, createInvite } from "@/server/invites";
import { getPreferences } from "@/server/user-data";
import { signInWithGoogle, resetDb } from "../helpers";

let cookie = "";
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie, origin: "http://localhost:3210" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const invites = await import("@/app/(app)/invites/actions");
const account = await import("@/app/(app)/account/actions");
const exportRoute = await import("@/app/api/export/route");

const digest = (p: Promise<unknown>) => p.then(() => "passou", (e: { digest?: string }) => e.digest ?? String(e));
let admin = "", friend = "";
beforeEach(async () => {
  await resetDb();
  admin = (await signInWithGoogle("admin@exemplo.com")).cookie;
  const r = await createInvite("amigo@exemplo.com");
  if ("error" in r) throw new Error(r.error);
  await acceptInvite(r.token);
  friend = (await signInWithGoogle("amigo@exemplo.com")).cookie;
});
test("chamando a ação direto, só o administrador convida e cancela", async () => {
  cookie = admin;
  expect(await invites.invite("x@exemplo.com")).toHaveProperty("link");
  const target = await getAuthDb().invite.findUniqueOrThrow({ where: { email: "x@exemplo.com" } });
  cookie = friend;
  expect(await digest(invites.invite("y@exemplo.com"))).toMatch(/404/);
  expect(await digest(invites.cancel(target.id))).toMatch(/404/);
  expect(await getAuthDb().invite.count({ where: { email: { in: ["x@exemplo.com", "y@exemplo.com"] } } })).toBe(1);
});
test("sem sessão, nenhuma ação roda", async () => {
  cookie = "";
  for (const p of [invites.invite("y@exemplo.com"), invites.cancel("x"), account.setHideAmounts(true), account.deleteAccount("apagar")]) expect(await digest(p)).toMatch(/NEXT_REDIRECT.*\/login/);
  expect((await exportRoute.GET()).status).toBe(401);
  expect(await getAuthDb().user.count()).toBe(2);
});
test("cada ação atinge só quem está na sessão", async () => {
  const [a, b] = await Promise.all(["admin@exemplo.com", "amigo@exemplo.com"].map((email) => getAuthDb().user.findUniqueOrThrow({ where: { email } })));
  cookie = friend;
  await account.setHideAmounts(true);
  expect([(await getPreferences(a!.id)).hideAmounts, (await getPreferences(b!.id)).hideAmounts]).toEqual([false, true]);
  const text = await (await exportRoute.GET()).text();
  expect(text).toContain("amigo@exemplo.com");
  expect(text).not.toContain("admin@exemplo.com");
  expect(await digest(account.deleteAccount("apagar"))).toMatch(/notice=deleted/);
  expect((await getAuthDb().user.findMany()).map((u) => u.email)).toEqual(["admin@exemplo.com"]);
});
test("toda rota nova é classificada: página, ação ou API esquecida quebra este teste", () => {
  const PUBLIC_ROUTES = [/^demo\//, /^login\//, /^invite\//, /^api\/auth\//];
  const files = readdirSync("src/app", { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/")).filter((f) => /(^|\/)(page\.tsx|route\.ts|actions\.ts)$/.test(f));
  expect(files.length).toBeGreaterThan(8);
  for (const f of files.filter((x) => !PUBLIC_ROUTES.some((r) => r.test(x)))) {
    const code = readFileSync(join("src/app", f), "utf8");
    if (f.endsWith("actions.ts")) {
      const actions = code.split(/export async function /).slice(1);
      for (const a of actions) expect(a.split("\n")[1], `${f}: ${a.slice(0, 20)}`).toMatch(/await require(User|Admin)\(\)/);
    } else expect(code, f).toMatch(/requireUser\(\)|requireAdmin\(\)|getCurrentSession\(\)/);
  }
});
