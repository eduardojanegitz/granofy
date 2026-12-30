import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ambiente } from "./ambiente";

const chave = () => Buffer.from(ambiente().CHAVE_CAMPOS, "base64");

/** AES-256-GCM. `contexto` amarra o texto ao dono e ao campo: copiado para outra linha, não abre. */
export function cifrar(texto: string, contexto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  c.setAAD(Buffer.from(contexto));
  const corpo = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return `v1.${Buffer.concat([iv, c.getAuthTag(), corpo]).toString("base64url")}`;
}
export function decifrar(cifrado: string, contexto: string): string {
  if (!cifrado.startsWith("v1.")) throw new Error("Formato cifrado desconhecido");
  const b = Buffer.from(cifrado.slice(3), "base64url");
  if (b.length < 28) throw new Error("Texto cifrado incompleto");
  const d = createDecipheriv("aes-256-gcm", chave(), b.subarray(0, 12), { authTagLength: 16 });
  d.setAAD(Buffer.from(contexto));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
