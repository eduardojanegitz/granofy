import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { getEnv } from "./env";

const key = () => Buffer.from(getEnv().FIELD_ENCRYPTION_KEY, "base64");

/** AES-256-GCM. `context` amarra o texto ao dono e ao campo: copiado para outra linha, não abre. */
export function encrypt(text: string, context: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1.${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url")}`;
}
export function decrypt(encrypted: string, context: string): string {
  if (!encrypted.startsWith("v1.")) throw new Error("Formato cifrado desconhecido");
  const b = Buffer.from(encrypted.slice(3), "base64url");
  if (b.length < 28) throw new Error("Texto cifrado incompleto");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12), { authTagLength: 16 });
  d.setAAD(Buffer.from(context));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
