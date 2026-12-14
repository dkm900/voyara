import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env";

const globalForPrisma = globalThis as unknown as {
  prismaClient?: PrismaClient;
};

/**
 * TLS is required for hosted Postgres (Supabase) but the connection must
 * stay plain for a local development server on localhost. Enable SSL only
 * for non-local hosts so both environments work from the same code.
 */
function sslConfig() {
  try {
    const host = new URL(env.databaseUrl).hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1";
    return isLocal ? undefined : { rejectUnauthorized: false };
  } catch {
    return undefined;
  }
}

function createClient(): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: env.databaseUrl,
    // Small pool per serverless instance — Supabase's free tier (and the
    // pooler) penalise large per-instance pools.
    max: 4,
    ssl: sslConfig(),
  });
  return new PrismaClient({ adapter });
}

/**
 * Shared Prisma client.
 *
 * The proxy defers client creation until the first database call, so merely
 * importing this module (e.g. during `next build` page-data collection) never
 * requires DATABASE_URL to be present. The instance is cached on globalThis
 * so hot reloads (dev) and repeated invocations inside one serverless
 * instance reuse a single connection pool.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    if (!globalForPrisma.prismaClient) {
      globalForPrisma.prismaClient = createClient();
    }
    const client = globalForPrisma.prismaClient;
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(client) : value;
  },
});
