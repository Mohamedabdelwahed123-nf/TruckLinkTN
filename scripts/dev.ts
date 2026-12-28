/**
 * Starts TruckGo for development: local Postgres, mock data, then Next.js.
 * The remote database from `.env` is never contacted.
 *
 *   npm run dev        start everything
 *   npm run db:reset   recreate the local database with fresh mock data
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { startLocalDatabase } from "./local-db";

const APP_PORT = Number(process.env.PORT ?? 3100);
const DB_PORT = Number(process.env.LOCAL_DB_PORT ?? 5544);
const DATA_DIR = path.resolve(process.env.LOCAL_DATA_DIR ?? ".data");
const DB_DIR = path.join(DATA_DIR, "postgres");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const SECRET_FILE = path.join(DATA_DIR, "auth-secret");

const say = (message: string) => process.stdout.write(`[truckgo] ${message}\n`);

function isPortBusy(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => resolve(Boolean(socket.destroy())));
    socket.once("error", () => resolve(false));
  });
}

async function saveToDisk(name: string, bytes: Uint8Array): Promise<string> {
  mkdirSync(UPLOAD_DIR, { recursive: true });
  writeFileSync(path.join(UPLOAD_DIR, name), bytes);
  return `local:${name}`;
}

function localSecret(): string {
  mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(SECRET_FILE)) writeFileSync(SECRET_FILE, randomBytes(32).toString("hex"));
  return readFileSync(SECRET_FILE, "utf8");
}

async function main(): Promise<void> {
  if (await isPortBusy(DB_PORT)) {
    throw new Error(`Le port ${DB_PORT} est déjà utilisé : TruckGo tourne sûrement déjà. Arrêtez-le puis recommencez.`);
  }
  if (process.argv.includes("--reset")) {
    rmSync(DB_DIR, { recursive: true, force: true });
    rmSync(UPLOAD_DIR, { recursive: true, force: true });
  }

  say("Démarrage de la base locale…");
  const database = await startLocalDatabase({ port: DB_PORT, dataDir: DB_DIR });

  // Set before anything reads the environment, so `.env` cannot point the app elsewhere.
  Object.assign(process.env, {
    DATABASE_URL: database.url,
    DIRECT_URL: database.url,
    DATABASE_URL_UNPOOLED: database.url,
    UPLOAD_DIR,
    BLOB_STORE_ID: "",
    BLOB_READ_WRITE_TOKEN: "",
    NEXTAUTH_SECRET: localSecret(),
    NEXTAUTH_URL: `http://localhost:${APP_PORT}`,
  });

  const [{ prisma }, seed] = await Promise.all([import("../src/lib/prisma"), import("./seed")]);
  if ((await prisma.user.count()) === 0) {
    say("Création des données de démonstration…");
    await seed.seedDatabase(prisma, { url: database.url, save: saveToDisk });
  }
  const openTrips = await prisma.trip.count({ where: { status: "AVAILABLE", departureDate: { gt: new Date() } } });
  if (openTrips === 0) await seed.seedOpenTrips(prisma);
  await prisma.$disconnect();
  say("Base prête. Comptes de test : docs/COMPTES.md");

  if (process.argv.includes("--db-only")) {
    await database.stop();
    return;
  }

  const command = process.argv.includes("--start") ? "start" : "dev";
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", command, "-p", String(APP_PORT)], { stdio: "inherit" });
  const shutdown = () => next.kill();
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  next.once("exit", async (code) => {
    await database.stop();
    process.exit(code ?? 0);
  });
}

main().catch((error: unknown) => {
  process.stderr.write(`[truckgo] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
