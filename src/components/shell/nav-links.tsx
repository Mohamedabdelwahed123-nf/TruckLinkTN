"use client";

import {
  Banknote, FileCheck, LayoutDashboard, Package, Route, Search, Truck, UserCheck, UserRound, Users, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppRole } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface Item {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
}

const NAV: Readonly<Record<AppRole, readonly Item[]>> = {
  CLIENT: [
    { href: "/client/dashboard", label: "Réservations", icon: Package },
    { href: "/search", label: "Chercher", icon: Search },
    { href: "/client/profile", label: "Profil", icon: UserRound },
  ],
  DRIVER: [
    { href: "/driver/dashboard", label: "Accueil", icon: LayoutDashboard },
    { href: "/driver/trips", label: "Trajets", icon: Route },
    { href: "/driver/truck", label: "Camions", icon: Truck },
    { href: "/driver/documents", label: "Documents", icon: FileCheck },
    { href: "/driver/financials", label: "Finances", icon: Banknote },
  ],
  ADMIN: [
    { href: "/admin", label: "Aperçu", icon: LayoutDashboard },
    { href: "/admin/drivers", label: "Chauffeurs", icon: UserCheck },
    { href: "/admin/users", label: "Comptes", icon: Users },
    { href: "/admin/bookings", label: "Réservations", icon: Package },
    { href: "/admin/payments", label: "Paiements", icon: Banknote },
  ],
};

const isCurrent = (path: string, href: string) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));

export function SideNav({ role }: Readonly<{ role: AppRole }>) {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="flex flex-col gap-1">
      {NAV[role].map(({ href, label, icon: Icon }) => {
        const current = isCurrent(path, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-full px-4 text-sm transition-colors",
              current ? "bg-cream font-medium text-black" : "text-soft hover:bg-raised hover:text-cream",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBar({ role }: Readonly<{ role: AppRole }>) {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-lg">
        {NAV[role].map(({ href, label, icon: Icon }) => {
          const current = isCurrent(path, href);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn("flex min-h-15 flex-col items-center justify-center gap-1 text-[0.6875rem]", current ? "text-amber" : "text-soft")}
              >
                <Icon aria-hidden className="size-5" />
                <span className="max-w-full truncate px-0.5">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
