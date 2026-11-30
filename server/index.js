import { randomBytes, timingSafeEqual } from "node:crypto";
import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pg from "pg";
import { demoProducts } from "../shared/catalogSeed.js";
import { verifyAdminPassword } from "./auth/password.js";
import { productInputSchema } from "./catalog/validation.js";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 3001);
const production = process.env.NODE_ENV === "production";
const testMemory = process.env.NODE_ENV === "test" && process.env.CATALOG_ADAPTER === "memory";
const demoAllowed = !production && process.env.ALLOW_DEMO_CATALOG === "true";
const pool = process.env.DATABASE_URL && !testMemory
  ? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 30_000 })
  : null;
pool?.on("error", (error) => {
  console.error(`Database pool error (${error.code || "connection error"}).`);
});
const PgSessionStore = connectPgSimple(session);
let dbReady = false;
let memoryProducts = demoProducts.map((item) => ({
  id: item.id,
  names: { ru: item.name, en: item.name, uz: item.name },
  brand: item.brand,
  category: item.type,
  sku: null,
  priceAmount: null,
  priceCurrency: null,
  descriptions: item.desc,
  imageUrl: item.image,
  gemstones: [...item.stones],
  availability: "unknown",
  published: true,
  isDemo: true,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString()
}));
const memoryAudit = [];
const appSessionSecret = process.env.SESSION_SECRET;
const sessionSecretReady = typeof appSessionSecret === "string" && appSessionSecret.length >= 32;
const adminUsername = process.env.ADMIN_USERNAME?.trim() || "";
const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || "";
const publicSiteOrigin = process.env.PUBLIC_SITE_ORIGIN || "";

function validHashShape(hash) {
  return /^scrypt\$16384\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(hash);
}

async function checkDatabase() {
  if (!pool) return false;
  try {
    const result = await pool.query(`
      SELECT to_regclass('public.products') AS products,
             to_regclass('public.product_audit') AS audit,
             to_regclass('public.admin_sessions') AS sessions
    `);
    dbReady = Boolean(result.rows[0]?.products && result.rows[0]?.audit && result.rows[0]?.sessions);
  } catch (error) {
    dbReady = false;
    console.error(`Database readiness check failed (${error.code || "connection error"}).`);
  }
  return dbReady;
}

await checkDatabase();

const adminConfigured = () => {
  const storageReady = testMemory || dbReady;
  const originReady = !production || Boolean(publicSiteOrigin);
  return Boolean(storageReady && adminUsername && validHashShape(adminPasswordHash) && sessionSecretReady && originReady);
};

if (production) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "64kb" }));

const cors = (req, res, next) => {
  const origin = req.get("origin");
  if (production && origin) {
    if (!publicSiteOrigin || origin !== publicSiteOrigin) {
      return res.status(403).json({ code: "ORIGIN_NOT_ALLOWED" });
    }
    res.setHeader("Access-Control-Allow-Origin", publicSiteOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
};
app.use("/api", cors);
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

const sessionStore = testMemory
  ? new session.MemoryStore()
  : dbReady
    ? new PgSessionStore({ pool, tableName: "admin_sessions", createTableIfMissing: false })
    : null;

if (sessionStore && appSessionSecret) {
  app.use(session({
    name: "fd_admin_session",
    secret: appSessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: production,
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/"
    }
  }));
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { code: "LOGIN_RATE_LIMITED" }
});

function requireReady(res) {
  if (!adminConfigured()) {
    res.status(503).json({ code: "ADMIN_NOT_CONFIGURED" });
    return false;
  }
  return true;
}

function requireAdmin(req, res, next) {
  if (!requireReady(res)) return;
  if (!req.session?.adminUser || req.session.adminUser !== adminUsername) {
    return res.status(401).json({ code: "AUTH_REQUIRED" });
  }
  return next();
}

function requireCsrf(req, res, next) {
  if (!req.session?.csrfToken || req.get("x-csrf-token") !== req.session.csrfToken) {
    return res.status(403).json({ code: "CSRF_INVALID" });
  }
  return next();
}

function requireTrustedMutationOrigin(req, res, next) {
  if (production && (!publicSiteOrigin || req.get("origin") !== publicSiteOrigin)) {
    return res.status(403).json({ code: "ORIGIN_NOT_ALLOWED" });
  }
  return next();
}

function apiProductFromRow(row) {
  return {
    id: Number(row.id),
    names: { ru: row.name_ru, en: row.name_en, uz: row.name_uz },
    brand: row.brand,
    category: row.category,
    sku: row.sku,
    priceAmount: row.price_amount === null ? null : Number(row.price_amount),
    priceCurrency: row.price_currency?.trim() || null,
    descriptions: { ru: row.description_ru, en: row.description_en, uz: row.description_uz },
    imageUrl: row.image_url,
    gemstones: row.gemstones || [],
    availability: row.availability_status,
    published: row.is_published,
    isDemo: row.is_demo,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function apiProductFromDemo(item) {
  return {
    id: item.id,
    names: { ru: item.name, en: item.name, uz: item.name },
    brand: item.brand,
    category: item.type,
    sku: null,
    priceAmount: null,
    priceCurrency: null,
    descriptions: item.desc,
    imageUrl: item.image,
    gemstones: [...item.stones],
    availability: "unknown",
    published: true,
    isDemo: true,
    createdAt: null,
    updatedAt: null
  };
}

function productSnapshot(product) {
  return JSON.stringify(product);
}

function validateProduct(req, res, next) {
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      code: "VALIDATION_ERROR",
      fields: parsed.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }))
    });
  }
  req.validatedProduct = parsed.data;
  return next();
}

function safeStringEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", databaseReady: dbReady, adminConfigured: adminConfigured() });
});

app.get("/api/products", async (_req, res, next) => {
  try {
    if (testMemory) {
      const visible = memoryProducts.filter((item) =>
        (item.isDemo && demoAllowed && item.published && item.availability !== "out_of_stock")
        || (item.published && item.availability === "in_stock" && !item.isDemo)
      );
      return res.json({ products: visible });
    }
    if (!dbReady) {
      if (demoAllowed) return res.json({ products: demoProducts.map(apiProductFromDemo), source: "development-demo" });
      return res.status(503).json({ code: "CATALOG_NOT_CONFIGURED" });
    }
    const result = demoAllowed
      ? await pool.query(
        `SELECT * FROM products
         WHERE (is_demo = true AND is_published = true AND availability_status <> 'out_of_stock')
            OR (is_demo = false AND is_published = true AND availability_status = 'in_stock')
         ORDER BY id`
      )
      : await pool.query(
        `SELECT * FROM products
         WHERE is_demo = false AND is_published = true AND availability_status = 'in_stock'
         ORDER BY id`
      );
    return res.json({ products: result.rows.map(apiProductFromRow) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/status", (req, res) => {
  res.json({
    configured: adminConfigured(),
    authenticated: Boolean(req.session?.adminUser && req.session.adminUser === adminUsername)
  });
});

app.post("/api/admin/login", loginLimiter, requireTrustedMutationOrigin, async (req, res, next) => {
  if (!adminConfigured()) return res.status(503).json({ code: "ADMIN_NOT_CONFIGURED" });
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (username.length > 200 || password.length > 4096) {
    return res.status(401).json({ code: "INVALID_CREDENTIALS" });
  }
  try {
    const usernameMatches = safeStringEqual(username, adminUsername);
    const passwordMatches = await verifyAdminPassword(password, adminPasswordHash);
    if (!usernameMatches || !passwordMatches) return res.status(401).json({ code: "INVALID_CREDENTIALS" });
    if (!req.session) return res.status(503).json({ code: "ADMIN_NOT_CONFIGURED" });
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.adminUser = adminUsername;
      req.session.csrfToken = randomBytes(32).toString("base64url");
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.json({ authenticated: true });
      });
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/csrf", requireAdmin, (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString("base64url");
  res.json({ token: req.session.csrfToken });
});

app.post("/api/admin/logout", requireAdmin, requireTrustedMutationOrigin, requireCsrf, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("fd_admin_session", { httpOnly: true, secure: production, sameSite: "lax", path: "/" });
    res.json({ authenticated: false });
  });
});

app.get("/api/admin/products", requireAdmin, async (_req, res, next) => {
  try {
    if (testMemory) return res.json({ products: memoryProducts });
    const result = await pool.query("SELECT * FROM products ORDER BY updated_at DESC, id DESC");
    return res.json({ products: result.rows.map(apiProductFromRow) });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/admin/products", requireAdmin, requireTrustedMutationOrigin, requireCsrf, validateProduct, async (req, res, next) => {
  const item = req.validatedProduct;
  try {
    if (testMemory) {
      const product = {
        id: Math.max(0, ...memoryProducts.map((row) => row.id)) + 1,
        ...item,
        isDemo: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      memoryProducts.unshift(product);
      memoryAudit.push({ actor: req.session.adminUser, action: "created", after: productSnapshot(product) });
      return res.status(201).json({ product });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query(
        `INSERT INTO products
          (name_ru,name_en,name_uz,brand,category,sku,price_amount,price_currency,
           description_ru,description_en,description_uz,image_url,gemstones,
           availability_status,is_published,is_demo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,false)
         RETURNING *`,
        [
          item.names.ru, item.names.en, item.names.uz, item.brand, item.category, item.sku,
          item.priceAmount, item.priceCurrency, item.descriptions.ru, item.descriptions.en,
          item.descriptions.uz, item.imageUrl, item.gemstones, item.availability, item.published
        ]
      );
      const product = apiProductFromRow(inserted.rows[0]);
      await client.query(
        "INSERT INTO product_audit (product_id,actor,action,after_state) VALUES ($1,$2,'created',$3::jsonb)",
        [product.id, req.session.adminUser, productSnapshot(product)]
      );
      await client.query("COMMIT");
      return res.status(201).json({ product });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ code: "SKU_ALREADY_EXISTS" });
    return next(error);
  }
});

app.patch("/api/admin/products/:id", requireAdmin, requireTrustedMutationOrigin, requireCsrf, validateProduct, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ code: "INVALID_ID" });
  const item = req.validatedProduct;
  try {
    if (testMemory) {
      const index = memoryProducts.findIndex((row) => row.id === id);
      if (index === -1) return res.status(404).json({ code: "PRODUCT_NOT_FOUND" });
      const before = memoryProducts[index];
      const product = {
        id,
        ...item,
        isDemo: before.isDemo,
        createdAt: before.createdAt,
        updatedAt: new Date().toISOString()
      };
      memoryProducts[index] = product;
      memoryAudit.push({ actor: req.session.adminUser, action: "updated", before: productSnapshot(before), after: productSnapshot(product) });
      return res.json({ product });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const existing = await client.query("SELECT * FROM products WHERE id = $1 FOR UPDATE", [id]);
      if (!existing.rowCount) {
        await client.query("ROLLBACK");
        return res.status(404).json({ code: "PRODUCT_NOT_FOUND" });
      }
      const before = apiProductFromRow(existing.rows[0]);
      const updated = await client.query(
        `UPDATE products SET
          name_ru=$2,name_en=$3,name_uz=$4,brand=$5,category=$6,sku=$7,
          price_amount=$8,price_currency=$9,description_ru=$10,description_en=$11,
          description_uz=$12,image_url=$13,gemstones=$14,availability_status=$15,
          is_published=$16,updated_at=now()
         WHERE id=$1 RETURNING *`,
        [
          id, item.names.ru, item.names.en, item.names.uz, item.brand, item.category, item.sku,
          item.priceAmount, item.priceCurrency, item.descriptions.ru, item.descriptions.en,
          item.descriptions.uz, item.imageUrl, item.gemstones, item.availability, item.published
        ]
      );
      const product = apiProductFromRow(updated.rows[0]);
      await client.query(
        "INSERT INTO product_audit (product_id,actor,action,before_state,after_state) VALUES ($1,$2,'updated',$3::jsonb,$4::jsonb)",
        [id, req.session.adminUser, productSnapshot(before), productSnapshot(product)]
      );
      await client.query("COMMIT");
      return res.json({ product });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ code: "SKU_ALREADY_EXISTS" });
    return next(error);
  }
});

app.use("/api", (_req, res) => res.status(404).json({ code: "API_ROUTE_NOT_FOUND" }));
app.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") return res.status(400).json({ code: "INVALID_JSON" });
  if (error.type === "entity.too.large") return res.status(413).json({ code: "REQUEST_TOO_LARGE" });
  console.error(`API request failed (${error.code || "internal error"}).`);
  res.status(500).json({ code: "INTERNAL_ERROR" });
});

// Bind development/test processes to loopback; production uses Render's network interface.
const server = app.listen(port, production ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`API listening on port ${port}; database ${dbReady ? "ready" : "not configured"}; admin ${adminConfigured() ? "configured" : "not configured"}.`);
});

async function shutdown() {
  server.close();
  if (!testMemory && sessionStore) sessionStore.close();
  if (pool) await pool.end();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
