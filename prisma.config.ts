import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Same order as Next.js: `.env.local` wins over `.env`.
config({ path: [".env.local", ".env"], quiet: true });

// Used by the Prisma CLI only: Neon needs its direct address for schema changes. The application connects through src/lib/prisma.ts.
export default defineConfig({
  schema: "src/infrastructure/database/prisma/schema.prisma",
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL },
});
