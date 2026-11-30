import { useEffect, useState } from "react";
import { ArrowUpRight, LockKeyhole, LogOut, Plus, Save, X } from "lucide-react";
import { observeAdmin, loginAdmin, logoutAdmin, loadAdminProducts, saveAdminProduct } from "./lib/firebaseCatalog.js";

const messages = {
  ru: {
    eyebrow: "FOTIMAXON DIAMOND · ADMIN", title: "Управление ассортиментом",
    loading: "Проверяем настройки защищённого доступа…",
    notConfigured: "Админ-панель пока не настроена",
    notConfiguredBody: "Требуется настройка Firebase Authentication и Firestore, а также назначение администратора владельцем проекта. Пока настройка не завершена, доступ к управлению закрыт.",
    loginTitle: "Вход администратора", username: "Email", password: "Пароль",
    login: "Войти", loginError: "Не удалось войти. Проверьте данные или попробуйте позже.",
    loadError: "Не удалось загрузить каталог с сервера.", logout: "Выйти",
    products: "Изделия", newProduct: "Добавить изделие", edit: "Редактировать",
    createTitle: "Новое изделие", editTitle: "Редактирование изделия",
    nameRu: "Название — RU", nameEn: "Название — EN", nameUz: "Название — UZ",
    brand: "Бренд", category: "Категория", chooseCategory: "Выберите категорию",
    sku: "Артикул", price: "Цена", currency: "Валюта", noCurrency: "Не выбрана",
    descriptionRu: "Описание — RU", descriptionEn: "Описание — EN", descriptionUz: "Описание — UZ",
    image: "URL фотографии", gemstones: "Камни через запятую",
    availability: "Наличие", unknown: "Не указано", inStock: "В наличии",
    outOfStock: "Нет в наличии", publication: "Публикация", published: "Опубликовано",
    hidden: "Скрыто", save: "Сохранить", cancel: "Отмена",
    softDeleteNote: "Товар не удаляется физически: отсутствие в наличии или снятие с публикации сохраняет запись и историю.",
    saved: "Изменения сохранены.", validation: "Проверьте обязательные поля и формат цены/фото.",
    noProducts: "Изделий пока нет.", demo: "Демо-товар",
    adminUnavailable: "Управление каталогом временно недоступно.",
    skuConflict: "Такой артикул уже используется.",
    saveError: "Не удалось сохранить изменения.", sortOrder: "Порядок показа",
    characteristics: "Характеристики", accessDenied: "Нет доступа администратора."
  },
  en: {
    eyebrow: "FOTIMAXON DIAMOND · ADMIN", title: "Catalog management",
    loading: "Checking secure access configuration…",
    notConfigured: "Admin access is not configured yet",
    notConfiguredBody: "Firebase Authentication and Firestore must be configured, and the project owner must assign an administrator. Catalog management remains closed until setup is complete.",
    loginTitle: "Administrator sign in", username: "Email", password: "Password",
    login: "Sign in", loginError: "Sign-in failed. Check the credentials or try again later.",
    loadError: "The server catalog could not be loaded.", logout: "Sign out",
    products: "Products", newProduct: "Add a product", edit: "Edit",
    createTitle: "New product", editTitle: "Edit product",
    nameRu: "Name — RU", nameEn: "Name — EN", nameUz: "Name — UZ",
    brand: "Brand", category: "Category", chooseCategory: "Choose a category",
    sku: "SKU", price: "Price", currency: "Currency", noCurrency: "Not selected",
    descriptionRu: "Description — RU", descriptionEn: "Description — EN", descriptionUz: "Description — UZ",
    image: "Photo URL", gemstones: "Gemstones, comma-separated",
    availability: "Availability", unknown: "Not specified", inStock: "In stock",
    outOfStock: "Out of stock", publication: "Publication", published: "Published",
    hidden: "Hidden", save: "Save", cancel: "Cancel",
    softDeleteNote: "Products are never physically deleted: stock and publication changes preserve the record and history.",
    saved: "Changes saved.", validation: "Check required fields and the price/photo format.",
    noProducts: "No products yet.", demo: "Demo item",
    adminUnavailable: "Catalog management is temporarily unavailable.",
    skuConflict: "That SKU is already in use.",
    saveError: "The changes could not be saved.", sortOrder: "Display order",
    characteristics: "Specifications", accessDenied: "Administrator access is required."
  },
  uz: {
    eyebrow: "FOTIMAXON DIAMOND · ADMIN", title: "Assortimentni boshqarish",
    loading: "Himoyalangan kirish sozlamalari tekshirilmoqda…",
    notConfigured: "Admin paneli hali sozlanmagan",
    notConfiguredBody: "Firebase Authentication va Firestore sozlanishi, loyiha egasi esa administrator tayinlashi kerak. Sozlash tugamaguncha boshqaruvga kirish yopiq.",
    loginTitle: "Administrator kirishi", username: "Email", password: "Parol",
    login: "Kirish", loginError: "Kirish amalga oshmadi. Ma’lumotlarni tekshiring yoki keyinroq urinib ko‘ring.",
    loadError: "Katalogni serverdan yuklab bo‘lmadi.", logout: "Chiqish",
    products: "Buyumlar", newProduct: "Buyum qo‘shish", edit: "Tahrirlash",
    createTitle: "Yangi buyum", editTitle: "Buyumni tahrirlash",
    nameRu: "Nomi — RU", nameEn: "Nomi — EN", nameUz: "Nomi — UZ",
    brand: "Brend", category: "Kategoriya", chooseCategory: "Kategoriyani tanlang",
    sku: "Artikul", price: "Narx", currency: "Valyuta", noCurrency: "Tanlanmagan",
    descriptionRu: "Tavsif — RU", descriptionEn: "Tavsif — EN", descriptionUz: "Tavsif — UZ",
    image: "Surat URL manzili", gemstones: "Toshlar vergul bilan",
    availability: "Mavjudligi", unknown: "Ko‘rsatilmagan", inStock: "Mavjud",
    outOfStock: "Mavjud emas", publication: "Nashr holati", published: "E’lon qilingan",
    hidden: "Yashirilgan", save: "Saqlash", cancel: "Bekor qilish",
    softDeleteNote: "Buyum butunlay o‘chirilmaydi: mavjudlik yoki nashr holatini o‘zgartirish yozuv va tarixni saqlaydi.",
    saved: "O‘zgarishlar saqlandi.", validation: "Majburiy maydonlar va narx/surat formatini tekshiring.",
    noProducts: "Hozircha buyumlar yo‘q.", demo: "Demo buyum",
    adminUnavailable: "Katalogni boshqarish vaqtincha ishlamayapti.",
    skuConflict: "Bu artikul allaqachon ishlatilmoqda.",
    saveError: "O‘zgarishlarni saqlab bo‘lmadi.", sortOrder: "Ko‘rsatish tartibi",
    characteristics: "Xususiyatlar", accessDenied: "Administrator huquqi talab etiladi."
  }
};

function emptyForm() {
  return {
    names: { ru: "", en: "", uz: "" },
    brand: "",
    category: "",
    sku: "",
    priceAmount: "",
    priceCurrency: "",
    descriptions: { ru: "", en: "", uz: "" },
    imageUrl: "",
    gemstonesText: "",
    characteristics: { ru: "", en: "", uz: "" },
    sortOrder: 0,
    availability: "unknown",
    published: false
  };
}

function fromProduct(product) {
  return {
    names: { ...product.names },
    brand: product.brand,
    category: product.category,
    sku: product.sku || "",
    priceAmount: product.priceAmount ?? "",
    priceCurrency: product.priceCurrency || "",
    descriptions: { ...product.descriptions },
    imageUrl: product.imageUrl,
    gemstonesText: (product.gemstones || []).join(", "),
    characteristics: { ru: "", en: "", uz: "", ...product.characteristics },
    sortOrder: product.sortOrder || 0,
    availability: product.availability,
    published: Boolean(product.published)
  };
}

export default function AdminPage({ language, categories, typeLabel }) {
  const t = messages[language] || messages.ru;
  const [status, setStatus] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAdminData() {
    setProducts(await loadAdminProducts());
  }

  useEffect(() => {
    let active = true;
    const stop = observeAdmin(data => {
      if (!active) return;
      setStatus(data);
      if (!data.authenticated) {
        setProducts([]);
        setFormOpen(false);
      }
      if (data.denied) setError(t.accessDenied);
      if (data.authenticated) {
        loadAdminProducts().then(items => { if (active) setProducts(items); })
          .catch(() => { if (active) setError(t.loadError); });
      }
    });
    return () => { active = false; stop(); };
  }, [language]);

  async function submitLogin(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await loginAdmin(username.trim(), password);
    } catch {
      setError(t.loginError);
    } finally {
      setPassword("");
      setBusy(false);
    }
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm());
    setFormOpen(true);
    setNotice("");
    setError("");
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm(fromProduct(product));
    setFormOpen(true);
    setNotice("");
    setError("");
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateLocalized(group, languageCode, value) {
    setForm((current) => ({ ...current, [group]: { ...current[group], [languageCode]: value } }));
  }

  async function saveProduct(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const payload = {
      names: form.names,
      brand: form.brand,
      category: form.category,
      sku: form.sku,
      priceAmount: form.priceAmount === "" ? null : Number(form.priceAmount),
      priceCurrency: form.priceCurrency || null,
      descriptions: form.descriptions,
      imageUrl: form.imageUrl,
      gemstones: form.gemstonesText.split(",").map((stone) => stone.trim()).filter(Boolean),
      characteristics: form.characteristics,
      sortOrder: Number(form.sortOrder),
      availability: form.availability,
      published: form.published
    };
    try {
      await saveAdminProduct(editingId, payload);
      await loadAdminData();
      setNotice(t.saved);
      setEditingId(null);
      setFormOpen(false);
      setForm(emptyForm());
    } catch (saveError) {
      setError(
        saveError.code === "VALIDATION_ERROR" ? t.validation
          : saveError.code === "SKU_ALREADY_EXISTS" ? t.skuConflict
            : t.saveError
      );
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await logoutAdmin();
      setProducts([]);
      setStatus({ configured: true, authenticated: false });
    } catch {
      setError(t.adminUnavailable);
    } finally {
      setBusy(false);
    }
  }

  if (!status) {
    return <main className="admin-page standalone-page"><div className="admin-status-card" role="status">{t.loading}</div></main>;
  }

  return (
    <main className="admin-page standalone-page">
      <header className="admin-page-heading">
        <span className="admin-eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
      </header>

      {(!status.configured || status.unavailable) && (
        <section className="admin-status-card" role="status">
          <LockKeyhole size={28} />
          <h2>{status.unavailable ? t.adminUnavailable : t.notConfigured}</h2>
          <p>{t.notConfiguredBody}</p>
        </section>
      )}

      {status.configured && !status.unavailable && !status.authenticated && (
        <form className="admin-login-card" onSubmit={submitLogin}>
          <h2>{t.loginTitle}</h2>
          <label>{t.username}<input type="email" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
          <label>{t.password}<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="button button-gold" type="submit" disabled={busy}><LockKeyhole size={15} />{t.login}</button>
        </form>
      )}

      {status.configured && status.authenticated && (
        <section className="admin-workspace">
          <div className="admin-toolbar">
            <h2>{t.products} <span>{products.length}</span></h2>
            <div>
              <button className="button button-gold" type="button" onClick={startCreate} disabled={busy}><Plus size={16} />{t.newProduct}</button>
              <button className="admin-logout" type="button" onClick={logout} disabled={busy}><LogOut size={15} />{t.logout}</button>
            </div>
          </div>

          {notice && <p className="admin-notice" role="status">{notice}</p>}
          {error && <p className="admin-error" role="alert">{error}</p>}

          {formOpen && (
            <form className="admin-product-form" onSubmit={saveProduct}>
              <div className="admin-form-heading">
                <h3>{editingId ? t.editTitle : t.createTitle}</h3>
                <button type="button" className="icon-button" onClick={() => { setFormOpen(false); setEditingId(null); setForm(emptyForm()); }} aria-label={t.cancel} disabled={busy}><X size={18} /></button>
              </div>
              <div className="admin-form-grid">
                {["ru", "en", "uz"].map((lang) => (
                  <label key={`name-${lang}`}>{t[`name${lang[0].toUpperCase()}${lang.slice(1)}`]}
                    <input value={form.names[lang]} onChange={(event) => updateLocalized("names", lang, event.target.value)} required maxLength={160} />
                  </label>
                ))}
                <label>{t.brand}<input value={form.brand} onChange={(event) => updateField("brand", event.target.value)} required maxLength={100} /></label>
                <label>{t.category}
                  <select aria-label={t.category} value={form.category} onChange={(event) => updateField("category", event.target.value)} required>
                    <option value="">{t.chooseCategory}</option>
                    {categories.map((category) => <option value={category} key={category}>{typeLabel(category)}</option>)}
                  </select>
                </label>
                <label>{t.sku}<input value={form.sku} onChange={(event) => updateField("sku", event.target.value)} maxLength={100} /></label>
                <label>{t.price}<input type="number" min="0" step="0.01" value={form.priceAmount} onChange={(event) => updateField("priceAmount", event.target.value)} /></label>
                <label>{t.sortOrder}<input type="number" min="0" max="1000000" step="1" value={form.sortOrder} onChange={(event) => updateField("sortOrder", event.target.value)} required /></label>
                <label>{t.currency}
                  <select aria-label={t.currency} value={form.priceCurrency} onChange={(event) => updateField("priceCurrency", event.target.value)}>
                    <option value="">{t.noCurrency}</option><option value="UZS">UZS</option><option value="USD">USD</option><option value="EUR">EUR</option>
                  </select>
                </label>
                <label className="admin-form-wide">{t.image}<input value={form.imageUrl} onChange={(event) => updateField("imageUrl", event.target.value)} required placeholder="/images/product.webp or https://…" /></label>
                <label className="admin-form-wide">{t.gemstones}<input value={form.gemstonesText} onChange={(event) => updateField("gemstonesText", event.target.value)} /></label>
                {["ru", "en", "uz"].map((lang) => (
                  <label className="admin-form-wide" key={`description-${lang}`}>{t[`description${lang[0].toUpperCase()}${lang.slice(1)}`]}
                    <textarea rows={3} value={form.descriptions[lang]} onChange={(event) => updateLocalized("descriptions", lang, event.target.value)} maxLength={4000} />
                  </label>
                ))}
                {["ru", "en", "uz"].map(lang => (
                  <label className="admin-form-wide" key={`characteristics-${lang}`}>{t.characteristics} — {lang.toUpperCase()}
                    <textarea rows={2} value={form.characteristics[lang]} onChange={event => updateLocalized("characteristics", lang, event.target.value)} maxLength={4000} />
                  </label>
                ))}
                <label>{t.availability}
                  <select aria-label={t.availability} value={form.availability} onChange={(event) => updateField("availability", event.target.value)}>
                    <option value="unknown">{t.unknown}</option><option value="in_stock">{t.inStock}</option><option value="out_of_stock">{t.outOfStock}</option>
                  </select>
                </label>
                <label className="admin-publish-toggle"><input type="checkbox" checked={form.published} onChange={(event) => updateField("published", event.target.checked)} />{t.publication}: {form.published ? t.published : t.hidden}</label>
              </div>
              <p className="admin-soft-delete-note">{t.softDeleteNote}</p>
              <div className="admin-form-actions">
                <button className="button button-gold" type="submit" disabled={busy}><Save size={15} />{t.save}</button>
                <button className="button button-outline" type="button" onClick={() => { setFormOpen(false); setEditingId(null); setForm(emptyForm()); }} disabled={busy}>{t.cancel}</button>
              </div>
            </form>
          )}

          <div className="admin-product-list">
            {products.length === 0 && <p>{t.noProducts}</p>}
            {products.map((product) => (
              <article className="admin-product-row" key={product.id}>
                <img src={product.imageUrl} alt="" loading="lazy" />
                <div className="admin-product-row-copy">
                  <strong>{product.names[language] || product.names.ru}</strong>
                  <span>{product.brand} · {typeLabel(product.category)}{product.sku ? ` · ${product.sku}` : ""}</span>
                  <small>{product.availability === "in_stock" ? t.inStock : product.availability === "out_of_stock" ? t.outOfStock : t.unknown} · {product.published ? t.published : t.hidden}{product.isDemo ? ` · ${t.demo}` : ""}</small>
                </div>
                <button className="admin-edit-button" type="button" onClick={() => startEdit(product)} disabled={busy}>{t.edit}<ArrowUpRight size={14} /></button>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
