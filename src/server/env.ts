import "server-only";
import { z } from "zod";

const schema = z.object({
  // O dono do banco ignora o RLS. Com ele, o app se recusa a abrir.
  DATABASE_URL: z.string().refine((s) => { try { return new URL(s).username === "granofy_app"; } catch { return false; } }, "precisa usar o papel granofy_app"),
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  FIELD_ENCRYPTION_KEY: z.string().refine((s) => Buffer.from(s, "base64").length === 32, "precisa ter 32 bytes em base64"),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ADMIN_EMAIL: z.email().transform((s) => s.toLowerCase()),
});
let cache: z.infer<typeof schema> | undefined;
/** Lido no primeiro uso, para a build não exigir segredos. O erro cita só o nome da variável. */
export function getEnv() {
  if (cache) return cache;
  const r = schema.safeParse(process.env);
  if (!r.success) throw new Error(`Configuração inválida: ${[...new Set(r.error.issues.map((i) => i.path.join(".")))].join(", ")}`);
  return (cache = r.data);
}
