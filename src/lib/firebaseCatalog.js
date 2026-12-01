import {
  collection, doc, getDocFromServer, getDocsFromServer, onSnapshot,
  query, serverTimestamp, where, writeBatch
} from "firebase/firestore";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { firebaseConfigured, getFirebase } from "./firebase.js";
import { productInputSchema } from "../../shared/productSchema.js";

const sortProducts = products => products.sort((a, b) =>
  (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.id).localeCompare(String(b.id)));
// Keep existing numeric fixture IDs compatible with saved favorites; real Firestore
// auto IDs remain strings. Never round long or non-canonical document IDs.
const records = snapshot => sortProducts(snapshot.docs.map(item => {
  const number = Number(item.id);
  const id = Number.isSafeInteger(number) && number > 0 && String(number) === item.id ? number : item.id;
  return { ...item.data(), id };
}));

export function subscribeCatalog(onProducts, onError) {
  if (!firebaseConfigured) {
    onError(new Error("FIREBASE_NOT_CONFIGURED"));
    return () => {};
  }
  const { db } = getFirebase();
  // Rules are not filters: constrain the query to exactly the public subset.
  return onSnapshot(query(collection(db, "products"),
    where("published", "==", true), where("availability", "==", "in_stock")
  ), snapshot => onProducts(records(snapshot)), onError);
}

async function requireAdmin(user = getFirebase().auth.currentUser) {
  if (!user) throw new Error("ADMIN_REQUIRED");
  const { db } = getFirebase();
  const access = await getDocFromServer(doc(db, "admins", user.uid));
  if (!access.exists() || access.data().role !== "admin") throw new Error("ADMIN_REQUIRED");
  return user;
}

// Recheck the role on the server before opening third-party upload UI.
export async function verifyAdminAccess() {
  const user = await requireAdmin();
  if (getFirebase().auth.currentUser?.uid !== user.uid) throw new Error("ADMIN_REQUIRED");
  return user.uid;
}

export function observeAdmin(onStatus) {
  if (!firebaseConfigured) {
    onStatus({ configured: false, authenticated: false });
    return () => {};
  }
  let auth;
  try {
    ({ auth } = getFirebase());
  } catch {
    onStatus({ configured: false, authenticated: false, unavailable: true });
    return () => {};
  }
  let revision = 0;
  const unsubscribe = onAuthStateChanged(auth, async user => {
    const current = ++revision;
    if (!user) return onStatus({ configured: true, authenticated: false });
    try {
      await requireAdmin(user);
      if (current === revision) onStatus({ configured: true, authenticated: true });
    } catch {
      if (current === revision) {
        onStatus({ configured: true, authenticated: false, denied: true });
        await signOut(auth);
      }
    }
  }, () => onStatus({ configured: true, authenticated: false, unavailable: true }));
  return () => { revision++; unsubscribe(); };
}

export async function loginAdmin(email, password) {
  const { auth } = getFirebase();
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await requireAdmin(result.user);
  } catch (error) {
    await signOut(auth);
    throw error;
  }
}

export async function logoutAdmin() {
  await signOut(getFirebase().auth);
}

export async function loadAdminProducts() {
  await requireAdmin();
  return records(await getDocsFromServer(collection(getFirebase().db, "products")));
}

export async function saveAdminProduct(id, input) {
  await requireAdmin();
  const validation = productInputSchema.safeParse(input);
  if (!validation.success) throw Object.assign(new Error("VALIDATION_ERROR"), { code: "VALIDATION_ERROR" });
  const { db, auth } = getFirebase();
  const ref = id ? doc(db, "products", String(id)) : doc(collection(db, "products"));
  const batch = writeBatch(db);
  const data = { ...validation.data, updatedAt: serverTimestamp() };
  if (!id) data.createdAt = serverTimestamp();
  batch.set(ref, data, { merge: Boolean(id) });
  // Keep an immutable history; stock changes never delete the product.
  batch.set(doc(collection(ref, "history")), {
    ...validation.data, actorUid: auth.currentUser.uid, recordedAt: serverTimestamp()
  });
  await batch.commit();
}
