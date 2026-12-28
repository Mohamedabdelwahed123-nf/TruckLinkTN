import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const SCHEMA = "src/infrastructure/database/prisma/schema.prisma";
const HOST = "127.0.0.1";
const MAX_CONNECTIONS = 20;

export interface LocalDatabase {
  readonly url: string;
  readonly isNew: boolean;
  stop(): Promise<void>;
}

/** Turns the Prisma schema into SQL without connecting to any database. */
export function schemaSql(): string {
  const prismaCli = path.resolve("node_modules/prisma/build/index.js");
  return execFileSync(
    process.execPath,
    [prismaCli, "migrate", "diff", "--from-empty", "--to-schema", SCHEMA, "--script"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

/** Starts an embedded Postgres with PostGIS. Without `dataDir` it lives in memory. */
export async function startLocalDatabase(options: { port: number; dataDir?: string }): Promise<LocalDatabase> {
  if (options.dataDir) mkdirSync(path.dirname(options.dataDir), { recursive: true });
  const db = await PGlite.create({ dataDir: options.dataDir, extensions: { postgis } });

  const { rows } = await db.query<{ found: string | null }>(`SELECT to_regclass('public."User"')::text AS found`);
  const isNew = rows[0]?.found == null;
  if (isNew) await db.exec(schemaSql());

  const server = new PGLiteSocketServer({ db, host: HOST, port: options.port, maxConnections: MAX_CONNECTIONS });
  await server.start();

  return {
    url: `postgresql://postgres:postgres@${HOST}:${options.port}/postgres?sslmode=disable`,
    isNew,
    async stop() {
      await server.stop();
      await db.close();
    },
  };
}
