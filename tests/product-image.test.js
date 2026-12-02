import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeProductImageUrl } from "../src/lib/productImage.js";

test("production image URLs reject Replit Preview hosts", () => {
  assert.equal(sanitizeProductImageUrl("https://workspace.replit.dev/photo.png"), "");
  assert.equal(sanitizeProductImageUrl("https://workspace.pike.replit.dev/photo.png"), "");
  assert.equal(sanitizeProductImageUrl("https://replit.dev/photo.png"), "");
  assert.equal(sanitizeProductImageUrl("https://workspace.replit.app/photo.png"), "");
});

test("Preview can retain its own image URLs without changing normal public URLs", () => {
  const preview = "https://workspace.replit.dev/photo.png";
  const publicPhoto = "https://cdn.example.org/products/item.webp";
  assert.equal(sanitizeProductImageUrl(preview, { allowPreview: true }), preview);
  assert.equal(sanitizeProductImageUrl(publicPhoto), publicPhoto);
});

test("the known Preview logo is never presented as a product photo", () => {
  assert.equal(sanitizeProductImageUrl("https://workspace.replit.dev/brand-full.png", {
    allowPreview: true
  }), "");
});
