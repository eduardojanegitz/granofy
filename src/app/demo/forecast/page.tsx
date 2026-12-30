import type { Metadata } from "next";
import { Forecast } from "./Forecast";
export const metadata: Metadata = { title: "Previsão" };
export default function InvitesPage() { return <Forecast />; }
