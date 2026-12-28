import Link from "next/link";
import { Logo } from "./logo";

const LINKS = [
  { href: "/search", label: "Trouver un camion" },
  { href: "/auth/register?role=DRIVER", label: "Devenir chauffeur" },
  { href: "/about", label: "Comment ça marche" },
  { href: "/terms", label: "Conditions" },
  { href: "/privacy", label: "Confidentialité" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 py-8 sm:px-8">
        <Logo />
        <nav aria-label="Pied de page" className="flex flex-wrap gap-x-6 text-sm text-soft">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="flex min-h-11 items-center transition-colors hover:text-cream">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
