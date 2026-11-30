import { z } from "zod";

const localized = max => z.object({
  ru: z.string().max(max), en: z.string().max(max), uz: z.string().max(max)
}).strict();
const imageUrl = z.string().min(1).max(2048).refine(value => {
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return value.startsWith("https://") && url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
});

export const productInputSchema = z.object({
  names: localized(160).refine(names => Object.values(names).every(name => name.trim().length)),
  descriptions: localized(4000),
  brand: z.string().trim().min(1).max(100),
  category: z.enum(["Rings", "Earrings", "Pendant", "Bracelets", "Necklaces", "Chains", "Brooches", "Watches", "Other"]),
  sku: z.string().trim().max(100).nullable(),
  priceAmount: z.number().finite().min(0).max(999_999_999_999.99).nullable(),
  priceCurrency: z.enum(["USD", "UZS", "EUR"]).nullable(),
  imageUrl,
  gemstones: z.array(z.string().min(1).max(50).regex(/^[^\u0000-\u001f\u007f]+$/)).max(20),
  characteristics: localized(4000),
  availability: z.enum(["unknown", "in_stock", "out_of_stock"]),
  published: z.boolean(),
  sortOrder: z.number().int().min(0).max(1_000_000)
}).strict().refine(product => product.priceAmount === null || product.priceCurrency !== null);
