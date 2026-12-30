"use server";
import { revalidatePath } from "next/cache";
import { ambiente } from "@/servidor/ambiente";
import { cancelarConvite, criarConvite } from "@/servidor/convites";
import { exigirAdmin } from "@/servidor/sessao";

export async function convidar(email: string): Promise<{ link: string; email: string } | { erro: string }> {
  await exigirAdmin();
  const r = await criarConvite(String(email));
  if ("erro" in r) return r;
  revalidatePath("/convites");
  return { email: r.email, link: new URL(`/convite/${r.token}`, ambiente().BETTER_AUTH_URL).toString() };
}
export async function cancelar(id: string) {
  await exigirAdmin();
  await cancelarConvite(String(id));
  revalidatePath("/convites");
}
