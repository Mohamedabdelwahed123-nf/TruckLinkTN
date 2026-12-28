import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { parseStoredFile } from "@/lib/stored-file";

/**
 * Identity papers never go in `public/`: they are only served by the checked route.
 * On Vercel they live in a private Blob store, since its disk is not kept. Elsewhere, on disk.
 */
const usesBlob = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const blobPath = (name: string) => `documents/${name}`;

const uploadDir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? ".data/uploads");
/** Known only at run time, so the build must not try to bundle these files. */
const diskPath = (name: string) => path.join(/* turbopackIgnore: true */ uploadDir(), name);

/** Returns the address to keep in the database. */
export async function saveFile(name: string, bytes: Uint8Array, contentType: string): Promise<string> {
  if (usesBlob()) {
    await put(blobPath(name), Buffer.from(bytes), { access: "private", contentType });
    return `blob:${name}`;
  }
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(diskPath(name), bytes);
  return `local:${name}`;
}

/** Null when the file does not exist. */
export async function readStoredFile(url: string): Promise<Uint8Array | null> {
  const file = parseStoredFile(url);
  if (!file) return null;
  if (file.place === "blob") {
    const result = await get(blobPath(file.name), { access: "private" });
    return result?.stream ? new Uint8Array(await new Response(result.stream).arrayBuffer()) : null;
  }
  return readFile(/* turbopackIgnore: true */ diskPath(file.name)).catch(() => null);
}

export async function removeStoredFile(url: string): Promise<void> {
  const file = parseStoredFile(url);
  if (!file) return;
  if (file.place === "blob") await del(blobPath(file.name));
  else await rm(diskPath(file.name), { force: true });
}
