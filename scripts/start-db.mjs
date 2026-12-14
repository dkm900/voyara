/**
 * Boots a local PostgreSQL server (embedded, no system install required).
 * Used for local development when a system PostgreSQL is not available.
 *
 *   node scripts/start-db.mjs
 *
 * Data lives in ./var/pgdata. The server listens on 127.0.0.1:5433.
 */
import EmbeddedPostgres from "embedded-postgres";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const databaseDir = resolve(root, "var/pgdata");

const PORT = Number(process.env.PG_PORT || 5433);
const USER = process.env.PG_USER || "voyara";
const PASSWORD = process.env.PG_PASSWORD || "voyara_dev";
const DATABASE = process.env.PG_DATABASE || "voyara";

mkdirSync(dirname(databaseDir), { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir,
  user: USER,
  password: PASSWORD,
  port: PORT,
  persistent: true,
  onLog: (log) => console.log(`[postgres] ${log}`),
  onError: (err) => console.error(`[postgres] ${err}`),
});

async function main() {
  const alreadyExists = existsSync(resolve(databaseDir, "PG_VERSION"));
  if (!alreadyExists) {
    console.log("[postgres] initialising cluster…");
    await pg.initialise();
  }
  console.log("[postgres] starting…");
  await pg.start();

  try {
    await pg.createDatabase(DATABASE);
    console.log(`[postgres] created database "${DATABASE}"`);
  } catch {
    // database already exists — fine
  }

  console.log(
    `[postgres] ready → postgresql://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${DATABASE}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    try {
      await pg.stop();
    } finally {
      process.exit(0);
    }
  });
}
