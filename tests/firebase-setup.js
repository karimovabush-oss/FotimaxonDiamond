import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { demoProducts } from "../shared/catalogSeed.js";

// These writes are emulator fixtures only, not an import/seed command for real Firebase.
export default async function setup() {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") {
    throw new Error("Tests require local Firebase emulators; real Firebase is never seeded.");
  }
  const projectId = "demo-fotimaxon";
  const env = await initializeTestEnvironment({ projectId });
  try {
    await env.clearFirestore();
    const createUser = async email => {
      const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emulator-only-public-key", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: process.env.PLAYWRIGHT_ADMIN_PASSWORD, returnSecureToken: true })
      });
      if (!response.ok) throw new Error("Could not create isolated emulator test user.");
      return (await response.json()).localId;
    };
    const adminUid = await createUser(process.env.PLAYWRIGHT_ADMIN_USERNAME);
    await createUser(process.env.PLAYWRIGHT_USER_EMAIL);
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, "admins", adminUid), { role: "admin" });
      for (const item of demoProducts) {
        await setDoc(doc(db, "products", item.id === 12 ? "fixture-string-id" : String(item.id)), {
          names: { ru: item.name, en: item.name, uz: item.name },
          descriptions: item.desc, brand: item.brand, category: item.type,
          sku: null, priceAmount: null, priceCurrency: null,
          imageUrl: `https://images.example.test/products/fixture-${item.id}.png`,
          gemstones: item.stones, characteristics: { ru: "", en: "", uz: "" },
          availability: "in_stock", published: true, sortOrder: item.id,
          createdAt: Timestamp.fromMillis(0), updatedAt: Timestamp.fromMillis(0)
        });
      }
      await setDoc(doc(db, "products", "TEST-broken-photo-prefill"), {
        names: { ru: "TEST Сломанная ссылка", en: "TEST Broken link", uz: "TEST Buzilgan havola" },
        descriptions: { ru: "", en: "", uz: "" }, brand: "Test fixture", category: "Chains",
        sku: "TEST-BROKEN-PHOTO-PREFILL", priceAmount: null, priceCurrency: null,
        imageUrl: "https://images.example.test/products/broken-photo.png",
        gemstones: [], characteristics: { ru: "", en: "", uz: "" },
        availability: "in_stock", published: false, sortOrder: 99,
        createdAt: Timestamp.fromMillis(0), updatedAt: Timestamp.fromMillis(0)
      });
    });
  } finally {
    await env.cleanup();
  }
}
