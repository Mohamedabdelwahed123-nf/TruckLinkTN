import Link from "next/link";
import { initials } from "@/lib/format";
import type { CurrentUser } from "@/server/session";
import { Logo } from "./logo";
import { SideNav, TabBar } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

const PROFILE: Readonly<Record<CurrentUser["role"], string | null>> = {
  CLIENT: "/client/profile",
  DRIVER: "/driver/profile",
  ADMIN: null,
};

function Identity({ user }: Readonly<{ user: CurrentUser }>) {
  const href = PROFILE[user.role];
  const content = (
    <>
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-raised text-sm font-medium text-amber">
        {initials(user.name)}
      </span>
      <span className="min-w-0 truncate text-sm max-lg:sr-only">{user.name}</span>
    </>
  );
  const style = "flex min-h-11 min-w-0 items-center gap-3";
  return href ? (
    <Link href={href} className={style}>
      {content}
      <span className="sr-only">, mon profil</span>
    </Link>
  ) : (
    <p className={style}>{content}</p>
  );
}

/** Signed-in frame: sidebar on large screens, tab bar within thumb reach on phones. */
export function AppShell({ user, children }: Readonly<{ user: CurrentUser; children: React.ReactNode }>) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:gap-8 lg:border-b-0 lg:border-r lg:p-5">
        <Logo />
        <div className="hidden lg:block">
          <SideNav role={user.role} />
        </div>
        <div className="flex items-center gap-1 lg:mt-auto lg:flex-col lg:items-start lg:gap-2">
          <Identity user={user} />
          <SignOutButton />
        </div>
      </header>
      <main id="contenu" className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-8 sm:px-8 lg:pb-16 lg:pt-12">
        {children}
      </main>
      <TabBar role={user.role} />
    </div>
  );
}
