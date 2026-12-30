import "server-only";
import { getAuthDb, withUser } from "./db";

export const getPreferences = (userId: string) =>
  withUser(userId, async (tx) => ({ hideAmounts: (await tx.preference.findUnique({ where: { userId } }))?.hideAmounts ?? false }));
export const savePreferences = (userId: string, hideAmounts: boolean) =>
  withUser(userId, (tx) => tx.preference.upsert({ where: { userId }, create: { userId, hideAmounts }, update: { hideAmounts } }));

/** Tudo o que existe sobre a pessoa. Chaves públicas e tokens de sessão ficam de fora. */
export async function exportUserData(userId: string) {
  const db = getAuthDb();
  const [profile, passkeys, sessions, preference] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, createdAt: true } }),
    db.passkey.findMany({ where: { userId }, select: { name: true, createdAt: true } }),
    db.session.findMany({ where: { userId }, select: { createdAt: true, expiresAt: true, userAgent: true } }),
    withUser(userId, (tx) => tx.preference.findUnique({ where: { userId }, select: { hideAmounts: true, updatedAt: true } })),
  ]);
  const invite = await db.invite.findUnique({ where: { email: profile.email }, select: { acceptedAt: true, noticeVersion: true, usedAt: true } });
  return { generatedAt: new Date(), profile, invite, preference, passkeys, sessions };
}
/** Apaga a pessoa e, em cascata, sessões, passkeys e dados. O convite também some. */
export async function deleteUser(userId: string) {
  await getAuthDb().$transaction(async (tx) => {
    const u = await tx.user.delete({ where: { id: userId }, select: { email: true } });
    await tx.invite.deleteMany({ where: { email: u.email } });
  });
}
