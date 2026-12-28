import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import ws from "ws";
import { isLocalDatabase } from "./database-url";

const LOCAL_POOL_SIZE = 5;

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");

  if (isLocalDatabase(connectionString)) {
    return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: LOCAL_POOL_SIZE }) });
  }

  // Neon's driver talks over WebSocket on port 443 instead of raw Postgres TCP
  // (5432), which is blocked on many networks.
  neonConfig.webSocketConstructor = ws;
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
