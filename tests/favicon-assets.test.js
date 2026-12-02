import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const publicDir = new URL("../public/", import.meta.url);
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function pngDimensions(fileName) {
  const bytes = readFileSync(new URL(fileName, publicDir));
  assert.deepEqual(bytes.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("favicon link group selects the brand PNG/ICO assets and canonical host", () => {
  const links = [...indexHtml.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag);
  const icons = links.filter(tag => /\brel=["'](?:icon|apple-touch-icon)["']/.test(tag));
  assert.equal(icons.length, 5);
  for (const asset of [
    "/favicon-120.png", "/favicon-32.png", "/favicon-16.png",
    "/favicon.ico", "/apple-touch-icon.png"
  ]) {
    assert.equal(icons.filter(tag => tag.includes(`href="${asset}"`)).length, 1);
    assert.equal(existsSync(new URL(asset.slice(1), publicDir)), true);
  }
  assert.doesNotMatch(icons.join("\n"), /favicon\.svg/);
  assert.match(indexHtml, /rel="canonical" href="https:\/\/fotimaxondiamond\.uz\/"/);
});

test("PNG site icons have the requested square dimensions", () => {
  assert.deepEqual(pngDimensions("favicon-120.png"), [120, 120]);
  assert.deepEqual(pngDimensions("favicon-32.png"), [32, 32]);
  assert.deepEqual(pngDimensions("favicon-16.png"), [16, 16]);
  assert.deepEqual(pngDimensions("apple-touch-icon.png"), [180, 180]);
  assert.deepEqual(pngDimensions("favicon.png"), [128, 128]);
});

test("ICO contains multiple standard raster sizes", () => {
  const ico = readFileSync(new URL("favicon.ico", publicDir));
  assert.equal(ico.readUInt16LE(0), 0, "reserved field");
  assert.equal(ico.readUInt16LE(2), 1, "icon resource type");
  const count = ico.readUInt16LE(4);
  assert.ok(count >= 3, "ICO should contain multiple sizes");
  const sizes = Array.from({ length: count }, (_, index) => {
    const offset = 6 + index * 16;
    const width = ico[offset] || 256;
    const height = ico[offset + 1] || 256;
    return `${width}x${height}`;
  });
  for (const size of ["16x16", "32x32", "48x48", "64x64", "128x128", "256x256"]) {
    assert.ok(sizes.includes(size), `ICO must contain ${size}`);
  }
});
