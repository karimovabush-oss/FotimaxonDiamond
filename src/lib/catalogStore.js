import { cachePublicCatalog, readCatalogCache } from "../customer/catalogCache.js";

export function createCatalogStore({
  subscribe = (...args) => import("./catalog.js").then(module => module.subscribeCatalog(...args)),
  fetchCatalog = () => import("./catalog.js").then(module => module.fetchCatalog()),
  readCache = readCatalogCache,
  cacheRecords = cachePublicCatalog
} = {}) {
  const cached = readCache();
  let snapshot = {
    records: Array.isArray(cached) ? cached : [],
    status: cached?.length ? "loading" : "idle",
    error: null
  };
  const listeners = new Set();
  let started = false;
  let generation = 0;
  let stopToken = 0;
  let stopTimer = null;
  let unsubscribe = null;

  const publish = next => {
    snapshot = next;
    listeners.forEach(listener => listener());
  };

  const start = () => {
    if (stopTimer) clearTimeout(stopTimer);
    stopTimer = null;
    stopToken += 1;
    if (started) return;
    started = true;
    const currentGeneration = ++generation;
    publish({ ...snapshot, status: "loading", error: null });

    let subscription;
    try {
      subscription = subscribe(records => {
        if (!started || currentGeneration !== generation) return;
        const safeRecords = Array.isArray(records) ? records : [];
        cacheRecords(safeRecords);
        publish({ records: safeRecords, status: "ready", error: null });
      }, error => {
        if (!started || currentGeneration !== generation) return;
        publish({ ...snapshot, status: "error", error });
      });
    } catch (error) {
      started = false;
      publish({ ...snapshot, status: "error", error });
      return;
    }

    Promise.resolve(subscription).then(stop => {
      if (!started || currentGeneration !== generation) {
        stop?.();
        return;
      }
      unsubscribe = typeof stop === "function" ? stop : null;
    }).catch(error => {
      if (!started || currentGeneration !== generation) return;
      started = false;
      publish({ ...snapshot, status: "error", error });
    });
  };

  const stop = () => {
    const token = ++stopToken;
    // StrictMode replays effects during development. Deferring teardown by one
    // event-loop turn lets its immediate remount retain the same listener.
    if (stopTimer) clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      if (token !== stopToken) return;
      stopTimer = null;
      started = false;
      generation += 1;
      const current = unsubscribe;
      unsubscribe = null;
      current?.();
    }, 0);
  };

  const retry = () => {
    if (stopTimer) clearTimeout(stopTimer);
    stopTimer = null;
    stopToken += 1;
    started = false;
    generation += 1;
    unsubscribe?.();
    unsubscribe = null;
    publish({ ...snapshot, status: "loading", error: null });
    start();
  };

  const refresh = async () => {
    try {
      const records = await fetchCatalog();
      const safeRecords = Array.isArray(records) ? records : [];
      cacheRecords(safeRecords);
      publish({ records: safeRecords, status: "ready", error: null });
      return snapshot;
    } catch (error) {
      // A failed explicit refresh must not tear down a still-valid shared
      // snapshot/listener. The checkout caller receives the rejection itself.
      publish({ ...snapshot, error });
      throw error;
    }
  };

  return {
    getSnapshot: () => snapshot,
    subscribeState(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start,
    stop,
    retry,
    refresh
  };
}

const catalogStore = createCatalogStore();

export const getCatalogSnapshot = () => catalogStore.getSnapshot();
export const subscribeToCatalogState = listener => catalogStore.subscribeState(listener);
export const startCatalogStore = () => catalogStore.start();
export const stopCatalogStore = () => catalogStore.stop();
export const retryCatalogStore = () => catalogStore.retry();
export const refreshCatalogStore = () => catalogStore.refresh();
