import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";

const replitChromium = "/repl/tools/bin/chromium";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync(replitChromium) ? replitChromium : undefined);
process.env.PLAYWRIGHT_ADMIN_USERNAME ||= `admin-${randomBytes(8).toString("hex")}@example.test`;
process.env.PLAYWRIGHT_ADMIN_PASSWORD ||= randomBytes(24).toString("base64url");
process.env.PLAYWRIGHT_USER_EMAIL ||= `viewer-${randomBytes(8).toString("hex")}@example.test`;

const blankConfig = {
  VITE_FIREBASE_API_KEY: "", VITE_FIREBASE_AUTH_DOMAIN: "",
  VITE_FIREBASE_PROJECT_ID: "", VITE_FIREBASE_APP_ID: "",
  VITE_FIREBASE_EMULATORS: "", VITE_CATALOG_ADAPTER: "firebase",
  VITE_CLOUDINARY_CLOUD_NAME: "", VITE_CLOUDINARY_UPLOAD_PRESET: ""
};

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/firebase-setup.js",
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  projects: [
    { name: "site", testIgnore: ["admin-publish-workflow.spec.js", "admin-photo-upload.spec.js", "customer-shopping.spec.js"] },
    // Run publication changes after the read-only catalog checks so both test
    // groups exercise the real collection without racing its product counts.
    {
      name: "admin-workflow",
      testMatch: "admin-publish-workflow.spec.js",
      dependencies: ["site"]
    },
    {
      name: "admin-upload", testMatch: "admin-photo-upload.spec.js",
      dependencies: ["admin-workflow"],
      use: { baseURL: "http://127.0.0.1:4176" }
    },
    {
      name: "customer", testMatch: "customer-shopping.spec.js",
      dependencies: ["admin-upload"]
    }
  ],
  use: {
    baseURL: "http://127.0.0.1:4173",
    browserName: "chromium",
    launchOptions: executablePath ? { executablePath } : {},
    reducedMotion: "reduce"
  },
  webServer: [
    {
      command: "npm run dev:test -- --host 127.0.0.1 --port 4173 --strictPort",
      url: "http://127.0.0.1:4173",
      env: {
        ...process.env, VITE_CATALOG_ADAPTER: "firebase",
        VITE_FIREBASE_API_KEY: "emulator-only-public-key",
        VITE_FIREBASE_AUTH_DOMAIN: "demo-fotimaxon.firebaseapp.com",
        VITE_FIREBASE_PROJECT_ID: "demo-fotimaxon",
        VITE_FIREBASE_APP_ID: "1:123456789:web:emulator",
        VITE_FIREBASE_EMULATORS: "true",
        VITE_CLOUDINARY_CLOUD_NAME: "", VITE_CLOUDINARY_UPLOAD_PRESET: ""
      },
      reuseExistingServer: false, timeout: 30_000
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 4174 --strictPort",
      url: "http://127.0.0.1:4174",
      env: { ...process.env, ...blankConfig },
      reuseExistingServer: false, timeout: 30_000
    },
    {
      command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4175 --strictPort",
      url: "http://127.0.0.1:4175",
      env: { ...process.env, ...blankConfig },
      reuseExistingServer: false, timeout: 60_000
    },
    {
      command: "npm run dev:test -- --host 127.0.0.1 --port 4176 --strictPort",
      url: "http://127.0.0.1:4176",
      env: {
        ...process.env, VITE_CATALOG_ADAPTER: "firebase",
        VITE_FIREBASE_API_KEY: "emulator-only-public-key",
        VITE_FIREBASE_AUTH_DOMAIN: "demo-fotimaxon.firebaseapp.com",
        VITE_FIREBASE_PROJECT_ID: "demo-fotimaxon",
        VITE_FIREBASE_APP_ID: "1:123456789:web:emulator",
        VITE_FIREBASE_EMULATORS: "true",
        VITE_CLOUDINARY_CLOUD_NAME: "test-fotimaxon",
        VITE_CLOUDINARY_UPLOAD_PRESET: "test-only-unsigned"
      },
      reuseExistingServer: false, timeout: 30_000
    }
  ]
});
