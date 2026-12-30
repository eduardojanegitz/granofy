"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { deleteUser, savePreferences } from "@/server/user-data";
import { requireUser } from "@/server/session";

export async function setHideAmounts(value: boolean) {
  const u = await requireUser();
  if (typeof value !== "boolean") throw new Error("Valor inválido");
  await savePreferences(u.id, value);
}
export async function deleteAccount(confirmation: string): Promise<{ error: string } | void> {
  const u = await requireUser();
  if (String(confirmation).trim().toLowerCase() !== "apagar") return { error: "Escreva apagar para confirmar." };
  await auth().api.signOut({ headers: await headers() }).catch(() => undefined);
  await deleteUser(u.id);
  redirect("/login?notice=deleted");
}
