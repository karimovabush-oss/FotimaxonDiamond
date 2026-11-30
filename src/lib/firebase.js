import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator, initializeAuth, inMemoryPersistence
} from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const firebaseConfigured = Object.values(config).every(value => typeof value === "string" && value.trim());
let services;

export function getFirebase() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!services) {
    const app = initializeApp(config);
    // No application-managed token/password storage. Reload requires sign-in.
    const auth = initializeAuth(app, {
      persistence: inMemoryPersistence
    });
    const db = getFirestore(app);
    // Compiled out of production; never connect a published site to an emulator.
    if (import.meta.env.DEV && import.meta.env.MODE === "test" && import.meta.env.VITE_FIREBASE_EMULATORS === "true") {
      if (!config.projectId.startsWith("demo-")) throw new Error("EMULATORS_REQUIRE_DEMO_PROJECT");
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    services = { auth, db };
  }
  return services;
}
