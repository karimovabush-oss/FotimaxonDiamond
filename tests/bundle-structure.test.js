import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("Auth and admin remain lazy while the initial catalog uses modular Firestore", () => {
  const app = source("../src/App.jsx");
  const customerHook = source("../src/customer/useCustomer.js");
  const publicCatalog = source("../src/lib/firebaseCatalogPublic.js");
  const auth = source("../src/lib/firebaseAuth.js");

  assert.match(app, /lazy\(\(\)\s*=>\s*import\("\.\/customer\/AdminRoute\.jsx"\)\)/);
  assert.match(app, /lazy\(\(\)\s*=>\s*import\("\.\/customer\/CustomerPages\.jsx"\)/);
  assert.match(customerHook, /import\("\.\/firebaseCustomer\.js"\)/);
  assert.match(publicCatalog, /from "firebase\/firestore"/);
  assert.doesNotMatch(publicCatalog, /firebase\/auth|compat|firebase\/firestore\/lite/);
  assert.match(auth, /from "firebase\/auth"/);
  assert.doesNotMatch(auth, /compat|firebase\/auth\/dist/);
});
