import { spawn } from "node:child_process";
import { loadEnv } from "vite";

const args = process.argv.slice(2);
const testMode = args.includes("--test-mode");
let apiPort = testMode ? "3002" : process.env.API_PORT || "3001";
const viteArgs = [];

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--test-mode") continue;
  if (arg === "--api-port") {
    apiPort = args[index + 1] || apiPort;
    index += 1;
    continue;
  }
  viteArgs.push(arg);
}

const developmentSettings = testMode ? {} : loadEnv("development", process.cwd(), "");
const sharedEnv = { ...developmentSettings, ...process.env };
const apiEnv = {
  ...sharedEnv,
  NODE_ENV: testMode ? "test" : "development",
  PORT: apiPort,
  VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}`
};
if (testMode) {
  apiEnv.CATALOG_ADAPTER = "memory";
  apiEnv.ALLOW_DEMO_CATALOG = "true";
  apiEnv.DATABASE_URL = "";
} else {
  apiEnv.ALLOW_DEMO_CATALOG = process.env.ALLOW_DEMO_CATALOG === "false" ? "false" : "true";
}

const api = spawn(process.execPath, ["server/index.js"], { env: apiEnv, stdio: "inherit" });
let vite;
let exiting = false;

function stop(code = 0) {
  if (exiting) return;
  exiting = true;
  api.kill("SIGTERM");
  vite?.kill("SIGTERM");
  setTimeout(() => process.exit(code), 150).unref();
}

api.on("exit", (code) => {
  if (!exiting) stop(code || 1);
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (api.exitCode !== null) throw new Error("API process exited before it became ready.");
    try {
      const response = await fetch(`http://127.0.0.1:${apiPort}/api/health`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 125));
  }
  if (!ready) throw new Error("API did not become ready on its configured local port.");

  vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", ...viteArgs], {
    env: { ...apiEnv, NODE_ENV: "development" },
    stdio: "inherit"
  });
  vite.on("exit", (code) => {
    if (!exiting) stop(code || 0);
  });
} catch (error) {
  console.error(error.message);
  stop(1);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
