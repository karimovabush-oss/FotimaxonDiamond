import { demoProducts } from "../../shared/catalogSeed.js";

export function subscribeCatalog(onProducts) {
  onProducts(demoProducts.map(item => ({
    id: item.id, names: { ru: item.name, en: item.name, uz: item.name },
    brand: item.brand, category: item.type, sku: null,
    priceAmount: null, priceCurrency: null, descriptions: item.desc,
    imageUrl: item.image, gemstones: [...item.stones], characteristics: {},
    availability: "unknown", published: true, isDemo: true, sortOrder: item.id
  })));
  return () => {};
}

export async function fetchCatalog() {
  return demoProducts.map(item => ({
    id: item.id, names: { ru: item.name, en: item.name, uz: item.name },
    brand: item.brand, category: item.type, sku: null,
    priceAmount: null, priceCurrency: null, descriptions: item.desc,
    imageUrl: item.image, gemstones: [...item.stones], characteristics: {},
    availability: "unknown", published: true, isDemo: true, sortOrder: item.id
  }));
}
