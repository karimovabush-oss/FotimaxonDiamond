const KEY = "fotimaxon-public-catalog-cache";
export function readCatalogCache() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value.filter(item => item && item.published === true &&
      item.availability === "in_stock" && item.names?.ru && typeof item.imageUrl === "string") : [];
  } catch { return []; }
}
export function cachePublicCatalog(records) {
  try {
    const data = JSON.stringify(records.filter(item => item.published === true && item.availability === "in_stock"));
    if (data.length <= 2_000_000) localStorage.setItem(KEY, data);
  } catch { /* Optional public cache, never authorization or order confirmation. */ }
}
