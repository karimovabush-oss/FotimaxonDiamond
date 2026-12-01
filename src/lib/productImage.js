// Delivery-only optimization: never crop, recolor, enlarge or change the stored URL.
export function productImageUrl(source) {
  if (typeof source !== "string") return "";
  try {
    const url = new URL(source);
    if (url.protocol === "https:" && url.hostname === "res.cloudinary.com" &&
      /^\/[\w-]+\/image\/upload\/v\d+\//.test(url.pathname)) {
      url.pathname = url.pathname.replace("/image/upload/", "/image/upload/f_auto,q_auto:good/");
      return url.href;
    }
  } catch { /* Site-relative and existing external photos stay unchanged. */ }
  return source;
}
