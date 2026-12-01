export const FAVORITES_KEY = "fotimaxon-favorites";
export const CART_KEY = "fotimaxon-cart";
export const validId = id => (typeof id === "string" || (Number.isSafeInteger(id) && id > 0)) &&
  /^[A-Za-z0-9_-]{1,128}$/.test(String(id));
export const operationId = () => crypto.randomUUID();
export const emptyShopping = () => ({ favorites: [], cart: [] });
export function uniqueIds(values) {
  return [...new Map((Array.isArray(values) ? values : []).filter(validId)
    .map(value => [String(value), value])).values()];
}
export function photoSnapshot(product = {}) {
  return {
    names: Object.fromEntries(["ru", "en", "uz"].map(lang =>
      [lang, String(product.names?.[lang] || product.names?.ru || "").slice(0, 160)])),
    sku: typeof product.sku === "string" ? product.sku.slice(0, 100) : null,
    priceAmount: Number.isFinite(product.priceAmount) && product.priceAmount >= 0 && product.priceAmount <= 999999999999.99
      && ["USD", "UZS", "EUR"].includes(product.priceCurrency)
      ? product.priceAmount : null,
    priceCurrency: ["USD", "UZS", "EUR"].includes(product.priceCurrency) ? product.priceCurrency : null,
    imageUrl: String(product.imageUrl || product.image || "").slice(0, 2048)
  };
}
export function normalizeShopping(value = {}) {
  const cart = new Map();
  for (const entry of Array.isArray(value.cart) ? value.cart : []) {
    if (!validId(entry.productId) || !Number.isInteger(entry.quantity) ||
      entry.quantity < 1 || entry.quantity > 1_000_000) continue;
    const previous = cart.get(String(entry.productId));
    cart.set(String(entry.productId), {
      productId: String(entry.productId), quantity: entry.quantity,
      snapshot: photoSnapshot(entry.snapshot)
    });
    if (previous) cart.get(String(entry.productId)).quantity += previous.quantity;
  }
  return { favorites: uniqueIds(value.favorites), cart: [...cart.values()] };
}
export function applyShoppingOperation(data, op) {
  const next = { favorites: [...data.favorites], cart: data.cart.map(item => ({ ...item })) };
  const id = String(op.productId);
  const index = next.cart.findIndex(item => item.productId === id);
  if (op.type === "import") {
    next.favorites = uniqueIds([...next.favorites, ...op.data.favorites]);
    for (const item of op.data.cart) {
      const existing = next.cart.find(row => row.productId === item.productId);
      if (existing) existing.quantity += item.quantity;
      else next.cart.push({ ...item });
    }
  } else if (op.type === "favorite") {
    next.favorites = next.favorites.filter(value => String(value) !== id);
    if (op.enabled) next.favorites.push(op.productId);
  } else if (op.type === "add") {
    if (index >= 0) next.cart[index].quantity += op.amount || 1;
    else next.cart.push({ productId: id, quantity: op.amount || 1, snapshot: op.snapshot });
  } else if (op.type === "quantity" && index >= 0) {
    next.cart[index].quantity = Math.max(1, next.cart[index].quantity + op.delta);
  } else if (op.type === "remove") next.cart = next.cart.filter(item => item.productId !== id);
  else if (op.type === "clear") next.cart = [];
  return next;
}
export function resolveCart(cart, products, catalogState) {
  return cart.map(entry => {
    const product = products.find(item => String(item.id) === String(entry.productId));
    return { ...entry, product: product || null,
      available: Boolean(product && catalogState === "ready" &&
        product.published !== false && product.availability === "in_stock") };
  });
}
export function cartTotals(rows) {
  const totals = new Map();
  let hasUnknown = false;
  for (const row of rows) {
    const product = row.product || row.snapshot;
    if (product.priceAmount == null || !product.priceCurrency) { hasUnknown = true; continue; }
    const cents = BigInt(Math.round(product.priceAmount * 100)) * BigInt(row.quantity);
    totals.set(product.priceCurrency, (totals.get(product.priceCurrency) || 0n) + cents);
  }
  return { totals: [...totals].map(([currency, cents]) => ({ currency, cents: String(cents) })), hasUnknown };
}
export function formatMinor(cents, currency, language) {
  const value = BigInt(cents);
  return new Intl.NumberFormat(language === "uz" ? "uz-UZ" : language === "en" ? "en-US" : "ru-RU",
    { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .formatToParts(value / 100n).map(part => part.type === "fraction"
      ? (value % 100n).toString().padStart(2, "0") : part.value).join("");
}
export function buildInquiry(rows, language) {
  const words = {
    ru: ["Заявка Fotimaxon Diamond", "Артикул", "Количество", "По запросу", "Итого", "Часть цен требует уточнения", "Просьба подтвердить наличие и стоимость."],
    en: ["Fotimaxon Diamond inquiry", "SKU", "Quantity", "On request", "Total", "Some prices require confirmation", "Please confirm availability and prices."],
    uz: ["Fotimaxon Diamond so‘rovi", "Artikul", "Miqdor", "So‘rov bo‘yicha", "Jami", "Ayrim narxlarni aniqlashtirish kerak", "Mavjudlik va narxlarni tasdiqlashingizni so‘rayman."]
  }[language] || [];
  const lines = rows.map((row, index) => {
    const product = row.product || row.snapshot;
    const name = product.names?.[language] || product.names?.ru || product.name || "—";
    const price = product.priceAmount == null || !product.priceCurrency ? words[3]
      : formatMinor(String(BigInt(Math.round(product.priceAmount * 100)) * BigInt(row.quantity)), product.priceCurrency, language);
    return `${index + 1}. ${name}\n${words[1]}: ${product.sku || "—"} · ${words[2]}: ${row.quantity}\n${price}`;
  });
  const { totals, hasUnknown } = cartTotals(rows);
  return [words[0], ...lines, ...totals.map(total =>
    `${words[4]}: ${formatMinor(total.cents, total.currency, language)}`),
  hasUnknown ? words[5] : "", words[6]].filter(Boolean).join("\n\n");
}
