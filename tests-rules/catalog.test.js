import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";

let env;
const validProduct = () => ({
  names: { ru: "Тест", en: "Test", uz: "Test" },
  descriptions: { ru: "", en: "", uz: "" }, characteristics: { ru: "", en: "", uz: "" },
  brand: "Test", category: "Rings", sku: null, priceAmount: null, priceCurrency: null,
  imageUrl: "/images/dubai-ring.webp", gemstones: ["Diamond"],
  availability: "in_stock", published: true, sortOrder: 0,
  createdAt: serverTimestamp(), updatedAt: serverTimestamp()
});
before(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080") throw new Error("Local emulator required.");
  env = await initializeTestEnvironment({
    projectId: "demo-fotimaxon",
    firestore: { rules: await readFile("firestore.rules", "utf8") }
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "admins", "test-admin"), { role: "admin" });
    for (const [id, overrides] of [
      ["public", {}], ["draft", { published: false }],
      ["sold", { availability: "out_of_stock" }], ["unknown", { availability: "unknown" }]
    ]) await setDoc(doc(context.firestore(), "products", id), { ...validProduct(), ...overrides });
  });
});
after(async () => { await env?.cleanup(); });

test("anonymous clients cannot create, update or delete products", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, "products", "anonymous"), validProduct()));
  await assertFails(updateDoc(doc(db, "products", "public"), { published: false }));
  await assertFails(deleteDoc(doc(db, "products", "public")));
});
test("authenticated non-admin clients cannot write products", async () => {
  const db = env.authenticatedContext("ordinary-user").firestore();
  await assertFails(setDoc(doc(db, "products", "ordinary"), validProduct()));
  await assertFails(updateDoc(doc(db, "products", "public"), { published: false }));
  await assertFails(deleteDoc(doc(db, "products", "public")));
});
test("only owner console can assign admins; no client can edit the role collection", async () => {
  for (const uid of ["ordinary-user", "test-admin"]) {
    const db = env.authenticatedContext(uid).firestore();
    await assertFails(setDoc(doc(db, "admins", uid), { role: "admin" }));
    await assertFails(updateDoc(doc(db, "admins", "test-admin"), { role: "admin" }));
    await assertFails(deleteDoc(doc(db, "admins", "test-admin")));
    await assertFails(getDocs(collection(db, "admins")));
  }
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), "admins", "hacker"), { role: "admin" }));
});
test("admin creates, edits, hides and restores a product without deleting its record", async () => {
  const db = env.authenticatedContext("test-admin").firestore();
  const ref = doc(db, "products", "admin-created");
  await assertSucceeds(setDoc(ref, validProduct()));
  await assertSucceeds(updateDoc(ref, {
    names: { ru: "Обновлено", en: "Updated", uz: "Yangilangan" },
    availability: "out_of_stock", published: false, updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(ref));
  await assertFails(deleteDoc(ref));
  await assertSucceeds(updateDoc(ref, { availability: "in_stock", published: true, updatedAt: serverTimestamp() }));
});
test("admin can save a draft without a photo but cannot publish it", async () => {
  const db = env.authenticatedContext("test-admin").firestore();
  const draft = doc(db, "products", "photo-less-draft");
  await assertSucceeds(setDoc(draft, {
    ...validProduct(), imageUrl: "", published: false
  }));
  await assertFails(updateDoc(draft, {
    imageUrl: "", published: true, updatedAt: serverTimestamp()
  }));
});
test("public clients read only published, in-stock products; broad queries fail", async () => {
  for (const db of [env.unauthenticatedContext().firestore(), env.authenticatedContext("ordinary-user").firestore()]) {
    await assertSucceeds(getDoc(doc(db, "products", "public")));
    for (const id of ["draft", "sold", "unknown"]) await assertFails(getDoc(doc(db, "products", id)));
    await assertFails(getDocs(collection(db, "products")));
    await assertSucceeds(getDocs(query(collection(db, "products"),
      where("published", "==", true), where("availability", "==", "in_stock"))));
  }
});
test("server rules reject malformed data and client-controlled timestamps", async () => {
  const db = env.authenticatedContext("test-admin").firestore();
  for (const overrides of [
    { category: "Charms" }, { priceAmount: -1 }, { availability: "invented" },
    { imageUrl: "javascript:alert(1)" }, { published: "true" },
    { names: { ru: "", en: "", uz: "" } }, { sortOrder: 1.5 }, { unexpected: true },
    { createdAt: "not-a-timestamp" }, { updatedAt: "not-a-timestamp" },
    { gemstones: [42] }, { gemstones: ["Diamond", {}] },
    { gemstones: [true] }, { gemstones: [null] },
    { gemstones: ["Diamond\nEmerald"] },
    { gemstones: [""] }, { gemstones: ["x".repeat(51)] },
    { gemstones: Array(21).fill("Diamond") },
    { gemstones: [...Array(19).fill("Diamond"), 42] },
    { imageUrl: "/\\evil.example/image.png" }, { imageUrl: "/images/\u0001file.png" },
    { imageUrl: "https://user:password@example.test/image.png" }
  ]) await assertFails(setDoc(doc(db, "products", "invalid"), { ...validProduct(), ...overrides }));
});
test("valid image URLs and the complete twenty-stone list remain accepted", async () => {
  const db = env.authenticatedContext("test-admin").firestore();
  for (const [index, imageUrl] of ["/images/ring.png", "https://images.example.test", "https://images.example.test/ring.png?q=95"].entries()) {
    await assertSucceeds(setDoc(doc(db, "products", `valid-image-${index}`), {
      ...validProduct(), imageUrl, gemstones: Array(20).fill("Diamond")
    }));
  }
});
test("admin history is append-only and never public", async () => {
  const db = env.authenticatedContext("test-admin").firestore();
  const ref = doc(db, "products", "public", "history", "revision");
  await assertSucceeds(setDoc(ref, { actorUid: "test-admin", recordedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { actorUid: "another" }));
  await assertFails(deleteDoc(ref));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "products", "public", "history", "revision")));
});

const favoriteData = () => ({ productId: "public", updatedAt: serverTimestamp() });
const cartData = () => ({
  productId: "public", quantity: 2, updatedAt: serverTimestamp(),
  snapshot: { names: { ru: "Тест", en: "Test", uz: "Test" },
    sku: "TEST-001", priceAmount: 125.50, priceCurrency: "USD", imageUrl: "/images/dubai-ring.webp" }
});
test("anonymous users cannot read or write customer data", async () => {
  const db = env.unauthenticatedContext().firestore();
  for (const name of ["favorites", "cart", "operations"]) {
    const ref = doc(db, "customers", "customer-a", name, "public");
    await assertFails(getDoc(ref));
    await assertFails(setDoc(ref, name === "cart" ? cartData() : favoriteData()));
    await assertFails(deleteDoc(ref));
  }
});
test("an authenticated owner manages only their own favorites and cart", async () => {
  const db = env.authenticatedContext("customer-a").firestore();
  for (const [name, value] of [["favorites", favoriteData()], ["cart", cartData()]]) {
    const ref = doc(db, "customers", "customer-a", name, "public");
    await assertSucceeds(setDoc(ref, value));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(getDocs(collection(db, "customers", "customer-a", name)));
    if (name === "cart") await assertSucceeds(updateDoc(ref, { quantity: 3, updatedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(ref));
  }
});
test("customer A and admins cannot read or modify customer B data", async () => {
  for (const uid of ["customer-a", "test-admin"]) {
    const db = env.authenticatedContext(uid).firestore();
    for (const [name, value] of [["favorites", favoriteData()], ["cart", cartData()]]) {
      const ref = doc(db, "customers", "customer-b", name, "public");
      await assertFails(getDoc(ref));
      await assertFails(getDocs(collection(db, "customers", "customer-b", name)));
      await assertFails(setDoc(ref, value));
      await assertFails(deleteDoc(ref));
    }
    await assertFails(getDocs(collection(db, "customers")));
  }
});
test("customer data validates IDs, fields, quantities, snapshots and server timestamps", async () => {
  const db = env.authenticatedContext("customer-validation").firestore();
  const favorite = doc(db, "customers", "customer-validation", "favorites", "public");
  for (const overrides of [{ productId: "other" }, { role: "admin" }, { updatedAt: "fake" }]) {
    await assertFails(setDoc(favorite, { ...favoriteData(), ...overrides }));
  }
  const cart = doc(db, "customers", "customer-validation", "cart", "public");
  for (const overrides of [
    { quantity: 0 }, { quantity: -1 }, { quantity: 1.5 }, { quantity: 1000001 },
    { productId: "other" }, { role: "admin" }, { updatedAt: "fake" },
    { snapshot: { ...cartData().snapshot, priceAmount: -1 } },
    { snapshot: { ...cartData().snapshot, imageUrl: "javascript:alert(1)" } },
    { snapshot: { ...cartData().snapshot, names: { ru: "x".repeat(161), en: "", uz: "" } } }
  ]) await assertFails(setDoc(cart, { ...cartData(), ...overrides }));
  await assertFails(setDoc(doc(db, "customers", "customer-validation"), { role: "admin" }));
});
test("customers cannot read admin documents or acquire administrator permissions", async () => {
  const db = env.authenticatedContext("customer-validation").firestore();
  await assertFails(getDoc(doc(db, "admins", "customer-validation")));
  await assertFails(getDoc(doc(db, "admins", "test-admin")));
  await assertFails(setDoc(doc(db, "admins", "customer-validation"), { role: "admin" }));
  await assertFails(updateDoc(doc(db, "products", "public"), { published: false }));
  await assertSucceeds(getDoc(doc(env.authenticatedContext("test-admin").firestore(), "admins", "test-admin")));
});
test("idempotency receipts are private, immutable and timestamp-validated", async () => {
  const db = env.authenticatedContext("receipt-owner").firestore();
  const ref = doc(db, "customers", "receipt-owner", "operations", "operation-1");
  await assertSucceeds(setDoc(ref, { createdAt: serverTimestamp() }));
  await assertSucceeds(getDoc(ref));
  await assertFails(updateDoc(ref, { createdAt: serverTimestamp() }));
  await assertFails(deleteDoc(ref));
  await assertFails(setDoc(doc(db, "customers", "receipt-owner", "operations", "operation-2"), { createdAt: "fake" }));
  await assertFails(getDoc(doc(env.authenticatedContext("customer-b").firestore(),
    "customers", "receipt-owner", "operations", "operation-1")));
});
