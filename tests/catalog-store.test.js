import assert from "node:assert/strict";
import test from "node:test";
import { createCatalogStore } from "../src/lib/catalogStore.js";

test("the same catalog snapshot and Firestore subscription survive client-route changes", async () => {
  let subscribeCount = 0;
  let stopCount = 0;
  let publishProducts;
  const store = createCatalogStore({
    readCache: () => [],
    cacheRecords: () => {},
    subscribe: (onProducts) => {
      subscribeCount += 1;
      publishProducts = onProducts;
      return () => { stopCount += 1; };
    }
  });

  store.start();
  await Promise.resolve();
  for (const _route of ["favorites", "cart", "account", "catalog"]) store.start();

  assert.equal(subscribeCount, 1);
  publishProducts([{ id: "public-item" }]);
  assert.equal(store.getSnapshot().status, "ready");
  assert.equal(store.getSnapshot().records[0].id, "public-item");
  assert.equal(stopCount, 0);

  store.stop();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(stopCount, 1);
});

test("StrictMode-style immediate stop and restart keeps one listener", async () => {
  let subscribeCount = 0;
  let stopCount = 0;
  const store = createCatalogStore({
    readCache: () => [],
    cacheRecords: () => {},
    subscribe: () => {
      subscribeCount += 1;
      return () => { stopCount += 1; };
    }
  });

  store.start();
  store.stop();
  store.start();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(subscribeCount, 1);
  assert.equal(stopCount, 0);
  store.stop();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(stopCount, 1);
});

test("a cached public catalog remains available while Firestore refreshes", () => {
  const cached = [{ id: "cached-public-item" }];
  const store = createCatalogStore({
    readCache: () => cached,
    cacheRecords: () => {},
    subscribe: () => () => {}
  });

  assert.equal(store.getSnapshot().status, "loading");
  assert.deepEqual(store.getSnapshot().records, cached);
});

test("explicit checkout refresh updates the shared catalog snapshot without adding a listener", async () => {
  let subscribeCount = 0;
  let refreshCount = 0;
  const store = createCatalogStore({
    readCache: () => [],
    cacheRecords: () => {},
    subscribe: () => { subscribeCount += 1; return () => {}; },
    fetchCatalog: async () => {
      refreshCount += 1;
      return [{ id: "TEST-current", published: true, availability: "in_stock" }];
    }
  });
  store.start();
  await Promise.resolve();

  const fresh = await store.refresh();
  assert.equal(refreshCount, 1);
  assert.equal(subscribeCount, 1);
  assert.equal(fresh.status, "ready");
  assert.equal(fresh.records[0].id, "TEST-current");
  store.stop();
  await new Promise(resolve => setTimeout(resolve, 5));
});
