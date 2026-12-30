import type { Metadata } from "next";
import { listarConvites } from "@/servidor/convites";
import { exigirAdmin } from "@/servidor/sessao";
import { Convites } from "./Convites";

export const metadata: Metadata = { title: "Convites" };

export default async function Pagina() {
  await exigirAdmin();
  const agora = new Date();
  const lista = (await listarConvites()).map((c) => ({
    id: c.id, email: c.email, usado: !!c.usadoEm,
    situacao: c.usadoEm ? "Já entrou" : c.expiraEm <= agora ? "Vencido" : c.aceitoEm ? "Aceitou o aviso, ainda não entrou" : "Esperando abrir o link",
  }));
  return <Convites lista={lista} />;
}
