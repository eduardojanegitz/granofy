"use server";
import { acceptInvite } from "@/server/invites";
export async function accept(token: string): Promise<boolean> {
  return typeof token === "string" && acceptInvite(token);
}
