import { loadEnv } from "vite";
import { existsSync, readFileSync } from "node:fs";

// Read only the four public Web SDK fields. No login, network calls or writes.
const keys = ["VITE_FIREBASE_API_KEY", "VITE_FIREBASE_AUTH_DOMAIN", "VITE_FIREBASE_PROJECT_ID", "VITE_FIREBASE_APP_ID"];
const mode = process.argv.includes("--production") ? "production" : "development";
const fileSettings = loadEnv(mode, process.cwd(), "VITE_FIREBASE_");
const missing = keys.filter(key => !(process.env[key] ?? fileSettings[key] ?? "").trim());
const files = ["firebase.json", "firestore.rules", "firestore.indexes.json", ".env.example", "docs/catalog-api-setup.md"];
const missingFiles = files.filter(file => !existsSync(file));
const firebaseConfig = existsSync("firebase.json") ? JSON.parse(readFileSync("firebase.json", "utf8")) : {};
console.log(`Firebase readiness (${mode}); offline, read-only.`);
console.log(`Local setup files: ${missingFiles.length ? `MISSING: ${missingFiles.join(", ")}` : "OK"}`);
console.log(`Public Web config: ${missing.length ? "NOT CONFIGURED" : "ALL FOUR FIELDS PRESENT"}`);
for (const key of missing) console.log(`  Missing: ${key}`);
const servicesEnabled = Boolean(firebaseConfig.hosting || firebaseConfig.functions || firebaseConfig.storage);
console.log(`No Hosting / Functions / Storage configured: ${servicesEnabled ? "CHECK REQUIRED" : "OK"}`);
console.log("No Firebase project, account, database, rules or admin role was created or verified by this check.");
console.log("Owner's one-time Console checklist: docs/catalog-api-setup.md");
process.exitCode = missingFiles.length || servicesEnabled ? 1 : missing.length ? 2 : 0;
