import { getProductImageUrlIssue } from "../../shared/productSchema.js";

export const CATEGORY_LABELS = {
  Rings: "Кольца",
  Earrings: "Серьги",
  Pendant: "Кулон",
  Bracelets: "Браслеты",
  Necklaces: "Колье",
  Chains: "Цепочки",
  Brooches: "Броши",
  Watches: "Часы",
  Other: "Другое"
};

export const EMPTY_FORM = {
  names: { ru: "", en: "", uz: "" },
  descriptions: { ru: "", en: "", uz: "" },
  characteristics: { ru: "", en: "", uz: "" },
  brand: "Fotimaxon Diamond",
  category: "",
  sku: "",
  priceAmount: "",
  priceCurrency: "",
  imageUrl: "",
  gemstonesText: "",
  sortOrder: 0,
  availability: "in_stock"
};

export function formFromProduct(product = {}) {
  return {
    names: { ru: "", en: "", uz: "", ...(product.names || {}) },
    descriptions: { ru: "", en: "", uz: "", ...(product.descriptions || {}) },
    characteristics: { ru: "", en: "", uz: "", ...(product.characteristics || {}) },
    brand: product.brand ?? "Fotimaxon Diamond",
    category: product.category ?? "",
    sku: product.sku ?? "",
    priceAmount: product.priceAmount == null ? "" : String(product.priceAmount),
    priceCurrency: product.priceCurrency ?? "",
    imageUrl: product.imageUrl ?? "",
    gemstonesText: Array.isArray(product.gemstones) ? product.gemstones.join(", ") : "",
    sortOrder: product.sortOrder ?? 0,
    availability: product.availability ?? "unknown"
  };
}

function schemaMessage(issue, fallback) {
  const path = issue?.path?.join(".") || "";
  if (path === "imageUrl") return "Добавьте публичную HTTPS-ссылку на фотографию.";
  if (path === "category") return "Выберите категорию изделия.";
  if (path === "priceCurrency") return "Выберите валюту для указанной цены.";
  if (path.startsWith("names.")) return "Заполните название или оставьте перевод пустым.";
  if (path === "brand") return "Укажите бренд изделия.";
  if (path === "sku") return "Артикул слишком длинный.";
  if (path === "priceAmount") return "Укажите корректную цену.";
  return fallback;
}

export function validateProductForm(form, {
  isNew, mode, published, schemaError, photoMessages
} = {}) {
  const errors = {};
  let message = "";
  const publicationRequired = published ?? mode !== "draft";
  const photoCopy = photoMessages || {
    required: "Добавьте публичную HTTPS-ссылку на фото, чтобы опубликовать изделие.",
    publicOnly: "Ссылка должна быть публичной и доступной посетителям сайта.",
    invalid: "Укажите прямую публичную HTTPS-ссылку на изображение."
  };
  if (!form.names.ru?.trim()) {
    errors["names.ru"] = "Укажите название на русском языке.";
    message = "Введите название изделия на русском языке.";
  }
  const imageUrl = form.imageUrl?.trim() || "";
  const imageIssue = getProductImageUrlIssue(imageUrl);
  if (imageIssue === "missing" && publicationRequired) {
    errors.imageUrl = photoCopy.required;
    message ||= errors.imageUrl;
  } else if (imageIssue && imageIssue !== "missing") {
    errors.imageUrl = imageIssue === "private"
      ? photoCopy.publicOnly : photoCopy.invalid;
    message ||= errors.imageUrl;
  }
  if (!form.category) {
    errors.category = "Выберите категорию изделия.";
    message ||= errors.category;
  }
  if (isNew && (form.priceAmount === "" || form.priceAmount == null)) {
    errors.priceAmount = "Для нового изделия укажите цену.";
    message ||= errors.priceAmount;
  } else if (form.priceAmount !== "" && (!Number.isFinite(Number(form.priceAmount)) || Number(form.priceAmount) < 0)) {
    errors.priceAmount = "Укажите цену не меньше нуля.";
    message ||= errors.priceAmount;
  }
  if (form.priceAmount !== "" && !form.priceCurrency) {
    errors.priceCurrency = "Выберите валюту.";
    message ||= errors.priceCurrency;
  }
  if (form.sku?.length > 100) {
    errors.sku = "Артикул должен быть короче 100 символов.";
    message ||= errors.sku;
  } else if (isNew && !form.sku?.trim()) {
    errors.sku = "Для нового изделия укажите артикул.";
    message ||= errors.sku;
  }
  if (form.brand?.length > 100 || !form.brand?.trim()) {
    errors.brand = "Укажите бренд (не более 100 символов).";
    message ||= errors.brand;
  }
  const stones = form.gemstonesText.split(",").map(stone => stone.trim()).filter(Boolean);
  if (stones.length > 20 || stones.some(stone => stone.length > 50 || /[\u0000-\u001f\u007f]/.test(stone))) {
    errors.gemstonesText = "Укажите не более 20 названий камней, каждое до 50 символов.";
    message ||= errors.gemstonesText;
  }
  if (schemaError?.issues?.length) {
    for (const issue of schemaError.issues) {
      const path = issue.path.join(".");
      const field = path === "names.en" || path === "names.uz" ? `names.${path.slice(-2)}` : path;
      if (!errors[field]) {
        errors[field] = field === "imageUrl" ? photoCopy.required : schemaMessage(issue, "Проверьте это поле.");
      }
    }
    message ||= schemaMessage(schemaError.issues[0], "Проверьте обязательные поля.");
  }
  return { ok: Object.keys(errors).length === 0 && !schemaError, errors, message };
}

export function makeProductInput(form, { existing, isNew, published }) {
  const fallbackName = form.names.ru;
  const names = {
    ru: form.names.ru,
    en: form.names.en || existing?.names?.en || fallbackName,
    uz: form.names.uz || existing?.names?.uz || fallbackName
  };
  const priceAmount = form.priceAmount === "" || form.priceAmount == null
    ? (isNew ? null : existing?.priceAmount ?? null)
    : Number(form.priceAmount);
  const priceCurrency = form.priceCurrency || (priceAmount == null ? null : existing?.priceCurrency ?? null);
  return {
    names,
    descriptions: { ru: form.descriptions.ru, en: form.descriptions.en, uz: form.descriptions.uz },
    brand: form.brand,
    category: form.category,
    sku: form.sku || null,
    priceAmount,
    priceCurrency,
    imageUrl: form.imageUrl.trim(),
    gemstones: form.gemstonesText.split(",").map(stone => stone.trim()).filter(Boolean),
    characteristics: { ru: form.characteristics.ru, en: form.characteristics.en, uz: form.characteristics.uz },
    availability: form.availability,
    published,
    sortOrder: Number(form.sortOrder ?? existing?.sortOrder ?? 0)
  };
}
