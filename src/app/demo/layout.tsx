import type { ReactNode } from "react";
import { StoreProvider } from "@/state/store";
import { getPreferences } from "@/server/user-data";
import { getCurrentSession } from "@/server/session";
import { AppShell } from "@/ui/AppShell";

/** Público, com dados fictícios. Se houver sessão, respeita a preferência de valores ocultos. */
export default async function DemoLayout({ children }: { children: ReactNode }) {
  const s = await getCurrentSession();
  const hidden = s ? (await getPreferences(s.user.id)).hideAmounts : false;
  return <StoreProvider initialHidden={hidden}><AppShell>{children}</AppShell></StoreProvider>;
}
