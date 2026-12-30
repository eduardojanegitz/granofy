"use server";
import { aceitarConvite } from "@/servidor/convites";
export async function aceitar(token: string): Promise<boolean> {
  return typeof token === "string" && aceitarConvite(token);
}
