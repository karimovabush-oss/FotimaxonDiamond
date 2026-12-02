import { cartTotals, formatMinor } from "./shoppingData.js";

export const CHECKOUT_DRAFT_KEY = "fotimaxon-checkout-draft";
export const TELEGRAM_CONTACT_URL = "https://t.me/fotimaxon_gold";
const getSessionStorage = () => {
  try { return globalThis.sessionStorage; } catch { return null; }
};

export function snapshotCheckoutRows(rows) {
  return rows.map(row => {
    const product = row.product || row.snapshot || {};
    return {
      productId: String(row.productId),
      quantity: row.quantity,
      product: {
        names: Object.fromEntries(["ru", "en", "uz"].map(language =>
          [language, String(product.names?.[language] || product.names?.ru || product.name || "").slice(0, 160)])),
        sku: typeof product.sku === "string" ? product.sku.slice(0, 100) : null,
        priceAmount: Number.isFinite(product.priceAmount) ? product.priceAmount : null,
        priceCurrency: product.priceCurrency || null,
        imageUrl: String(product.imageUrl || product.image || "").slice(0, 2048)
      }
    };
  });
}

export function sameCheckoutRows(left, right) {
  if (left.length !== right.length) return false;
  return left.every((row, index) => {
    const a = row.product || row.snapshot || {};
    const b = right[index].product || right[index].snapshot || {};
    return String(row.productId) === String(right[index].productId) &&
      row.quantity === right[index].quantity &&
      ["ru", "en", "uz"].every(language => (a.names?.[language] || "") === (b.names?.[language] || "")) &&
      a.sku === b.sku && a.priceAmount === b.priceAmount &&
      a.priceCurrency === b.priceCurrency && a.imageUrl === b.imageUrl;
  });
}

export function normalizeCheckoutPhone(value) {
  const input = String(value || "").trim();
  if (!input || !/^[+\d\s().-]+$/.test(input) || (input.match(/\+/g) || []).length > 1 ||
      (input.includes("+") && !input.startsWith("+"))) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.length === 9 && !input.startsWith("+")) digits = `998${digits}`;
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

export function validateCheckoutContact({ name, phone }) {
  const trimmedName = String(name || "").trim().replace(/\s+/g, " ");
  if (trimmedName.length < 3 || trimmedName.length > 100 || trimmedName.split(/\s+/).length < 2 ||
      /[\u0000-\u001f\u007f]/.test(trimmedName)) return { ok: false, error: "name" };
  const normalizedPhone = normalizeCheckoutPhone(phone);
  if (!normalizedPhone) return { ok: false, error: "phone" };
  return { ok: true, value: { name: trimmedName, phone: normalizedPhone } };
}

export function buildCheckoutMessage({ rows, language = "ru", name, phone, fulfillment, comment = "" }) {
  const translations = {
    ru: {
      title: "Заявка Fotimaxon Diamond", name: "Имя", phone: "Телефон", fulfillment: "Способ получения", pickup: "Самовывоз",
      delivery: "Доставка — детали согласовать с менеджером", sku: "Артикул", qty: "Количество",
      total: "Итого", ask: "Цена по запросу", comment: "Комментарий",
      unknown: "Окончательное наличие и стоимость подтвердит менеджер."
    },
    en: {
      title: "Fotimaxon Diamond enquiry", name: "Name", phone: "Phone", fulfillment: "Collection", pickup: "Store pickup",
      delivery: "Delivery — details to be agreed with the manager", sku: "SKU", qty: "Quantity",
      total: "Total", ask: "Price on request", comment: "Comment",
      unknown: "The manager will confirm final availability and pricing."
    },
    uz: {
      title: "Fotimaxon Diamond so‘rovi", name: "Ism", phone: "Telefon", fulfillment: "Olish usuli", pickup: "Do‘kondan olib ketish",
      delivery: "Yetkazib berish — tafsilotlar menejer bilan kelishiladi", sku: "Artikul", qty: "Miqdor",
      total: "Jami", ask: "Narx so‘rov bo‘yicha", comment: "Izoh",
      unknown: "Yakuniy mavjudlik va narxni menejer tasdiqlaydi."
    }
  }[language] || null;
  const t = translations || {
    title: "Fotimaxon Diamond enquiry", name: "Name", phone: "Phone", fulfillment: "Collection", pickup: "Store pickup",
    delivery: "Delivery — details to be agreed with the manager", sku: "SKU", qty: "Quantity",
    total: "Total", ask: "Price on request", comment: "Comment",
    unknown: "The manager will confirm final availability and pricing."
  };
  const lines = rows.map((row, index) => {
    const product = row.product || row.snapshot || {};
    const title = product.names?.[language] || product.names?.ru || product.name || "—";
    const price = product.priceAmount == null || !product.priceCurrency
      ? t.ask
      : formatMinor(
        String(BigInt(Math.round(product.priceAmount * 100)) * BigInt(row.quantity)),
        product.priceCurrency, language
      );
    return `${index + 1}. ${title}\n${t.sku}: ${product.sku || "—"} · ${t.qty}: ${row.quantity}\n${price}`;
  });
  const { totals, hasUnknown } = cartTotals(rows);
  return [
    t.title,
    ...lines,
    ...totals.map(total => `${t.total}: ${formatMinor(total.cents, total.currency, language)}`),
    `${t.name}: ${name}`,
    `${t.phone}: ${phone}`,
    `${t.fulfillment}: ${fulfillment === "delivery" ? t.delivery : t.pickup}`,
    comment.trim() ? `${t.comment}: ${comment.trim()}` : "",
    hasUnknown ? t.unknown : ""
  ].filter(Boolean).join("\n\n");
}

export function buildTelegramUrl(message) {
  const url = new URL(TELEGRAM_CONTACT_URL);
  url.searchParams.set("text", message);
  return url.toString();
}

export function readCheckoutDraft(storage = getSessionStorage()) {
  try {
    const draft = JSON.parse(storage?.getItem(CHECKOUT_DRAFT_KEY) || "null");
    if (!draft || typeof draft !== "object") return null;
    const allowedSteps = ["cart", "contact", "review", "return", "success"];
    return {
      step: allowedSteps.includes(draft.step) ? draft.step : "cart",
      name: typeof draft.name === "string" ? draft.name.slice(0, 100) : "",
      phone: typeof draft.phone === "string" ? draft.phone.slice(0, 40) : "+998",
      fulfillment: draft.fulfillment === "delivery" ? "delivery" : "pickup",
      comment: typeof draft.comment === "string" ? draft.comment.slice(0, 500) : "",
      rows: Array.isArray(draft.rows) ? draft.rows.slice(0, 100) : []
    };
  } catch { return null; }
}

export function saveCheckoutDraft(draft, storage = getSessionStorage()) {
  try {
    storage?.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify({
      step: draft.step,
      name: String(draft.name || "").slice(0, 100),
      phone: String(draft.phone || "").slice(0, 40),
      fulfillment: draft.fulfillment === "delivery" ? "delivery" : "pickup",
      comment: String(draft.comment || "").slice(0, 500),
      rows: Array.isArray(draft.rows) ? draft.rows.slice(0, 100) : []
    }));
    return true;
  } catch { return false; }
}

export function clearCheckoutDraft(storage = getSessionStorage()) {
  try { storage?.removeItem(CHECKOUT_DRAFT_KEY); } catch { /* Draft is session-only convenience. */ }
}
