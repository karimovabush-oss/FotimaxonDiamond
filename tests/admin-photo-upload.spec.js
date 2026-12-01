import { expect, test } from "@playwright/test";
import { fillProductBasics, signInAdmin } from "./admin-helpers.js";

const secureUrl = "https://res.cloudinary.com/test-fotimaxon/image/upload/v123/fotimaxon/products/test-photo.jpg";
const success = {
  event: "success",
  info: { secure_url: secureUrl, resource_type: "image", format: "jpg",
    bytes: 12000, public_id: "fotimaxon/products/test-photo" }
};

// No real Cloudinary account, uploaded files or quota usage. The application
// still performs real Firebase Auth / role reads against the local emulator.
const widgetMock = `
window.cloudinary = {
  createUploadWidget(options, callback) {
    window.__photoWidgetSequence = (window.__photoWidgetSequence || 0) + 1;
    window.__photoWidget = { options, callback, opened: false, sequence: window.__photoWidgetSequence };
    return {
      open(source) { window.__photoWidget.opened = source === "local"; },
      destroy() { window.__photoWidget.destroyed = true; }
    };
  }
};`;

test.beforeEach(async ({ page }) => {
  await page.route("https://upload-widget.cloudinary.com/latest/global/all.js",
    route => route.fulfill({ contentType: "text/javascript", body: widgetMock }));
  // Defense against accidental uploads if a test or SDK mock changes.
  await page.route("https://api.cloudinary.com/**", route => route.abort());
  await page.route("https://res.cloudinary.com/**", route => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#173d31"/></svg>'
  }));
});

async function createForm(page) {
  await signInAdmin(page);
  await page.getByRole("button", { name: "Добавить изделие", exact: true }).click();
}
async function openWidget(page, name = "Загрузить фото") {
  const previous = await page.evaluate(() => window.__photoWidgetSequence || 0);
  await page.getByRole("button", { name, exact: true }).click();
  await expect.poll(() => page.evaluate(previous =>
    Boolean(window.__photoWidget?.opened && window.__photoWidget.sequence > previous), previous)).toBe(true);
}
async function emit(page, result) {
  await page.evaluate(result => window.__photoWidget.callback(null, result), result);
}
async function records(page) {
  return page.evaluate(async () => (await import("/src/lib/firebaseCatalog.js")).loadAdminProducts());
}

test("anonymous and non-admin users cannot see or invoke upload", async ({ page }) => {
  let scriptRequests = 0;
  page.on("request", request => { if (request.url().includes("upload-widget.cloudinary.com")) scriptRequests++; });
  await page.goto("/#/admin");
  await expect(page.getByRole("button", { name: "Войти", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Загрузить фото", exact: true })).toHaveCount(0);
  const denied = await page.evaluate(async () => {
    const { startProductImageUpload } = await import("/src/lib/cloudinaryUpload.js");
    return new Promise(resolve => {
      startProductImageUpload({ onError: resolve, onClose() {} });
    });
  });
  expect(denied).toContain("Доступ");
  await page.getByLabel("Email", { exact: true }).fill(process.env.PLAYWRIGHT_USER_EMAIL);
  await page.getByLabel("Пароль", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Загрузить фото", exact: true })).toHaveCount(0);
  expect(scriptRequests).toBe(0);
});

test("an authorized admin without preset sees an honest disabled control", async ({ page }) => {
  // 4173 uses the same Auth emulator but explicitly blank Cloudinary config.
  await page.goto("http://127.0.0.1:4173/#/admin");
  await page.getByLabel("Email", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_USERNAME);
  await page.getByLabel("Пароль", { exact: true }).fill(process.env.PLAYWRIGHT_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.locator(".admin-skeleton-list")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Добавить изделие", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Добавить изделие", exact: true }).click();
  await expect(page.getByRole("button", { name: "Загрузить фото", exact: true })).toBeDisabled();
  await expect(page.getByText("Загрузка фотографий пока не подключена.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Ссылка на фотографию", { exact: true })).toBeHidden();
  await expect(page.locator('script[src*="upload-widget.cloudinary.com"]')).toHaveCount(0);
});

test("successful callback fills the form, not Firestore, until explicit save", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await createForm(page);
  const sku = "TEST-PHOTO-CALLBACK";
  await fillProductBasics(page, { name: "TEST Загрузка фотографии", sku });
  const input = page.getByLabel("Ссылка на фотографию", { exact: true });
  await openWidget(page, "Заменить фото");
  const options = await page.evaluate(() => {
    const { options } = window.__photoWidget;
    return {
      sources: options.sources, resourceType: options.resourceType, folder: options.folder,
      asset_folder: options.asset_folder, formats: options.clientAllowedFormats,
      max: options.maxImageFileSize, multiple: options.multiple, cropping: options.cropping
    };
  });
  expect(options).toEqual({
    sources: ["local"], resourceType: "image", folder: "fotimaxon/products",
    asset_folder: "fotimaxon/products", formats: ["jpg", "jpeg", "png", "webp"],
    max: 8_000_000, multiple: false, cropping: false
  });
  await expect(page.getByRole("button", { name: "Сохранить", exact: true })).toBeDisabled();
  await expect(input).toHaveValue("/images/dubai-ring.webp");
  expect((await records(page)).some(item => item.sku === sku)).toBe(false);
  const preBatch = await page.evaluate(() => new Promise(resolve => {
    window.__photoWidget.options.preBatch(resolve, { files: [
      { name: "photo.jpg", type: "image/jpeg", size: 12000 }
    ] });
  }));
  expect(preBatch).toBeUndefined();
  await emit(page, { event: "queues-start" });
  await expect(page.locator(".admin-photo-input__status")).toContainText("Загружаем фотографию…");
  await page.evaluate(result => {
    const callback = window.__photoWidget.callback;
    const pending = callback(null, result);
    callback(null, { event: "close" });
    return pending;
  }, success);
  await expect(input).toHaveValue(secureUrl);
  await expect(page.getByRole("button", { name: "Сохранить", exact: true })).toBeEnabled();
  expect((await records(page)).some(item => item.sku === sku)).toBe(false);
  await expect(page.locator(".admin-photo-input__image img")).toHaveAttribute(
    "src", secureUrl.replace("/upload/", "/upload/f_auto,q_auto:good/"));
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await expect(page.locator(".admin-product-form")).toHaveCount(0);
  const stored = (await records(page)).find(item => item.sku === sku);
  expect(stored.imageUrl).toBe(secureUrl);
  expect(stored.published).toBe(false);
  expect(errors).toEqual([]);
});

test("cancel, quota error, clear and late callback never replace the saved form photo", async ({ page }) => {
  await createForm(page);
  await fillProductBasics(page, { name: "TEST Отмена загрузки", sku: "TEST-PHOTO-CANCEL" });
  const input = page.getByLabel("Ссылка на фотографию", { exact: true });
  await openWidget(page, "Заменить фото");
  await page.getByRole("button", { name: "Закрыть окно", exact: true }).click();
  await emit(page, success);
  await expect(input).toHaveValue("/images/dubai-ring.webp");
  await expect(page.getByRole("button", { name: "Сохранить", exact: true })).toBeEnabled();
  await openWidget(page, "Заменить фото");
  await page.evaluate(() => window.__photoWidget.callback({ status: 429, message: "quota exceeded" }));
  await expect(page.getByRole("alert").filter({ hasText: "Достигнут лимит" })).toBeVisible();
  await expect(input).toHaveValue("/images/dubai-ring.webp");
  await page.getByRole("button", { name: "Убрать фото", exact: true }).click();
  await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "Сохранить как черновик", exact: true }).click();
  await expect(page.locator("#err-image")).toContainText("Добавьте фотографию");
  expect((await records(page)).some(item => item.sku === "TEST-PHOTO-CANCEL")).toBe(false);
});

test("size, format and unsafe success responses are rejected without form changes", async ({ page }) => {
  await createForm(page);
  await fillProductBasics(page, { name: "TEST Проверка формата", sku: "TEST-PHOTO-TYPES" });
  const input = page.getByLabel("Ссылка на фотографию", { exact: true });
  for (const file of [
    { name: "oversize.jpg", type: "image/jpeg", size: 8_000_001 },
    { name: "video.mp4", type: "video/mp4", size: 1024 },
    { name: "vector.svg", type: "image/svg+xml", size: 1024 }
  ]) {
    await openWidget(page, "Заменить фото");
    expect(await page.evaluate(file => new Promise(resolve =>
      window.__photoWidget.options.preBatch(resolve, { files: [file] })), file)).toEqual({ cancel: true });
    await expect(page.locator(".admin-photo-input__error[role=alert]")).toBeVisible();
    await expect(input).toHaveValue("/images/dubai-ring.webp");
  }
  for (const info of [
    { ...success.info, secure_url: secureUrl.replace("https:", "http:") },
    { ...success.info, secure_url: "https://other.example/photo.jpg" },
    { ...success.info, resource_type: "video" },
    { ...success.info, public_id: "wrong-folder/photo" },
    { ...success.info, bytes: 8_000_001 }
  ]) {
    await openWidget(page, "Заменить фото");
    await emit(page, { event: "success", info });
    await expect(page.locator(".admin-photo-input__error[role=alert]")).toBeVisible();
    await expect(input).toHaveValue("/images/dubai-ring.webp");
  }
});

test("role is rechecked before opening and logout invalidates an outstanding upload", async ({ page }) => {
  await createForm(page);
  await page.evaluate(async () => {
    const { getFirebase } = await import("/src/lib/firebase.js");
    const { signOut } = await import("/node_modules/.vite/deps/firebase_auth.js");
    await signOut(getFirebase().auth);
  });
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Загрузить фото", exact: true })).toHaveCount(0);
  await createForm(page);
  await openWidget(page);
  await page.evaluate(async () => {
    const { getFirebase } = await import("/src/lib/firebase.js");
    const { signOut } = await import("/node_modules/.vite/deps/firebase_auth.js");
    await signOut(getFirebase().auth);
  });
  await expect(page.locator(".admin-product-form")).toHaveCount(0);
  await emit(page, success);
  await expect(page.locator(".admin-workspace")).toHaveCount(0);
  expect(await page.evaluate(() => window.__photoWidget.destroyed)).toBe(true);
});

test("photo controls remain visible, keyboard accessible and mobile-sized", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createForm(page);
  await expect(page.locator(".admin-photo-input__details")).not.toHaveAttribute("open", "");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const button = page.getByRole("button", { name: "Загрузить фото", exact: true });
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.locator(".admin-photo-input__details summary").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Ссылка на фотографию", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "generated-artifacts/photo-upload-mobile.jpg", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "generated-artifacts/photo-upload-desktop.jpg", fullPage: true });
});
