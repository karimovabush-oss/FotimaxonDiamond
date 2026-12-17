(() => {
  "use strict";
  const config = window.FOTIMAXON_CONTACTS || {};
  const normalisePhone = value => String(value || "").replace(/[^\d+]/g, "");
  function setLink(key, url) {
    const el = document.querySelector(`[data-link="${key}"]`);
    if (!el) return;
    if (url) {
      el.href = url;
      el.classList.remove("is-disabled");
      el.removeAttribute("aria-disabled");
      if (/^https?:/i.test(url)) { el.target = "_blank"; el.rel = "noopener noreferrer"; }
    } else {
      el.href = "#";
      el.classList.add("is-disabled");
      el.setAttribute("aria-disabled", "true");
      el.addEventListener("click", event => event.preventDefault());
    }
  }
  setLink("instagram", config.instagram || "");
  setLink("telegram", config.telegram || "https://t.me/fotimaxondiamond");
  setLink("admin", config.adminTelegram || "https://t.me/fotimaxon_gold");
  setLink("website", config.website || "https://fotimaxondiamond.uz/");
  [0, 1].forEach(index => {
    const key = `phone${index + 1}`;
    const displayPhone = String((config.phones || [])[index] || "").trim();
    const phone = normalisePhone(displayPhone);
    setLink(key, phone ? `tel:${phone}` : "");
    const label = document.querySelector(`[data-phone-label="${key}"]`);
    if (label) label.textContent = displayPhone || "";
    if (!phone) document.querySelector(`[data-link="${key}"]`)?.remove();
  });

  // Use the original, full-quality WebP file uploaded to the repository.
  const productImage = document.querySelector('[data-image="product"]');
  if (productImage) {
    productImage.src = "/perexod/assets/545274dc-a35e-41e3-a8e9-cc06f29725ce.webp";
    productImage.alt = "Ювелирный комплект ETERNAL GLOW: браслет, колье, серьги и кольцо";
    productImage.classList.add("image-ready");
  }

  async function loadImageFromParts(name, partCount, selector, alt) {
    const image = document.querySelector(selector);
    if (!image) return;
    try {
      const paths = Array.from({length: partCount}, (_, index) =>
        `assets/image-parts/${name}-${String(index + 1).padStart(2, "0")}.b64`
      );
      const parts = await Promise.all(paths.map(async path => {
        const response = await fetch(path, {cache: "force-cache"});
        if (!response.ok) throw new Error(`Image segment unavailable: ${path} (${response.status})`);
        return (await response.text()).trim();
      }));
      const encoded = parts.join("");
      image.alt = alt;
      image.src = `data:image/webp;base64,${encoded}`;
      image.classList.add("image-ready");
    } catch (error) {
      console.error(`Could not load ${name} image`, error);
      image.classList.add("image-unavailable");
    }
  }

  loadImageFromParts(
    "logo", 2, '[data-image="logo"]',
    "Официальный логотип Fotimaxon Diamond"
  );
})();