import pg from "pg";
import { demoProducts } from "../shared/catalogSeed.js";

if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEMO_CATALOG !== "true") {
  console.error("Demo seeding is allowed only with ALLOW_DEMO_CATALOG=true outside production.");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required. No demo data was written.");
  process.exit(1);
}

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  for (const item of demoProducts) {
    await client.query(
      `INSERT INTO products
        (id, name_ru, name_en, name_uz, brand, category, description_ru, description_en,
         description_uz, image_url, gemstones, availability_status, is_published, is_demo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'unknown',true,true)
       ON CONFLICT (id) DO NOTHING`,
      [
        item.id, item.name, item.name, item.name, item.brand, item.type,
        item.desc.ru, item.desc.en, item.desc.uz, item.image, item.stones
      ]
    );
  }
  await client.query(
    `SELECT setval(pg_get_serial_sequence('products', 'id'),
      GREATEST(COALESCE((SELECT max(id) FROM products), 1), 1), true)`
  );
  await client.query("COMMIT");
  console.log("Inserted missing development demo catalog records without overwriting existing rows.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error(`Development seed failed (${error.code || "database error"}).`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
