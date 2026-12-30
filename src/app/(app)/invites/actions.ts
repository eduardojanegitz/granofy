"use server";
import { revalidatePath } from "next/cache";
import { getEnv } from "@/server/env";
import { cancelInvite, createInvite } from "@/server/invites";
import { requireAdmin } from "@/server/session";

export async function invite(email: string): Promise<{ link: string; email: string } | { error: string }> {
  await requireAdmin();
  const r = await createInvite(String(email));
  if ("error" in r) return r;
  revalidatePath("/invites");
  return { email: r.email, link: new URL(`/invite/${r.token}`, getEnv().BETTER_AUTH_URL).toString() };
}
export async function cancel(id: string) {
  await requireAdmin();
  await cancelInvite(String(id));
  revalidatePath("/invites");
}
