const LOCAL_HOSTS: readonly string[] = ["localhost", "127.0.0.1", "[::1]"];

export function isLocalDatabase(connectionString: string): boolean {
  try {
    return LOCAL_HOSTS.includes(new URL(connectionString).hostname);
  } catch {
    return false;
  }
}

/** Mock data must never reach a shared or production database. */
export function assertLocalDatabase(connectionString: string | undefined): string {
  if (!connectionString || !isLocalDatabase(connectionString)) {
    throw new Error("Refusé : les données de test ne vont que dans une base locale (localhost).");
  }
  return connectionString;
}

/** Neon gives one database two addresses, with and without "-pooler". Both count as the same place. */
function sameDatabase(first: string, second: string): boolean {
  const place = (value: string) => new URL(value).hostname.replace("-pooler.", ".").toLowerCase();
  return place(first) === place(second);
}

/** Demo data goes online only to a database that is neither local nor the one already in use. */
export function assertPreviewDatabase(connectionString: string | undefined, inUse: readonly (string | undefined)[]): string {
  if (!connectionString || !URL.canParse(connectionString)) throw new Error("Refusé : indiquez l'adresse de la base d'aperçu.");
  if (isLocalDatabase(connectionString)) throw new Error("Refusé : cette base est locale. Utilisez npm run dev.");
  if (inUse.some((url) => url && URL.canParse(url) && sameDatabase(url, connectionString))) {
    throw new Error("Refusé : c'est la base du site en ligne. L'aperçu doit avoir la sienne.");
  }
  return connectionString;
}
