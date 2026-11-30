import { expect, test, request } from "@playwright/test";
import { spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import net from "node:net";
const testAdminUsername = process.env.PLAYWRIGHT_ADMIN_USERNAME;
const testAdminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD;

async function reservePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function startIsolatedApi(extraEnv) {
  const port = await reservePort();
  const child = spawn(process.execPath, ["server/index.js"], {
    cwd: process.cwd(),
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "test",
      CATALOG_ADAPTER: "memory",
      ALLOW_DEMO_CATALOG: "true",
      DATABASE_URL: "",
      PORT: String(port),
      ...extraEnv
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => { stderr += chunk; });

  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!ready) {
    child.kill("SIGTERM");
    throw new Error(`Test API did not start. ${stderr}`);
  }
  return {
    baseURL: `http://127.0.0.1:${port}`,
    child,
    close: async () => {
      child.kill("SIGTERM");
      await new Promise((resolve) => {
        if (child.exitCode !== null) return resolve();
        child.once("exit", resolve);
        setTimeout(resolve, 1500).unref();
      });
    }
  };
}

test("brand naming, address and slogan stay localized in RU, EN and UZ", async ({ page }) => {
  const expected = {
    ru: { nav: "О бренде", heading: "О бренде", slogan: "Создано, чтобы сиять.", store: "Адрес магазина" },
    en: { nav: "About the Brand", heading: "About the Brand", slogan: "Made to shine.", store: "Store Address" },
    uz: { nav: "Brend haqida", heading: "Brend haqida", slogan: "Porlash uchun yaratilgan.", store: "Do‘kon manzili" }
  };

  for (const language of ["ru", "en", "uz"]) {
    await page.goto("/#/");
    await page.locator(".language-switcher button").filter({ hasText: language.toUpperCase() }).click();
    await expect(page.locator(".hero-brand-slogan")).toHaveText(expected[language].slogan);
    await expect(page.locator(".desktop-nav-right a[href='#/about']")).toHaveText(expected[language].nav);

    await page.goto("/#/about");
    await expect(page.locator("main h1")).toContainText(expected[language].heading);
    await expect(page.locator(".story-brand-slogan")).toHaveText(expected[language].slogan);

    await page.goto("/#/contacts");
    await expect(page.locator(".contact-card-button .contact-card-label")).toHaveText(expected[language].store);
  }
});

test("map chooser opens, closes, shows the confirmed address and uses four distinct maps", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/contacts");
  await page.locator(".contact-card-button").click();
  const dialog = page.getByRole("dialog", { name: "Выберите карту" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Vosiq Mirzo");
  await expect(dialog).toContainText("Ташкент, Чиланзарский район, проспект Бунёдкор, 15/1");

  const providerLinks = dialog.locator(".map-provider-link");
  await expect(providerLinks).toHaveCount(4);
  const hrefs = await providerLinks.evaluateAll((links) => links.map((link) => link.href));
  expect(new Set(hrefs.map((href) => new URL(href).hostname)).size).toBe(4);
  expect(hrefs[0]).toBe("https://yandex.uz/maps/org/vosiq_mirzo/45782225576/");
  expect(hrefs[1]).toContain("google.com/maps/search/");
  expect(hrefs[2]).toContain("maps.apple.com/");
  expect(hrefs[3]).toContain("2gis.uz/tashkent/search/");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.locator(".contact-card-button").click();
  await page.locator(".map-chooser-close").click();
  await expect(page.locator(".map-chooser")).toHaveCount(0);
});

test("map chooser is localized and fits a phone viewport", async ({ page }) => {
  await page.goto("/#/contacts");
  await page.locator(".language-switcher button").filter({ hasText: "UZ" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".contact-card-button").click();
  await expect(page.getByRole("dialog", { name: "Xaritani tanlang" })).toBeVisible();
  await expect(page.locator(".map-chooser")).toContainText("Toshkent, Chilonzor tumani, Bunyodkor shoh ko‘chasi, 15/1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press("Escape");
});

test("admin route shows the protected login and existing catalog", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#/admin");
  await expect(page.getByRole("heading", { name: "Управление ассортиментом" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Вход администратора" })).toBeVisible();
  await page.getByLabel("Имя пользователя").fill(testAdminUsername);
  await page.getByLabel("Пароль").fill(testAdminPassword);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.locator(".admin-workspace")).toBeVisible();
  await expect(page.locator(".admin-product-row")).toHaveCount(12);
  await page.getByRole("button", { name: "Добавить изделие" }).click();
  await expect(page.getByRole("heading", { name: "Новое изделие" })).toBeVisible();
  await expect(page.getByLabel("Название — RU")).toBeVisible();
  await expect(page.getByLabel("Название — EN")).toBeVisible();
  await expect(page.getByLabel("Название — UZ")).toBeVisible();
  await expect(page.getByLabel("Наличие")).toBeVisible();
  await expect(page.getByLabel(/Публикация/)).toBeVisible();
  await page.getByLabel("Название — RU").fill("UI test — draft");
  await page.getByLabel("Название — EN").fill("UI test — draft");
  await page.getByLabel("Название — UZ").fill("UI test — draft");
  await page.getByLabel("Бренд", { exact: true }).fill("Test fixture");
  await page.getByLabel("Категория", { exact: true }).selectOption("Chains");
  await page.getByLabel("URL фотографии").fill("/images/dubai-ring.webp");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Изменения сохранены.");
  const created = page.locator(".admin-product-row").filter({ hasText: "UI test — draft" });
  await expect(created).toContainText("Скрыто");
  await created.getByRole("button", { name: "Редактировать" }).click();
  await page.getByLabel("Наличие", { exact: true }).selectOption("out_of_stock");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(created).toContainText("Нет в наличии");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Вход администратора" })).toBeVisible();
});

test("admin API requires a session and CSRF token before accepting changes", async () => {
  const api = await request.newContext({ baseURL: "http://127.0.0.1:4173" });
  try {
    expect((await api.get("/api/admin/products")).status()).toBe(401);
    const login = await api.post("/api/admin/login", { data: { username: testAdminUsername, password: testAdminPassword } });
    expect(login.status()).toBe(200);
    const sessionCookie = (await api.storageState()).cookies.find((cookie) => cookie.name === "fd_admin_session");
    expect(sessionCookie.httpOnly).toBe(true);
    expect(sessionCookie.sameSite).toBe("Lax");

    const product = {
      names: { ru: "Isolated test product", en: "Isolated test product", uz: "Isolated test product" },
      brand: "Test fixture",
      category: "Rings",
      sku: "",
      priceAmount: null,
      priceCurrency: null,
      descriptions: { ru: "", en: "", uz: "" },
      imageUrl: "/images/dubai-ring.webp",
      gemstones: [],
      availability: "unknown",
      published: false
    };
    expect((await api.post("/api/admin/products", { data: product })).status()).toBe(403);
    const csrfResponse = await api.get("/api/admin/csrf");
    expect(csrfResponse.status()).toBe(200);
    const csrf = (await csrfResponse.json()).token;
    expect((await api.post("/api/admin/products", {
      data: { ...product, category: "not-a-category" },
      headers: { "X-CSRF-Token": csrf }
    })).status()).toBe(400);
  } finally {
    await api.dispose();
  }
});

test("unconfigured admin cannot be unlocked by browser storage and has no login form", async ({ page }) => {
  const apiServer = await startIsolatedApi({});
  try {
    const response = await fetch(`${apiServer.baseURL}/api/admin/status`);
    const status = await response.json();
    expect(status.configured).toBe(false);
    const login = await fetch(`${apiServer.baseURL}/api/admin/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: testAdminUsername, password: testAdminPassword })
    });
    expect(login.status).toBe(503);
    await page.route("**/api/admin/status", (route) => route.fulfill({ json: status }));
    await page.addInitScript(() => localStorage.setItem("isAdmin", "true"));
    await page.goto("/#/admin");
    await expect(page.getByRole("heading", { name: "Админ-панель пока не настроена" })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.locator(".admin-workspace")).toHaveCount(0);
  } finally {
    await apiServer.close();
  }
});

test("login attempts are rate limited in an isolated API", async () => {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(testAdminPassword, Buffer.from(salt, "hex"), 32, {
    N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  }).toString("hex");
  const apiServer = await startIsolatedApi({
    ADMIN_USERNAME: testAdminUsername,
    ADMIN_PASSWORD_HASH: `scrypt$16384$8$1$${salt}$${key}`,
    SESSION_SECRET: randomBytes(32).toString("hex")
  });
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(`${apiServer.baseURL}/api/admin/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: testAdminUsername, password: "invalid-test-attempt" })
      });
      expect(response.status).toBe(401);
    }
    const limited = await fetch(`${apiServer.baseURL}/api/admin/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: testAdminUsername, password: "invalid-test-attempt" })
    });
    expect(limited.status).toBe(429);
  } finally {
    await apiServer.close();
  }
});

test("isolated admin CRUD preserves products and hides unavailable items without deleting them", async () => {
  const username = `crud-${randomBytes(8).toString("hex")}`;
  const password = randomBytes(24).toString("base64url");
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, Buffer.from(salt, "hex"), 32, {
    N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  }).toString("hex");
  const apiServer = await startIsolatedApi({
    ADMIN_USERNAME: username,
    ADMIN_PASSWORD_HASH: `scrypt$16384$8$1$${salt}$${key}`,
    SESSION_SECRET: randomBytes(32).toString("hex")
  });
  const api = await request.newContext({ baseURL: apiServer.baseURL });
  try {
    expect((await api.get("/api/admin/products")).status()).toBe(401);
    expect((await api.post("/api/admin/login", { data: { username, password } })).status()).toBe(200);
    const csrf = (await (await api.get("/api/admin/csrf")).json()).token;

    const productInput = {
      names: { ru: "Isolated test item", en: "Isolated test item", uz: "Isolated test item" },
      brand: "Automated test",
      category: "Rings",
      sku: null,
      priceAmount: null,
      priceCurrency: null,
      descriptions: { ru: "", en: "", uz: "" },
      imageUrl: "/images/dubai-ring.webp",
      gemstones: [],
      availability: "unknown",
      published: false
    };
    const createResponse = await api.post("/api/admin/products", {
      data: productInput,
      headers: { "X-CSRF-Token": csrf }
    });
    expect(createResponse.status()).toBe(201);
    const created = (await createResponse.json()).product;
    expect(created.isDemo).toBe(false);
    expect((await (await api.get("/api/products")).json()).products).toHaveLength(12);

    const publishedInStock = { ...productInput, availability: "in_stock", published: true };
    expect((await api.patch(`/api/admin/products/${created.id}`, {
      data: publishedInStock,
      headers: { "X-CSRF-Token": csrf }
    })).status()).toBe(200);
    const publicProducts = (await (await api.get("/api/products")).json()).products;
    expect(publicProducts).toHaveLength(13);
    expect(publicProducts.some((product) => product.id === created.id)).toBe(true);

    const outOfStock = { ...publishedInStock, availability: "out_of_stock" };
    expect((await api.patch(`/api/admin/products/${created.id}`, {
      data: outOfStock,
      headers: { "X-CSRF-Token": csrf }
    })).status()).toBe(200);
    expect((await (await api.get("/api/products")).json()).products).toHaveLength(12);
    const adminProducts = (await (await api.get("/api/admin/products")).json()).products;
    expect(adminProducts.some((product) => product.id === created.id && product.availability === "out_of_stock")).toBe(true);
    expect((await api.delete(`/api/admin/products/${created.id}`)).status()).toBe(404);
  } finally {
    await api.dispose();
    await apiServer.close();
  }
});

test("production catalog fails closed when no database is configured", async () => {
  const port = await reservePort();
  const child = spawn(process.execPath, ["server/index.js"], {
    cwd: process.cwd(),
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "production",
      PORT: String(port),
      DATABASE_URL: "",
      ALLOW_DEMO_CATALOG: "true"
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      try {
        if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) { ready = true; break; }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(ready).toBe(true);
    const response = await fetch(`http://127.0.0.1:${port}/api/products`);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ code: "CATALOG_NOT_CONFIGURED" });
    const status = await fetch(`http://127.0.0.1:${port}/api/admin/status`);
    expect((await status.json()).configured).toBe(false);
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      if (child.exitCode !== null) return resolve();
      child.once("exit", resolve);
      setTimeout(resolve, 1500).unref();
    });
  }
});
