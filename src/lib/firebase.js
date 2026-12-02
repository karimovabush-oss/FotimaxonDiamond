import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { firebaseConfigured, firebaseWebConfig } from "./firebaseConfig.js";

export { firebaseConfigured };
let app;
let services;
let publicCatalogServices;

export function getFirebaseApp() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!app) app = initializeApp(firebaseWebConfig);
  return app;
}

export function getFirebase() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!services) {
    const app = getFirebaseApp();
    const db = getFirestore(app);
    // Compiled out of production; never connect a published site to an emulator.
    if (import.meta.env.DEV && import.meta.env.MODE === "test" && import.meta.env.VITE_FIREBASE_EMULATORS === "true") {
      if (!firebaseWebConfig.projectId.startsWith("demo-")) throw new Error("EMULATORS_REQUIRE_DEMO_PROJECT");
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    services = { app, db };
  }
  return services;
}

export function getPublicCatalogDb() {
  if (!firebaseConfigured) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!publicCatalogServices) {
    const publicApp = initializeApp(firebaseWebConfig, "fotimaxon-public-catalog");
    const db = getFirestore(publicApp);
    if (import.meta.env.DEV && import.meta.env.MODE === "test" &&
      import.meta.env.VITE_FIREBASE_EMULATORS === "true") {
      if (!firebaseWebConfig.projectId.startsWith("demo-")) {
        throw new Error("EMULATORS_REQUIRE_DEMO_PROJECT");
      }
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    publicCatalogServices = { db };
  }
  return publicCatalogServices.db;
}
