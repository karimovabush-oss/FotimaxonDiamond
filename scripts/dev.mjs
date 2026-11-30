import { spawn } from "node:child_process";
import { loadEnv } from "vite";

const args = process.argv.slice(2);
const modeIndex = args.indexOf("--mode");
const mode = modeIndex >= 0 ? args[modeIndex + 1] : "development";
const settings = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
// Explicit local-only demo mode. Partial Firebase settings never trigger fallback.
const hasFirebaseSettings = Object.keys(settings).some(key =>
  key.startsWith("VITE_FIREBASE_") && settings[key]);
const adapter = settings.VITE_CATALOG_ADAPTER || (hasFirebaseSettings ? "firebase" : "demo");
console.log(`Local catalog adapter: ${adapter}. No Node API or PostgreSQL is started.`);
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", ...args], {
  env: { ...settings, VITE_CATALOG_ADAPTER: adapter }, stdio: "inherit"
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => vite.kill(signal));
vite.on("exit", code => process.exit(code || 0));
