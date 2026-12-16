import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(root, "backend");
const frontendDir = resolve(root, "frontend");
const apiPort = Number(process.env.PORT ?? 3000);
const frontendPort = Number(process.env.VITE_PORT ?? 5173);
const children = [];
let stopping = false;

function start(name, args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: "inherit", windowsHide: true });
  children.push({ name, child });

  child.on("error", (error) => {
    console.error(`${name} failed to start: ${error.message}`);
    stop(1);
  });
  child.on("exit", (code, signal) => {
    if (stopping) return;
    console.error(`${name} stopped${signal ? ` (${signal})` : ` with code ${code ?? 1}`}.`);
    stop(code && code > 0 ? code : 1);
  });

  return child;
}

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const { child } of children) {
    if (child.exitCode === null) child.kill();
  }
}

async function getHealth(path) {
  try {
    const response = await fetch(`http://127.0.0.1:${apiPort}/api/health${path}`, {
      signal: AbortSignal.timeout(1500),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi(apiProcess) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (apiProcess?.exitCode !== null && apiProcess?.exitCode !== undefined) {
      throw new Error("The backend stopped before it became ready. Check its error above.");
    }
    if ((await getHealth("")) && (await getHealth("/db"))) return;
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }
  throw new Error("The API/database did not become ready within 60 seconds.");
}

async function isPortOpen(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}`, {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok || response.status < 500;
  } catch {
    return false;
  }
}

async function main() {
  const tsxEntry = resolve(backendDir, "node_modules/tsx/dist/cli.mjs");
  const viteEntry = resolve(frontendDir, "node_modules/vite/bin/vite.js");
  if (!existsSync(tsxEntry) || !existsSync(viteEntry)) {
    throw new Error("Dependencies are missing. Run npm install in both backend and frontend first.");
  }

  let apiProcess = null;
  if (await isPortOpen(apiPort)) {
    if (!(await getHealth(""))) {
      throw new Error(`Port ${apiPort} is occupied, but it is not responding as the HabitForge API.`);
    }
    console.log(`Backend is already running on port ${apiPort}; checking the database...`);
    await waitForApi(null);
  } else {
    console.log("Starting backend and waiting for the database...");
    apiProcess = start("Backend", [tsxEntry, "src/dev-server.ts"], backendDir);
    await waitForApi(apiProcess);
  }

  if (await isPortOpen(frontendPort)) {
    console.log(`Frontend is already running at http://localhost:${frontendPort}.`);
  } else {
    console.log(`Starting frontend at http://localhost:${frontendPort}...`);
    start("Frontend", [viteEntry, "--host", "127.0.0.1", "--port", String(frontendPort)], frontendDir);
  }
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  stop(1);
});
