import "server-only";
import { bancoDeLogin, comoUsuario } from "./banco";

export const lerPreferencia = (userId: string) =>
  comoUsuario(userId, async (tx) => ({ valoresOcultos: (await tx.preferencia.findUnique({ where: { userId } }))?.valoresOcultos ?? false }));
export const salvarPreferencia = (userId: string, valoresOcultos: boolean) =>
  comoUsuario(userId, (tx) => tx.preferencia.upsert({ where: { userId }, create: { userId, valoresOcultos }, update: { valoresOcultos } }));

/** Tudo o que existe sobre a pessoa. Chaves públicas e tokens de sessão ficam de fora. */
export async function exportarTudo(userId: string) {
  const db = bancoDeLogin();
  const [perfil, passkeys, sessoes, preferencia] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, createdAt: true } }),
    db.passkey.findMany({ where: { userId }, select: { name: true, createdAt: true } }),
    db.session.findMany({ where: { userId }, select: { createdAt: true, expiresAt: true, userAgent: true } }),
    comoUsuario(userId, (tx) => tx.preferencia.findUnique({ where: { userId }, select: { valoresOcultos: true, atualizadoEm: true } })),
  ]);
  const convite = await db.convite.findUnique({ where: { email: perfil.email }, select: { aceitoEm: true, versaoAviso: true, usadoEm: true } });
  return { geradoEm: new Date(), perfil, convite, preferencia, passkeys, sessoes };
}
/** Apaga a pessoa e, em cascata, sessões, passkeys e dados. O convite também some. */
export async function apagarPessoa(userId: string) {
  await bancoDeLogin().$transaction(async (tx) => {
    const u = await tx.user.delete({ where: { id: userId }, select: { email: true } });
    await tx.convite.deleteMany({ where: { email: u.email } });
  });
}
