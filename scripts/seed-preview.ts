/**
 * Creates the tables and mock data of the online preview, once.
 * Settings are read from `.data/preview.env` (never committed). It stops if the database holds anything.
 *
 *   npx tsx scripts/seed-preview.ts
 */
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { parse } from "dotenv";
import ws from "ws";
import { assertPreviewDatabase } from "../src/lib/database-url";
import { schemaSql } from "./local-db";
import { ADMIN, CLIENTS, DRIVERS, type DemoPasswords } from "./seed/data";

const SETTINGS = ".data/preview.env";
const ACCOUNTS = ".data/comptes-apercu.txt";

const say = (message: string) => process.stdout.write(`[apercu] ${message}\n`);
const newPassword = () => randomBytes(9).toString("base64url");

async function createTables(url: string): Promise<void> {
  neonConfig.webSocketConstructor = ws;
  const pool = new Pool({ connectionString: url });
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS found FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
    if (rows[0].found > 0) throw new Error("Refusé : cette base contient déjà des tables. Il faut une base vide.");
    await pool.query(schemaSql());
  } finally {
    await pool.end();
  }
}

function saveAccounts(passwords: DemoPasswords): void {
  const lines = [`${ADMIN.email}  ${passwords.admin}`, ...[...CLIENTS, ...DRIVERS].map(({ email }) => `${email}  ${passwords.demo}`)];
  writeFileSync(ACCOUNTS, `${lines.join("\n")}\n`);
}

async function main(): Promise<void> {
  const settings = parse(readFileSync(SETTINGS));
  const current = parse(readFileSync(".env"));
  const url = assertPreviewDatabase(settings.DATABASE_URL, [current.DATABASE_URL, current.DIRECT_URL]);
  if (!settings.BLOB_READ_WRITE_TOKEN) throw new Error(`BLOB_READ_WRITE_TOKEN manque dans ${SETTINGS}.`);
  Object.assign(process.env, { DATABASE_URL: url, BLOB_READ_WRITE_TOKEN: settings.BLOB_READ_WRITE_TOKEN });

  say("Création des tables…");
  await createTables(url);

  const passwords: DemoPasswords = { demo: newPassword(), admin: newPassword() };
  saveAccounts(passwords);
  const [{ prisma }, { put }, { seedDemo }] = await Promise.all([import("../src/lib/prisma"), import("@vercel/blob"), import("./seed")]);
  say("Création des données de démonstration…");
  await seedDemo(prisma, {
    passwords,
    save: async (name, bytes) => {
      await put(`documents/${name}`, Buffer.from(bytes), { access: "private", contentType: "image/png" });
      return `blob:${name}`;
    },
  });
  await prisma.$disconnect();
  say(`Terminé. Comptes : ${ACCOUNTS}`);
}

main().catch((error: unknown) => {
  process.stderr.write(`[apercu] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
