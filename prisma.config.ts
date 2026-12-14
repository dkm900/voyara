// Prisma configuration (Prisma ORM 7)
//
// Prisma 7 auto-loads `prisma.config.ts` from the project root (the old
// `prisma7.config.ts` name was NOT auto-discovered — it had to be passed
// with `--config`).
//
//  • `migrate` commands connect through DIRECT_URL (Supabase session mode,
//    port 5432) — migrations must never run through the transaction pooler.
//  • The application runtime uses DATABASE_URL (Supavisor pooler, port 6543)
//    via @prisma/adapter-pg; that connection lives in src/lib/db.ts.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
