import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCheckoutMessage, buildTelegramUrl, CHECKOUT_DRAFT_KEY, clearCheckoutDraft,
  normalizeCheckoutPhone, readCheckoutDraft, saveCheckoutDraft, snapshotCheckoutRows,
  validateCheckoutContact, TELEGRAM_CONTACT_URL
} from "../src/customer/checkoutData.js";

test("checkout requires a full name and validates default and international phone formats", () => {
  assert.deepEqual(validateCheckoutContact({ name: "", phone: "+998" }), { ok: false, error: "name" });
  assert.deepEqual(validateCheckoutContact({ name: "Malika", phone: "+998 90 123 45 67" }), { ok: false, error: "name" });
  assert.deepEqual(validateCheckoutContact({ name: "Malika Karimova", phone: "+998" }), { ok: false, error: "phone" });
  assert.equal(normalizeCheckoutPhone("90 123 45 67"), "+998901234567");
  assert.equal(normalizeCheckoutPhone("+1 (202) 555-0123"), "+12025550123");
  assert.equal(normalizeCheckoutPhone("+44 20 7946 0958"), "+442079460958");
  assert.equal(normalizeCheckoutPhone("12-abc-456"), null);
  assert.deepEqual(validateCheckoutContact({
    name: "  Malika   Karimova ", phone: "+1 (202) 555-0123"
  }), { ok: true, value: { name: "Malika Karimova", phone: "+12025550123" } });
});

test("checkout message includes localized item, SKU, quantity, line total, contact and fulfillment", () => {
  const rows = snapshotCheckoutRows([{
    productId: "piece-1",
    quantity: 2,
    product: {
      names: { ru: "Кольцо", en: "Diamond ring", uz: "Uzuk" },
      sku: "TEST-RING-1", priceAmount: 100.1, priceCurrency: "USD",
      imageUrl: "https://images.example.test/ring.jpg"
    }
  }]);
  const en = buildCheckoutMessage({
    rows, language: "en", name: "Malika Karimova", phone: "+12025550123",
    fulfillment: "delivery", comment: "Please call first."
  });
  assert.match(en, /Fotimaxon Diamond enquiry/);
  assert.match(en, /Diamond ring/);
  assert.match(en, /SKU: TEST-RING-1 · Quantity: 2/);
  assert.match(en, /\$200\.20/);
  assert.match(en, /Name: Malika Karimova/);
  assert.match(en, /Phone: \+12025550123/);
  assert.match(en, /Delivery — details to be agreed with the manager/);
  assert.match(en, /Comment: Please call first\./);

  const ru = buildCheckoutMessage({
    rows, language: "ru", name: "Малика Каримова", phone: "+998901234567",
    fulfillment: "pickup"
  });
  assert.match(ru, /Артикул: TEST-RING-1/);
  assert.match(ru, /Способ получения: Самовывоз/);
});

test("Telegram URL uses only the existing store contact and encodes the complete message", () => {
  const message = "Заявка Fotimaxon Diamond\nSKU: TEST-1 & quantity=2";
  const url = new URL(buildTelegramUrl(message));
  assert.equal(`${url.origin}${url.pathname}`, TELEGRAM_CONTACT_URL);
  assert.equal(url.searchParams.get("text"), message);
  assert.match(url.href, /%D0/);
  assert.ok(!url.href.includes(" "));
});

test("unfinished checkout draft is kept only in session storage and can be cleared explicitly", () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const draft = {
    step: "review", name: "TEST Buyer", phone: "+998 90 123 45 67",
    fulfillment: "pickup", comment: "TEST note", rows: [{ productId: "TEST-item", quantity: 1 }]
  };
  assert.equal(saveCheckoutDraft(draft, storage), true);
  assert.deepEqual(readCheckoutDraft(storage), draft);
  assert.deepEqual([...values.keys()], [CHECKOUT_DRAFT_KEY]);
  clearCheckoutDraft(storage);
  assert.equal(readCheckoutDraft(storage), null);
});
