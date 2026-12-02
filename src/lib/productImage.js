const PRIVATE_PREVIEW_HOST = /(^|\.)(replit\.dev|replit\.app)$/i;

export function sanitizeProductImageUrl(source, { allowPreview = false } = {}) {
  if (typeof source !== "string") return "";
  try {
    const url = new URL(source);
    // Replit preview domains are not public product-image origins. Chromium
    // blocks production-site requests to these private/local address spaces.
    if (!allowPreview && PRIVATE_PREVIEW_HOST.test(url.hostname)) return "";
    // The currently affected record resolves to the store logo, not a product
    // photograph. Do not show branding as an item's photo, even inside Preview.
    if (url.pathname === "/brand-full.png" && PRIVATE_PREVIEW_HOST.test(url.hostname)) return "";
    if (url.protocol === "https:" && url.hostname === "res.cloudinary.com" &&
      /^\/[\w-]+\/image\/upload\/v\d+\//.test(url.pathname)) {
      url.pathname = url.pathname.replace("/image/upload/", "/image/upload/f_auto,q_auto:good/");
      return url.href;
    }
  } catch { /* Site-relative and existing external photos stay unchanged. */ }
  return source;
}

// Preview can keep using its own image URL. Production never requests it.
export function productImageUrl(source) {
  return sanitizeProductImageUrl(source, { allowPreview: import.meta.env.DEV });
}
