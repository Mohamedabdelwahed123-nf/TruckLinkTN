const STORED = /^(local|blob):([0-9a-f-]{36}\.(?:png|jpg|webp|pdf))$/;

export interface StoredFile {
  readonly place: "local" | "blob";
  readonly name: string;
}

/** Only names this application generated are accepted, so an address can never point elsewhere. */
export function parseStoredFile(url: string): StoredFile | null {
  const match = STORED.exec(url);
  return match && { place: match[1] === "blob" ? "blob" : "local", name: match[2] };
}

export const isStoredFile = (url: string): boolean => parseStoredFile(url) !== null;
