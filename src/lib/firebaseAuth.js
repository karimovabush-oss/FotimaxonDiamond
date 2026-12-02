import {
  connectAuthEmulator, initializeAuth, inMemoryPersistence
} from "firebase/auth";
import { firebaseConfigured, firebaseWebConfig } from "./firebaseConfig.js";
import { getFirebaseApp } from "./firebase.js";

let auth;

export function getFirebaseAuth() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!auth) {
    // Keep customer/admin credentials in memory only; reload requires sign-in.
    auth = initializeAuth(getFirebaseApp(), { persistence: inMemoryPersistence });
    if (import.meta.env.DEV && import.meta.env.MODE === "test" &&
      import.meta.env.VITE_FIREBASE_EMULATORS === "true") {
      if (!firebaseWebConfig.projectId.startsWith("demo-")) {
        throw new Error("EMULATORS_REQUIRE_DEMO_PROJECT");
      }
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    }
  }
  return auth;
}
