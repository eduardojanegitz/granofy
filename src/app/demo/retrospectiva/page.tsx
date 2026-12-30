import type { Metadata } from "next";
import { Retrospectiva } from "./Retrospectiva";
export const metadata: Metadata = { title: "Retrospectiva de novembro" };
export default function Pagina() { return <Retrospectiva />; }
