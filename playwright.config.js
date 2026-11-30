import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";
import { randomBytes, scryptSync } from "node:crypto";

const replitChromium = "/repl/tools/bin/chromium";
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync(replitChromium) ? replitChromium : undefined);
const testAdminUsername = process.env.PLAYWRIGHT_ADMIN_USERNAME || `test-${randomBytes(8).toString("hex")}`;
const testAdminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD || randomBytes(24).toString("base64url");
process.env.PLAYWRIGHT_ADMIN_USERNAME = testAdminUsername;
process.env.PLAYWRIGHT_ADMIN_PASSWORD = testAdminPassword;
const testAdminSalt = randomBytes(16).toString("hex");
const testAdminDerivedKey = scryptSync(testAdminPassword, Buffer.from(testAdminSalt, "hex"), 32, {
  N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
}).toString("hex");

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    browserName: "chromium",
    launchOptions: executablePath ? { executablePath } : {},
    reducedMotion: "reduce"
  },
  webServer: {
    command: "npm run dev:test -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    env: {
      ...process.env,
      NODE_ENV: "test",
      CATALOG_ADAPTER: "memory",
      ALLOW_DEMO_CATALOG: "true",
      DATABASE_URL: "",
      ADMIN_USERNAME: testAdminUsername,
      ADMIN_PASSWORD_HASH: `scrypt$16384$8$1$${testAdminSalt}$${testAdminDerivedKey}`,
      SESSION_SECRET: randomBytes(32).toString("hex")
    },
    reuseExistingServer: false,
    timeout: 30_000
  }
});
