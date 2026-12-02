import { z } from "zod";

const localized = max => z.object({
  ru: z.string().max(max), en: z.string().max(max), uz: z.string().max(max)
}).strict();

const blockedImageHosts = ["replit.dev", "replit.app"];

export function getProductImageUrlIssue(value) {
  if (typeof value !== "string" || value.length > 2048) return "invalid";
  if (!value.trim()) return "missing";
  if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return "invalid";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "https";
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (blockedImageHosts.some(host => hostname === host || hostname.endsWith(`.${host}`))) {
      return "private";
    }
    return null;
  } catch {
    return "invalid";
  }
}

export function isPublicProductImageUrl(value) {
  return getProductImageUrlIssue(value) === null;
}

const schemaImageUrl = z.string().max(2048).refine(value => {
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value === "") return true;
  // Keep accepting existing same-site assets for non-form catalog operations.
  // The admin form itself requires a public HTTPS URL before saving or publishing.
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
  imageUrl: schemaImageUrl,
  gemstones: z.array(z.string().min(1).max(50).regex(/^[^\u0000-\u001f\u007f]+$/)).max(20),
  characteristics: localized(4000),
  availability: z.enum(["unknown", "in_stock", "out_of_stock"]),
  published: z.boolean(),
  sortOrder: z.number().int().min(0).max(1_000_000)
}).strict()
  .refine(product => product.priceAmount === null || product.priceCurrency !== null)
  .refine(product => product.imageUrl !== "" || !product.published, {
    path: ["imageUrl"],
    message: "A published product needs a photo."
  });
