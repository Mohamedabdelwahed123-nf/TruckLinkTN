import "server-only";
import { randomUUID } from "node:crypto";
import { DocumentType } from "@prisma/client";
import { AppError } from "@/core/domain/errors";
import { prisma } from "@/lib/prisma";
import { parseStoredFile } from "@/lib/stored-file";
import { assertRole, type Actor } from "../actor";
import { readStoredFile, removeStoredFile, saveFile } from "../document-storage";

export const DOCUMENT_TYPES = Object.values(DocumentType);
/** Vercel refuses requests above 4.5 MB. */
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

const FORMATS = [
  { extension: "png", contentType: "image/png", offset: 0, magic: [0x89, 0x50, 0x4e, 0x47] },
  { extension: "jpg", contentType: "image/jpeg", offset: 0, magic: [0xff, 0xd8, 0xff] },
  { extension: "webp", contentType: "image/webp", offset: 8, magic: [0x57, 0x45, 0x42, 0x50] },
  { extension: "pdf", contentType: "application/pdf", offset: 0, magic: [0x25, 0x50, 0x44, 0x46] },
] as const;

const notFound = () => new AppError("NOT_FOUND", "Document introuvable.");

export async function submitDocument(
  actor: Actor,
  { type, bytes }: { type: DocumentType; bytes: Uint8Array },
): Promise<{ id: string }> {
  assertRole(actor, "DRIVER");
  if (!DOCUMENT_TYPES.includes(type)) throw new AppError("INVALID", "Type de document inconnu.");
  if (bytes.length > MAX_DOCUMENT_BYTES) throw new AppError("INVALID", "Le fichier dépasse 4 Mo.");
  const format = FORMATS.find(({ magic, offset }) => magic.every((byte, i) => bytes[offset + i] === byte));
  if (!format) throw new AppError("INVALID", "Format non accepté : envoyez une image JPG, PNG, WebP ou un PDF.");

  const driver = await prisma.driverProfile.upsert({ where: { userId: actor.id }, update: {}, create: { userId: actor.id } });
  const previous = await prisma.document.findMany({ where: { driverId: driver.id, type } });
  if (previous.some(({ status }) => status === "VALID")) {
    throw new AppError("CONFLICT", "Ce document est déjà validé. Contactez notre équipe pour le remplacer.");
  }

  const url = await saveFile(`${randomUUID()}.${format.extension}`, bytes, format.contentType);

  const [, document] = await prisma.$transaction([
    prisma.document.deleteMany({ where: { id: { in: previous.map((doc) => doc.id) } } }),
    prisma.document.create({ data: { driverId: driver.id, type, url }, select: { id: true } }),
    // A new document always goes past the admin before the driver can publish again.
    prisma.driverProfile.update({ where: { id: driver.id }, data: { isVerified: false } }),
  ]);
  await Promise.all(previous.map((doc) => removeStoredFile(doc.url)));
  return document;
}

export async function readDocument(actor: Actor, id: string): Promise<{ bytes: Uint8Array; contentType: string }> {
  const document = await prisma.document.findFirst({
    where: { id, ...(actor.role === "ADMIN" ? {} : { driver: { userId: actor.id } }) },
  });
  const extension = document && parseStoredFile(document.url)?.name.split(".").at(-1);
  const format = FORMATS.find((item) => item.extension === extension);
  const bytes = document && format ? await readStoredFile(document.url) : null;
  if (!bytes || !format) throw notFound();
  return { bytes, contentType: format.contentType };
}
