import type { Metadata } from "next";
import { listInvites } from "@/server/invites";
import { requireAdmin } from "@/server/session";
import { Invites } from "./Invites";

export const metadata: Metadata = { title: "Convites" };

export default async function InvitesPage() {
  await requireAdmin();
  const now = new Date();
  const list = (await listInvites()).map((c) => ({
    id: c.id, email: c.email, used: !!c.usedAt,
    status: c.usedAt ? "Já entrou" : c.expiresAt <= now ? "Vencido" : c.acceptedAt ? "Aceitou o aviso, ainda não entrou" : "Esperando abrir o link",
  }));
  return <Invites list={list} />;
}
