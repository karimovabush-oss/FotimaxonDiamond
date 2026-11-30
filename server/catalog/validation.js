import { z } from "zod";

const categories = [
  "Rings", "Earrings", "Pendant", "Bracelets", "Necklaces",
  "Chains", "Brooches", "Watches", "Other"
];

const imageUrl = z.string().trim().min(1).max(2048).refine((value) => {
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}, "Use a site-relative image path or an HTTPS image URL.");

const optionalPrice = z.preprocess((value) => {
  if (value === "" || value === undefined) return null;
  if (typeof value === "string") return Number(value);
  return value;
}, z.number().finite().min(0).max(999_999_999_999.99).nullable());

export const productInputSchema = z.object({
  names: z.object({
    ru: z.string().trim().min(1).max(160),
    en: z.string().trim().min(1).max(160),
    uz: z.string().trim().min(1).max(160)
  }).strict(),
  brand: z.string().trim().min(1).max(100),
  category: z.enum(categories),
  sku: z.preprocess((value) => typeof value === "string" && !value.trim() ? null : value,
    z.string().trim().max(100).nullable()),
  priceAmount: optionalPrice,
  priceCurrency: z.preprocess((value) => value === "" || value === undefined ? null : value,
    z.string().trim().regex(/^[A-Z]{3}$/).nullable()),
  descriptions: z.object({
    ru: z.string().max(4000),
    en: z.string().max(4000),
    uz: z.string().max(4000)
  }).strict(),
  imageUrl,
  gemstones: z.array(z.string().trim().min(1).max(50)).max(20),
  availability: z.enum(["unknown", "in_stock", "out_of_stock"]),
  published: z.boolean()
}).strict().superRefine((product, context) => {
  if (product.priceAmount !== null && !product.priceCurrency) {
    context.addIssue({ code: "custom", path: ["priceCurrency"], message: "Choose a currency when setting a price." });
  }
});
