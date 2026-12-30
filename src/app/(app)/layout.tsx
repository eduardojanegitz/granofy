import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { isAdmin, requireUser } from "@/server/session";
import { Navigation } from "./Navigation";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const u = await requireUser();
  return (
    <div className="mx-auto max-w-[1360px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-cream focus:p-3 focus:text-night">Ir para o conteúdo</a>
      <header className="flex items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:p-6">
        <p className="font-display text-2xl font-extrabold tracking-tighter lg:mb-6 lg:px-3 lg:text-3xl">{brand.name}</p>
        <Navigation admin={isAdmin(u.email)} />
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 px-4 pb-32 pt-6 outline-none sm:px-6 lg:px-10 lg:pb-16">{children}</main>
    </div>
  );
}
