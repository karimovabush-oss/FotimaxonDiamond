// A single selected source. Production never imports preview fixtures.
const demoMode = import.meta.env.DEV && import.meta.env.VITE_CATALOG_ADAPTER === "demo";

export async function subscribeCatalog(onProducts, onError) {
  const adapter = demoMode
    ? await import("./previewCatalog.js")
    : await import("./firebaseCatalogPublic.js");
  return adapter.subscribeCatalog(onProducts, onError);
}

export async function fetchCatalog() {
  const adapter = demoMode
    ? await import("./previewCatalog.js")
    : await import("./firebaseCatalogPublic.js");
  return adapter.fetchCatalog();
}
