import type { Metadata } from "next";
import { Transacoes } from "./Transacoes";
export const metadata: Metadata = { title: "Transações" };
export default async function Pagina({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  return <Transacoes inicial={(await searchParams).ver === "revisar" ? "revisar" : "todas"} />;
}
