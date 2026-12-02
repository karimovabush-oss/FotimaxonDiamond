import assert from "node:assert/strict";
import test from "node:test";
import {
  getProductImageUrlIssue, isPublicProductImageUrl, productInputSchema
} from "../shared/productSchema.js";
import { EMPTY_FORM, validateProductForm } from "../src/admin/productForm.js";
import { getPhotoUrlMessages } from "../src/admin/photoUrlMessages.js";

const validForm = imageUrl => ({
  ...EMPTY_FORM,
  names: { ru: "Тестовое изделие", en: "Test item", uz: "Sinov buyumi" },
  category: "Rings", sku: "TEST-URL-001", priceAmount: "100", priceCurrency: "USD",
  imageUrl
});

test("public HTTPS image URLs pass while HTTP and Replit Preview hosts are rejected", () => {
  assert.equal(isPublicProductImageUrl("https://cdn.example.test/ring.webp"), true);
  assert.equal(getProductImageUrlIssue("http://cdn.example.test/ring.webp"), "https");
  for (const host of [
    "replit.dev", "workspace.replit.dev", "workspace.pike.replit.dev",
    "replit.app", "workspace.replit.app"
  ]) {
    assert.equal(getProductImageUrlIssue(`https://${host}/photo.png`), "private");
  }
});

test("photo-less drafts validate and published records require an image URL", () => {
  const draft = productInputSchema.safeParse({
    names: { ru: "Черновик", en: "Draft", uz: "Qoralama" },
    descriptions: { ru: "", en: "", uz: "" }, characteristics: { ru: "", en: "", uz: "" },
    brand: "Fotimaxon Diamond", category: "Rings", sku: "TEST-DRAFT-URL",
    priceAmount: null, priceCurrency: null, imageUrl: "", gemstones: [],
    availability: "in_stock", published: false, sortOrder: 0
  });
  assert.equal(draft.success, true);
  const published = productInputSchema.safeParse({ ...draft.data, published: true });
  assert.equal(published.success, false);

  assert.equal(validateProductForm(validForm(""), {
    isNew: false, mode: "draft", published: false
  }).ok, true);
  const blocked = validateProductForm(validForm(""), {
    isNew: true, mode: "published", published: true, photoMessages: getPhotoUrlMessages("uz")
  });
  assert.equal(blocked.ok, false);
  assert.match(blocked.errors.imageUrl, /HTTPS/);
});

test("photo URL guidance is available in Russian, Uzbek and English", () => {
  for (const language of ["ru", "uz", "en"]) {
    const copy = getPhotoUrlMessages(language);
    assert.ok(copy.label.length > 3);
    assert.ok(copy.hint.toLowerCase().includes("https") || language === "uz");
    assert.ok(copy.loadError.length > 5);
  }
});
