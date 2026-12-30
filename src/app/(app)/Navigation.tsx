"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/ui/Icon";

export function Navigation({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  const items = [{ href: "/", name: "Início", icon: "home" }, { href: "/account", name: "Conta", icon: "settings" }, ...(admin ? [{ href: "/invites", name: "Convites", icon: "paw" }] : [])];
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-night px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0 lg:p-0">
      {items.map((r) => (
        <Link key={r.href} href={r.href} aria-current={pathname === r.href ? "page" : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-semibold text-mist aria-[current]:text-cream lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-3 lg:text-base lg:aria-[current]:bg-raised">
          <Icon name={r.icon} />{r.name}
        </Link>
      ))}
    </nav>
  );
}
