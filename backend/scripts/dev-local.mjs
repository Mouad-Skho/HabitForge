import EmbeddedPostgres from "embedded-postgres";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";

const databaseDir = resolve(".pgdata");
const DB_NAME = "habitforge";
const PORT = 5432;
const API_PORT = Number(process.env.PORT ?? 3000);

function readPidFrom(file) {
  try {
    const pid = Number.parseInt(readFileSync(file, "utf-8").split(/\r?\n/)[0], 10);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolveOpen) => {
    const socket = net.connect({ port, host });
    const finish = (open) => {
      socket.destroy();
      resolveOpen(open);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(1500, () => finish(false));
  });
}

async function waitForPort(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
  });

  async function ensureDatabase(name) {
    const client = pg.getPgClient();
    await client.connect();
    try {
      const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [
        name,
      ]);
      if (existing.rowCount === 0) {
        await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
        console.log(`Base "${name}" creee.`);
      } else {
        console.log(`Base "${name}" prete.`);
      }
    } finally {
      await client.end();
    }
  }

  const pidFile = resolve(databaseDir, "postmaster.pid");
  const runningPid = existsSync(pidFile) ? readPidFrom(pidFile) : null;
  let ownsPostgres = true;

  if (runningPid && isProcessAlive(runningPid)) {
    console.log(
      `PostgreSQL deja en cours d'execution (PID ${runningPid}), reutilisation de l'instance existante.`,
    );
    if (!(await waitForPort(PORT))) {
      throw new Error(`PostgreSQL (PID ${runningPid}) ne repond pas sur localhost:${PORT}`);
    }
    ownsPostgres = false;
  } else if (existsSync(pidFile)) {
    if (await isPortOpen(PORT)) {
      console.log(
        `postmaster.pid present mais PID ${runningPid ?? "inconnu"} inactif ; une instance repond deja sur localhost:${PORT}, reutilisation.`,
      );
      ownsPostgres = false;
    } else {
      throw new Error(
        `Le fichier ${pidFile} existe mais aucun PostgreSQL ne repond sur localhost:${PORT}. ` +
          "Arrete proprement l'instance existante (ou retire postmaster.pid) avant de relancer.",
      );
    }
  } else {
    const fresh = !existsSync(resolve(databaseDir, "PG_VERSION"));
    if (fresh) {
      console.log("Initialisation du cluster PostgreSQL local...");
      await pg.initialise();
    }
    await pg.start();
    if (!(await waitForPort(PORT))) {
      throw new Error(`PostgreSQL n'a pas demarre sur localhost:${PORT}`);
    }
  }

  await ensureDatabase(DB_NAME);

  const api = spawn(process.execPath, ["--import", "tsx", "src/dev-server.ts"], {
    stdio: "inherit",
    env: process.env,
    cwd: process.cwd(),
  });

  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    api.kill();
    if (ownsPostgres) {
      try {
        await pg.stop();
      } catch {
        /* ignore */
      }
    }
    process.exit(0);
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  api.on("exit", (code) => {
    if (!stopping) {
      shutdown().then(() => process.exit(code ?? 0));
    }
  });
}

if (await isPortOpen(API_PORT)) {
  console.log(`L'API est deja en cours d'execution sur le port ${API_PORT}, rien a demarrer.`);
} else {
  await main();
}
