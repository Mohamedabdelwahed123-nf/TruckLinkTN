import Link from "next/link";
import { homeFor } from "@/lib/routes";
import { getCurrentUser } from "@/server/session";
import { ButtonLink } from "../ui/button";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { SITE_LINKS } from "./site-links";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b bg-night/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-8 sm:px-8">
        <Logo />
        <nav aria-label="Navigation principale" className="hidden gap-6 text-sm text-soft md:flex">
          {SITE_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="transition-colors hover:text-cream">
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <ButtonLink href={homeFor(user.role)}>Mon espace</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/auth/login" variant="quiet" className="max-sm:hidden">
                Se connecter
              </ButtonLink>
              <ButtonLink href="/auth/register">S&apos;inscrire</ButtonLink>
            </>
          )}
          <MobileMenu signedIn={user !== null} />
        </div>
      </div>
    </header>
  );
}
