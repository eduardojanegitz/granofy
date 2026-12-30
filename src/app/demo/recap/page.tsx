import type { Metadata } from "next";
import { Recap } from "./Recap";
export const metadata: Metadata = { title: "Retrospectiva de novembro" };
export default function InvitesPage() { return <Recap />; }
