import type { Metadata } from "next";
import { Previsao } from "./Previsao";
export const metadata: Metadata = { title: "Previsão" };
export default function Pagina() { return <Previsao />; }
