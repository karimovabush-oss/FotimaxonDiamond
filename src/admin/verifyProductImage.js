import { isPublicProductImageUrl } from "../../shared/productSchema.js";

export function verifyProductImage(url) {
  if (!isPublicProductImageUrl(url) || typeof Image === "undefined") {
    return Promise.resolve(false);
  }
  return new Promise(resolve => {
    const image = new Image();
    const finish = async loaded => {
      image.onload = null;
      image.onerror = null;
      if (!loaded || image.naturalWidth <= 0 || image.naturalHeight <= 0) {
        resolve(false);
        return;
      }
      try {
        if (typeof image.decode === "function") await image.decode();
        resolve(true);
      } catch {
        resolve(false);
      }
    };
    image.onload = () => { void finish(true); };
    image.onerror = () => { void finish(false); };
    image.referrerPolicy = "no-referrer";
    image.src = url;
  });
}
