/**
 * Prepares the online preview database: tables and mock data, then drivers' documents.
 * Settings come from `.env.local` (`neon deploy` writes it). The live database of `.env` is refused.
 * Safe to run again: a database that already has tables is never recreated or filled.
 *
 *   npx tsx scripts/seed-preview.ts
 */
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { neonConfig, Pool } from "@neondatabase/serverless";
import type { PrismaClient } from "@prisma/client";
import { parse } from "dotenv";
import ws from "ws";
import { assertPreviewDatabase } from "../src/lib/database-url";
import { schemaSql } from "./local-db";
import { ADMIN, CLIENTS, DRIVERS, type DemoPasswords } from "./seed/data";

const ACCOUNTS = ".data/comptes-apercu.txt";
const UPLOADS = ".data/preview-uploads";
const LOCAL_PREFIX = "local:";

const say = (message: string) => process.stdout.write(`[apercu] ${message}\n`);
const newPassword = () => randomBytes(9).toString("base64url");
const readEnv = (file: string) => (existsSync(file) ? parse(readFileSync(file)) : {});

/** Returns false, without changing anything, when the database already has tables. */
async function createTables(directUrl: string): Promise<boolean> {
  const pool = new Pool({ connectionString: directUrl });
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS found FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
    if (rows[0].found > 0) return false;
    await pool.query(schemaSql());
    return true;
  } finally {
    await pool.end();
  }
}

function saveAccounts(passwords: DemoPasswords): void {
  const lines = [`${ADMIN.email}  ${passwords.admin}`, ...[...CLIENTS, ...DRIVERS].map(({ email }) => `${email}  ${passwords.demo}`)];
  writeFileSync(ACCOUNTS, `${lines.join("\n")}\n`);
}

async function saveToDisk(name: string, bytes: Uint8Array): Promise<string> {
  mkdirSync(UPLOADS, { recursive: true });
  writeFileSync(path.join(UPLOADS, name), bytes);
  return `${LOCAL_PREFIX}${name}`;
}

/** Moves the mock documents from this computer to the private Blob store. */
async function publishDocuments(prisma: PrismaClient, token: string): Promise<number> {
  const { put } = await import("@vercel/blob");
  const documents = await prisma.document.findMany({ where: { url: { startsWith: LOCAL_PREFIX } } });
  for (const { id, url } of documents) {
    const name = url.slice(LOCAL_PREFIX.length);
    await put(`documents/${name}`, readFileSync(path.join(UPLOADS, name)), { access: "private", contentType: "image/png", allowOverwrite: true, token });
    await prisma.document.update({ where: { id }, data: { url: `blob:${name}` } });
  }
  return documents.length;
}

async function main(): Promise<void> {
  const [settings, live] = [readEnv(".env.local"), readEnv(".env")];
  const inUse = [live.DATABASE_URL, live.DIRECT_URL];
  const url = assertPreviewDatabase(settings.DATABASE_URL, inUse);
  const directUrl = assertPreviewDatabase(settings.DATABASE_URL_UNPOOLED ?? url, inUse);
  neonConfig.webSocketConstructor = ws;
  process.env.DATABASE_URL = url;

  const isNew = await createTables(directUrl);
  const [{ prisma }, { seedDemo }] = await Promise.all([import("../src/lib/prisma"), import("./seed")]);
  if (isNew) {
    say("Tables créées. Création des données de démonstration…");
    const passwords: DemoPasswords = { demo: newPassword(), admin: newPassword() };
    saveAccounts(passwords);
    await seedDemo(prisma, { passwords, save: saveToDisk });
    say(`Comptes : ${ACCOUNTS}`);
  } else say("La base contient déjà des tables : rien n'a été recréé.");

  if (settings.BLOB_READ_WRITE_TOKEN) say(`${await publishDocuments(prisma, settings.BLOB_READ_WRITE_TOKEN)} document(s) envoyé(s) dans l'espace privé.`);
  else say("Documents gardés sur ce PC : BLOB_READ_WRITE_TOKEN manque dans .env.local.");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  process.stderr.write(`[apercu] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
