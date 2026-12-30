import type { Metadata } from "next";
import { Transactions } from "./Transactions";
export const metadata: Metadata = { title: "Transações" };
export default async function InvitesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return <Transactions initial={(await searchParams).view === "review" ? "review" : "all"} />;
}
