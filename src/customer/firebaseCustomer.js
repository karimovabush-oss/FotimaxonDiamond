import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, updateProfile, signOut
} from "firebase/auth";
import { collection, doc, getDocsFromServer, runTransaction, serverTimestamp } from "firebase/firestore";
import { firebaseConfigured } from "../lib/firebaseConfig.js";
import { getFirebaseAuth } from "../lib/firebaseAuth.js";
import { getFirebase } from "../lib/firebase.js";
import { normalizeShopping, validId } from "./shoppingData.js";

export { firebaseConfigured };
export function observeCustomer(callback) {
  if (!firebaseConfigured) { callback(null); return () => {}; }
  try { return onAuthStateChanged(getFirebaseAuth(), callback, () => callback(null)); }
  catch { callback(null); return () => {}; }
}
export async function customerAuthAction(mode, { email, password, name = "" }) {
  if (!firebaseConfigured) throw Object.assign(new Error(), { code: "customer/not-configured" });
  const auth = getFirebaseAuth();
  if (mode === "reset") {
    try { await sendPasswordResetEmail(auth, email.trim()); }
    catch (error) { if (error.code !== "auth/user-not-found") throw error; }
    return;
  }
  if (mode === "register") {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) await updateProfile(result.user, { displayName: name.trim().slice(0, 100) });
  } else await signInWithEmailAndPassword(auth, email.trim(), password);
}
export const customerLogout = () => signOut(getFirebaseAuth());
function assertOwner(uid) {
  if (getFirebaseAuth().currentUser?.uid !== uid) throw new Error("CUSTOMER_SESSION_CHANGED");
}
export async function loadCustomer(uid) {
  assertOwner(uid);
  const { db } = getFirebase();
  const [favorites, cart] = await Promise.all(["favorites", "cart"].map(name =>
    getDocsFromServer(collection(db, "customers", uid, name))));
  assertOwner(uid);
  return normalizeShopping({
    favorites: favorites.docs.map(item => item.data().productId),
    cart: cart.docs.map(item => item.data())
  });
}
export async function commitCustomerOperation(uid, op) {
  assertOwner(uid);
  const { db } = getFirebase();
  const receipt = doc(db, "customers", uid, "operations", op.id);
  const favorite = id => doc(db, "customers", uid, "favorites", String(id));
  const cart = id => doc(db, "customers", uid, "cart", String(id));
  await runTransaction(db, async transaction => {
    assertOwner(uid);
    if ((await transaction.get(receipt)).exists()) return;
    const imported = op.type === "import" ? normalizeShopping(op.data) : null;
    const cartRows = imported ? imported.cart
      : ["add", "quantity"].includes(op.type) ? [{ productId: op.productId }] : [];
    const previous = await Promise.all(cartRows.map(item => transaction.get(cart(item.productId))));
    // Read all documents before writing. A receipt makes retried/offline merges
    // and increments idempotent, including a lost commit acknowledgement.
    if (imported) {
      imported.favorites.forEach(id => transaction.set(favorite(id),
        { productId: String(id), updatedAt: serverTimestamp() }));
    } else if (op.type === "favorite") {
      if (op.enabled) transaction.set(favorite(op.productId),
        { productId: String(op.productId), updatedAt: serverTimestamp() });
      else transaction.delete(favorite(op.productId));
    }
    cartRows.forEach((item, index) => {
      const prior = previous[index].exists() ? previous[index].data() : null;
      const quantity = imported ? (prior?.quantity || 0) + item.quantity
        : op.type === "add" ? (prior?.quantity || 0) + 1
          : Math.max(1, (prior?.quantity || 1) + op.delta);
      if (quantity > 1_000_000) throw new Error("QUANTITY_LIMIT");
      transaction.set(cart(item.productId), {
        productId: String(item.productId), quantity,
        snapshot: imported ? item.snapshot : op.snapshot || prior?.snapshot,
        updatedAt: serverTimestamp()
      });
    });
    if (op.type === "remove") transaction.delete(cart(op.productId));
    if (op.type === "clear") for (const id of op.ids.filter(validId).slice(0, 300)) transaction.delete(cart(id));
    transaction.set(receipt, { createdAt: serverTimestamp() });
  });
}
