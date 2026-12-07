import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const databaseDir = resolve(".pgdata");
const DB_NAME = "habitforge";
const PORT = 5432;

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: PORT,
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (msg) => console.log(`[pg] ${msg}`),
  onError: (msg) => console.error(`[pg:err] ${msg}`),
});

const fresh = !existsSync(resolve(databaseDir, "PG_VERSION"));
if (fresh) {
  console.log("Initialisation du cluster PostgreSQL...");
  await pg.initialise();
}

await pg.start();

try {
  await pg.createDatabase(DB_NAME);
  console.log(`Base "${DB_NAME}" creee.`);
} catch {
  console.log(`Base "${DB_NAME}" existe deja.`);
}

console.log("EMBEDDED_POSTGRES_READY");

async function shutdown() {
  try {
    await pg.stop();
  } catch {
    /* ignore */
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
setInterval(() => {}, 1 << 30);
