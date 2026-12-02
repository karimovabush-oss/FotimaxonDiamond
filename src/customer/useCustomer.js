import { useEffect, useRef, useState } from "react";
import { firebaseConfigured } from "../lib/firebaseConfig.js";
import { FAVORITES_KEY, CART_KEY, applyShoppingOperation, emptyShopping,
  normalizeShopping, operationId, photoSnapshot, validId } from "./shoppingData.js";

const VERSION_KEY = "fotimaxon-guest-version";
const privateKey = uid => `fotimaxon-customer-pending:${uid}`;
const timeout = promise => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("CUSTOMER_NETWORK_TIMEOUT")), 8000);
  promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
});
function readGuest() {
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
  return normalizeShopping({ favorites: read(FAVORITES_KEY), cart: read(CART_KEY) });
}
function pending(uid) {
  try {
    const values = JSON.parse(localStorage.getItem(privateKey(uid)) || "[]");
    return Array.isArray(values) ? values.filter(op => op && validId(op.id) &&
      ["favorite", "add", "quantity", "remove", "clear", "import"].includes(op.type)).slice(0, 500) : [];
  } catch { return []; }
}
export default function useCustomer(backendEnabled = false) {
  const [data, setData] = useState(readGuest);
  const [user, setUser] = useState(null);
  const [syncState, setSyncState] = useState("guest");
  const [syncError, setSyncError] = useState(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [toast, setToast] = useState(null);
  const context = useRef({ uid: null, data, queue: [], busy: false, active: true });
  const guest = useRef(data);
  const version = useRef(null);
  const mounted = useRef(true);
  const toastTimer = useRef();
  const backendRef = useRef(null);
  const backendPromise = useRef(null);
  const observerRef = useRef(null);
  const backendStarting = useRef(false);

  function getBackend() {
    if (!firebaseConfigured) {
      return Promise.reject(Object.assign(new Error("Firebase is not configured"), {
        code: "customer/not-configured"
      }));
    }
    if (backendRef.current) return Promise.resolve(backendRef.current);
    if (!backendPromise.current) {
      backendPromise.current = import("./firebaseCustomer.js")
        .then(api => {
          backendRef.current = api;
          return api;
        })
        .catch(error => {
          backendPromise.current = null;
          throw error;
        });
    }
    return backendPromise.current;
  }

  function stored(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { if (mounted.current) setStorageUnavailable(true); return false; }
  }
  function guestVersion() {
    if (version.current) return version.current;
    try { version.current = JSON.parse(localStorage.getItem(VERSION_KEY)) || operationId(); }
    catch { version.current = operationId(); }
    if (!validId(version.current)) version.current = operationId();
    stored(VERSION_KEY, version.current);
    return version.current;
  }
  function saveGuest(value) {
    guest.current = value;
    stored(FAVORITES_KEY, value.favorites);
    stored(CART_KEY, value.cart);
    version.current = operationId();
    stored(VERSION_KEY, version.current);
  }
  function notify(key) {
    clearTimeout(toastTimer.current);
    setToast({ key });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }
  function show(ctx, value) {
    ctx.data = value;
    if (ctx === context.current && mounted.current) setData(value);
  }
  async function pump(ctx) {
    if (ctx.busy || !ctx.uid || !ctx.active) return;
    ctx.busy = true;
    setSyncState("syncing"); setSyncError(null);
    try {
      const backend = await getBackend();
      // Verify server access before importing or replaying any private outbox.
      await timeout(backend.loadCustomer(ctx.uid));
      while (ctx.active) {
        while (ctx.queue.length && ctx.active) {
          const op = ctx.queue[0];
          await timeout(backend.commitCustomerOperation(ctx.uid, op));
          if (!ctx.active) return;
          ctx.queue.shift();
          stored(privateKey(ctx.uid), ctx.queue);
          if (op.type === "import" && op.id === `guest-${guestVersion()}`) {
            // Transfer, rather than retain and double-add the same guest cart.
            saveGuest(emptyShopping());
          }
        }
        if (!ctx.active) return;
        const cloud = await timeout(backend.loadCustomer(ctx.uid));
        if (!ctx.active) return;
        if (ctx.queue.length) continue;
        show(ctx, cloud); setSyncState("ready"); break;
      }
    } catch (error) {
      if (ctx.active && mounted.current) {
        setSyncState("error");
        setSyncError(error.code === "permission-denied" ? "rules" : "network");
      }
    } finally { ctx.busy = false; }
  }
  const pumpRef = useRef(pump); pumpRef.current = pump;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      context.current.active = false;
      clearTimeout(toastTimer.current);
      observerRef.current?.();
      observerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!backendEnabled || !firebaseConfigured || observerRef.current || backendStarting.current) return;
    backendStarting.current = true;
    getBackend().then(api => {
      backendStarting.current = false;
      if (!mounted.current || observerRef.current) return;
      observerRef.current = api.observeCustomer(nextUser => {
        if (!mounted.current) return;
        if (context.current.uid === (nextUser?.uid || null)) return;
        context.current.active = false;
        setUser(nextUser);
        const local = readGuest();
        guest.current = local;
        version.current = null;
        const ctx = { uid: nextUser?.uid || null, data: local, queue: [], busy: false, active: true };
        context.current = ctx;
        setData(local); setToast(null); setSyncError(null);
        if (!nextUser) { setSyncState("guest"); return; }
        ctx.queue = pending(nextUser.uid);
        const importId = `guest-${guestVersion()}`;
        if ((local.favorites.length || local.cart.length) && !ctx.queue.some(op => op.id === importId)) {
          ctx.queue.push({ id: importId, type: "import", data: local });
          stored(privateKey(ctx.uid), ctx.queue);
        }
        setSyncState("loading");
        pumpRef.current(ctx);
      });
    }).catch(() => {
      backendStarting.current = false;
      if (!mounted.current) return;
      setSyncState("error");
      setSyncError("network");
    });
  }, [backendEnabled]);
  function mutate(operation, message) {
    const ctx = context.current;
    if (ctx.uid && ctx.queue.length >= 500) { notify("quantityLimit"); return; }
    const op = { ...operation, id: operationId() };
    const next = applyShoppingOperation(ctx.data, op);
    if (ctx.uid) {
      ctx.queue.push(op);
      stored(privateKey(ctx.uid), ctx.queue);
      show(ctx, next);
      pumpRef.current(ctx);
    } else { saveGuest(next); show(ctx, next); }
    if (message) notify(message);
  }
  return {
    user, ...data, favoriteCount: data.favorites.length,
    cartCount: data.cart.reduce((count, row) => count + row.quantity, 0),
    syncState: firebaseConfigured ? syncState : "unavailable", syncError, storageUnavailable, toast,
    isFavorite: id => data.favorites.some(value => String(value) === String(id)),
    toggleFavorite(product) {
      const id = typeof product === "object" ? product.id : product;
      if (!validId(id)) return;
      const enabled = !context.current.data.favorites.some(value => String(value) === String(id));
      if (enabled && context.current.data.favorites.length >= 200) { notify("quantityLimit"); return; }
      mutate({ type: "favorite", productId: id, enabled }, enabled ? "addedFavorite" : "removedFavorite");
    },
    addToCart(product) {
      const row = context.current.data.cart.find(item => item.productId === String(product.id));
      if (row?.quantity >= 999 || (!row && context.current.data.cart.length >= 100)) { notify("quantityLimit"); return; }
      mutate({ type: "add", productId: String(product.id), snapshot: photoSnapshot(product) }, "addedCart");
    },
    changeQuantity(id, quantity) {
      const row = context.current.data.cart.find(item => item.productId === String(id));
      if (!row || !Number.isInteger(quantity) || quantity < 1 ||
        quantity > Math.max(999, row.quantity)) return;
      mutate({ type: "quantity", productId: String(id), delta: quantity - row.quantity, snapshot: row.snapshot });
    },
    removeFromCart(id) { mutate({ type: "remove", productId: String(id) }, "removedCart"); },
    clearCart() {
      const ids = context.current.data.cart.map(item => item.productId);
      for (let index = 0; index < ids.length; index += 300) mutate({
        type: "clear", ids: ids.slice(index, index + 300)
      }, index === 0 ? "clearedCart" : undefined);
    },
    retrySync: () => pumpRef.current(context.current),
    async authAction(mode, input) {
      const backend = await getBackend();
      await backend.customerAuthAction(mode, input);
      // Firebase profile updates do not trigger onAuthStateChanged.
      if (mode === "register" && mounted.current) setUser(value => value ? { ...value, displayName: input.name?.trim() || value.displayName } : value);
    },
    async logout() {
      const backend = await getBackend();
      return backend.customerLogout();
    },
    dismissToast: () => setToast(null)
  };
}
