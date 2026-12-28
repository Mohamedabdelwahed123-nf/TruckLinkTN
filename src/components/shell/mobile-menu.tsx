"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SITE_LINKS } from "./site-links";

export function MobileMenu({ signedIn }: Readonly<{ signedIn: boolean }>) {
  const [open, setOpen] = useState(false);
  const links = signedIn ? SITE_LINKS : [...SITE_LINKS, { href: "/auth/login", label: "Se connecter" }];
  const Icon = open ? X : Menu;

  return (
    <div className="md:hidden" onKeyDown={(event) => event.key === "Escape" && setOpen(false)}>
      <button type="button" aria-expanded={open} aria-controls="menu-mobile" onClick={() => setOpen(!open)} className="grid size-11 place-items-center">
        <Icon aria-hidden />
        <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
      </button>
      {open && (
        <nav id="menu-mobile" aria-label="Menu" className="absolute inset-x-0 top-full border-b bg-night px-4 pb-6 pt-2">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-14 items-center border-b text-xl">
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
