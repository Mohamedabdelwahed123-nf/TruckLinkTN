import "dotenv/config";
import { defineConfig } from "prisma/config";

// Used by the Prisma CLI only. The application connects through src/lib/prisma.ts.
export default defineConfig({
  schema: "src/infrastructure/database/prisma/schema.prisma",
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL },
});
