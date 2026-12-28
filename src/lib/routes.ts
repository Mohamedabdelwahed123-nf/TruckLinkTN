export type AppRole = "CLIENT" | "DRIVER" | "ADMIN";

const HOME: Readonly<Record<AppRole, string>> = {
  CLIENT: "/client/dashboard",
  DRIVER: "/driver/dashboard",
  ADMIN: "/admin",
};

export const homeFor = (role: AppRole): string => HOME[role];

const ORIGIN = "http://truckgo.internal";

/**
 * Only accepts paths inside the site, so a login link cannot send people elsewhere.
 * The address is parsed the way a browser does, which drops tabs and line breaks.
 */
export function safeReturnPath(value: string | undefined): string | null {
  if (!value?.startsWith("/") || !URL.canParse(value, ORIGIN)) return null;
  const { origin, pathname, search } = new URL(value, ORIGIN);
  if (origin !== ORIGIN || pathname.startsWith("//") || pathname.startsWith("/auth/")) return null;
  return pathname + search;
}
