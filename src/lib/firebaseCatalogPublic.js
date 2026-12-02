import { collection, onSnapshot, query, where } from "firebase/firestore";
import { firebaseConfigured } from "./firebaseConfig.js";
import { getPublicCatalogDb } from "./firebase.js";

const sortProducts = products => products.sort((a, b) =>
  (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.id).localeCompare(String(b.id)));

function records(snapshot) {
  return sortProducts(snapshot.docs.map(item => {
    const number = Number(item.id);
    const id = Number.isSafeInteger(number) && number > 0 && String(number) === item.id
      ? number : item.id;
    return { ...item.data(), id };
  }));
}

export function subscribeCatalog(onProducts, onError) {
  if (!firebaseConfigured) {
    onError(new Error("FIREBASE_NOT_CONFIGURED"));
    return () => {};
  }
  const db = getPublicCatalogDb();
  // Rules are not filters: constrain reads to the public, available subset.
  return onSnapshot(query(collection(db, "products"),
    where("published", "==", true), where("availability", "==", "in_stock")
  ), snapshot => onProducts(records(snapshot)), onError);
}
