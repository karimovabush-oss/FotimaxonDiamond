import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp, Check, ChevronDown, CircleAlert, Image as ImageIcon,
  LockKeyhole, LogOut, Plus, Search, Save, X
} from "lucide-react";
import {
  observeAdmin, loginAdmin, requestAdminPasswordReset, logoutAdmin, loadAdminProducts, saveAdminProduct
} from "./lib/firebaseCatalog.js";
import { getProductImageUrlIssue, isPublicProductImageUrl, productInputSchema } from "../shared/productSchema.js";
import {
  CATEGORY_LABELS, EMPTY_FORM, formFromProduct, makeProductInput,
  validateProductForm
} from "./admin/productForm.js";
import { adminMessages } from "./admin/messages.js";
import { getPhotoUrlMessages } from "./admin/photoUrlMessages.js";
import { verifyProductImage } from "./admin/verifyProductImage.js";
import ConfirmDialog from "./admin/ConfirmDialog.jsx";
import FieldError from "./admin/FieldError.jsx";
import Photo from "./admin/Photo.jsx";
import ProductPhotoUrlField from "./admin/ProductPhotoUrlField.jsx";
import "./admin/admin.css";

const currencies = ["UZS", "USD", "EUR"];

function formatPrice(product) {
  if (product.priceAmount == null || !product.priceCurrency) return "";
  try {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency", currency: product.priceCurrency, maximumFractionDigits: 2
    }).format(product.priceAmount);
  } catch {
    return `${product.priceAmount} ${product.priceCurrency}`;
  }
}

export default function AdminPage({ language = "ru", categories = [], typeLabel }) {
  const [status, setStatus] = useState(null);
  const t = status?.authenticated ? adminMessages.ru : (adminMessages[language] || adminMessages.ru);
  const photoText = getPhotoUrlMessages(language);
  const stringsRef = useRef(t);
  stringsRef.current = t;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const emailInputRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setBusy] = useState(false);
  const [photoVerification, setPhotoVerification] = useState({ url: "", status: "empty" });
  const busy = saving;
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [formMode, setFormMode] = useState("published");
  const sessionRef = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const formRef = useRef(null);
  const noticeRef = useRef(null);
  const closeDialog = useCallback(() => {
    setDialog(null);
    setError("");
    setNotice("");
  }, []);

  const load = useCallback(async (session) => {
    setLoadingProducts(true);
    try {
      const rows = await loadAdminProducts();
      if (sessionRef.current !== session || !statusRef.current?.authenticated) return false;
      setProducts(rows);
      setLoadFailed(false);
      setError("");
      setLoadingProducts(false);
      return true;
    } catch {
      if (sessionRef.current === session && statusRef.current?.authenticated) {
        setLoadFailed(true);
        setError(adminMessages.ru.loadError);
        setLoadingProducts(false);
      }
      return false;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const stop = observeAdmin(next => {
      if (!mounted) return;
      setStatus(next);
      if (!next.authenticated) {
        sessionRef.current += 1;
        setProducts([]);
        setLoadingProducts(false);
        setFormOpen(false);
        setDialog(null);
        setBusy(false);
        setPhotoVerification({ url: "", status: "empty" });
        setError(next.denied ? stringsRef.current.accessDenied : "");
        return;
      }
      const session = ++sessionRef.current;
      setError("");
      setLoadFailed(false);
      load(session);
    });
    return () => { mounted = false; sessionRef.current += 1; stop(); };
  }, []);

  const categoryChoices = useMemo(() => {
    const values = categories.length ? categories : Object.keys(CATEGORY_LABELS);
    return values.map(value => ({
      value,
      label: CATEGORY_LABELS[value] || (typeLabel ? typeLabel(value) : value)
    }));
  }, [categories, typeLabel]);

  const counts = useMemo(() => ({
    all: products.length,
    in_stock: products.filter(item => item.availability === "in_stock").length,
    out_of_stock: products.filter(item => item.availability === "out_of_stock").length,
    drafts: products.filter(item => !item.published).length
  }), [products]);

  const shownProducts = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("ru");
    return products.filter(product => {
      const text = [product.names?.ru, product.names?.en, product.names?.uz, product.sku]
        .filter(Boolean).join(" ").toLocaleLowerCase("ru");
      const matches = !needle || text.includes(needle);
      const byFilter = filter === "all" ||
        (filter === "in_stock" && product.availability === "in_stock") ||
        (filter === "out_of_stock" && product.availability === "out_of_stock") ||
        (filter === "drafts" && !product.published);
      return matches && byFilter;
    });
  }, [products, search, filter]);

  function clearMessages() { setNotice(""); setError(""); }
  const onPhotoStatusChange = useCallback((url, photoStatus) => {
    setPhotoVerification({ url, status: photoStatus });
  }, []);
  function scrollToForm() {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => formRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start"
    }));
  }
  function focusInvalidField() {
    requestAnimationFrame(() => formRef.current?.querySelector("[aria-invalid='true']")?.focus());
  }
  function startCreate() {
    clearMessages(); setEditingId(null); setForm({ ...EMPTY_FORM });
    setPhotoVerification({ url: "", status: "empty" });
    setFormOpen(true); setFormMode("published"); setFieldErrors({}); setDetailsOpen(false);
    scrollToForm();
  }
  function startEdit(product) {
    clearMessages(); setEditingId(product.id); setForm(formFromProduct(product));
    setPhotoVerification({ url: String(product.imageUrl || "").trim(), status: "loading" });
    setFormOpen(true); setFormMode("published"); setFieldErrors({}); setDetailsOpen(false);
    scrollToForm();
  }
  function updateField(key, value) {
    setForm(current => ({ ...current, [key]: value }));
    setFieldErrors(current => ({ ...current, [key]: undefined }));
    setError("");
  }
  function updateLocalized(group, code, value) {
    setForm(current => ({ ...current, [group]: { ...current[group], [code]: value } }));
    setFieldErrors(current => ({ ...current, [`${group}.${code}`]: undefined }));
    setError("");
  }
  function closeForm() {
    setFormOpen(false); setEditingId(null); setForm({ ...EMPTY_FORM }); setFieldErrors({});
    setPhotoVerification({ url: "", status: "empty" });
    setError(""); setNotice("");
  }
  function requestCloseForm() {
    if (!formOpen) return;
    if (formChanged()) {
      clearMessages();
      setDialog({
        title: t.discardTitle, body: t.discardBody, confirmLabel: t.discard, cancelLabel: t.keepEditing,
        confirm: () => { setDialog(null); closeForm(); }
      });
    } else closeForm();
  }
  function formChanged() {
    if (!formOpen) return false;
    const original = editingId == null ? EMPTY_FORM : formFromProduct(products.find(p => p.id === editingId) || {});
    return JSON.stringify(form) !== JSON.stringify(original);
  }
  function validate(mode, published) {
    const next = validateProductForm(form, {
      isNew: editingId == null, mode, published, editingId, photoMessages: photoText
    });
    const photoUrl = form.imageUrl.trim();
    if (photoUrl && isPublicProductImageUrl(photoUrl) &&
        (photoVerification.url !== photoUrl || photoVerification.status !== "loaded")) {
      const photoError = photoVerification.url === photoUrl && photoVerification.status === "error"
        ? photoText.loadError : photoText.checking;
      next.errors.imageUrl = photoError;
      next.message ||= photoError;
      next.ok = false;
    }
    setFieldErrors(next.errors);
    if (next.message) setError(next.message);
    return next;
  }

  async function persist(mode) {
    if (busy) return;
    setError("");
    const existing = products.find(p => p.id === editingId);
    const published = mode === "draft" ? false : (editingId == null ? true : Boolean(existing?.published));
    const validated = validate(mode, published);
    if (!validated.ok) {
      focusInvalidField();
      return;
    }
    const input = makeProductInput(form, {
      existing,
      isNew: editingId == null,
      published
    });
    const checked = productInputSchema.safeParse(input);
    if (!checked.success) {
      const mapped = validateProductForm(form, { isNew: editingId == null, mode, editingId, schemaError: checked.error });
      setFieldErrors(mapped.errors);
      setError(mapped.message || t.validation);
      focusInvalidField();
      return;
    }
    const session = sessionRef.current;
    setBusy(true); setError(""); setNotice("");
    try {
      await saveAdminProduct(editingId, checked.data);
      if (sessionRef.current !== session || !statusRef.current?.authenticated) return;
      const refreshed = await load(session);
      if (sessionRef.current !== session || !statusRef.current?.authenticated) return;
      closeForm();
      setNotice(refreshed ? (mode === "draft" ? t.draftCreated : t.saved) : t.savedRefreshFailed);
      requestAnimationFrame(() => noticeRef.current?.focus());
    } catch (saveError) {
      if (sessionRef.current !== session || !statusRef.current?.authenticated) return;
      setError(saveError?.code === "SKU_ALREADY_EXISTS" ? t.skuConflict :
        saveError?.code === "VALIDATION_ERROR" ? t.validation : t.saveError);
    } finally {
      if (sessionRef.current === session) setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const mode = event.nativeEvent.submitter?.dataset?.mode || "published";
    const original = products.find(product => product.id === editingId);
    const hidesPublished = mode === "draft" && Boolean(original?.published);
    if (hidesPublished) {
      clearMessages();
      setDialog({
        title: t.hideTitle, body: t.draftBody, confirmLabel: t.saveDraftConfirm,
        confirm: () => { setDialog(null); persist("draft"); }
      });
    } else persist(mode);
  }

  async function changeProduct(product, changes, successMessage, preflight) {
    if (busy) return;
    const session = sessionRef.current;
    setBusy(true); setError(""); setNotice("");
    try {
      if (preflight && !(await preflight())) return;
      const next = { ...product, ...changes };
      const input = {
        names: next.names, descriptions: next.descriptions, brand: next.brand,
        category: next.category, sku: next.sku ?? null, priceAmount: next.priceAmount ?? null,
        priceCurrency: next.priceCurrency ?? null, imageUrl: next.imageUrl,
        gemstones: next.gemstones || [], characteristics: next.characteristics || { ru: "", en: "", uz: "" },
        availability: next.availability ?? "unknown", published: Boolean(next.published),
        sortOrder: next.sortOrder ?? 0
      };
      const parsed = productInputSchema.safeParse(input);
      if (!parsed.success) { setError(t.validation); return; }
      await saveAdminProduct(product.id, parsed.data);
      if (sessionRef.current !== session || !statusRef.current?.authenticated) return;
      const refreshed = await load(session);
      if (sessionRef.current === session && statusRef.current?.authenticated) {
        setNotice(refreshed ? successMessage : t.savedRefreshFailed);
        requestAnimationFrame(() => noticeRef.current?.focus());
      }
    } catch (operationError) {
      if (sessionRef.current === session && statusRef.current?.authenticated) {
        setError(operationError?.code === "SKU_ALREADY_EXISTS" ? t.skuConflict : t.unknownError);
      }
    } finally {
      if (sessionRef.current === session) setBusy(false);
    }
  }

  async function changeStock(product) {
    const availability = product.availability === "in_stock" ? "out_of_stock" : "in_stock";
    await changeProduct(product, { availability }, t.stockSaved);
  }
  function changePublication(product, published) {
    if (!published && product.published) {
      clearMessages();
      setDialog({
        title: t.hideTitle, body: t.hideBody, confirmLabel: t.confirmHide,
        confirm: () => { setDialog(null); changeProduct(product, { published: false }, t.visibilitySaved); }
      });
      return;
    }
    const preflight = published ? async () => {
      const issue = getProductImageUrlIssue(product.imageUrl);
      if (issue) {
        setError(issue === "private" ? photoText.publicOnly
          : issue === "missing" ? photoText.required : photoText.invalid);
        return false;
      }
      if (!(await verifyProductImage(product.imageUrl))) {
        setError(photoText.loadError);
        return false;
      }
      return true;
    } : undefined;
    changeProduct(product, { published }, t.visibilitySaved, preflight);
  }

  async function submitLogin(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await loginAdmin(email.trim(), password); }
    catch { setError(t.loginError); }
    finally { setPassword(""); setBusy(false); }
  }
  async function sendAdminReset() {
    if (busy || !emailInputRef.current?.reportValidity()) return;
    setBusy(true); setError(""); setNotice(""); setPassword("");
    try {
      await requestAdminPasswordReset(email);
      setNotice(t.resetSent);
    } catch {
      setError(t.resetError);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (busy) return;
    setBusy(true); clearMessages();
    try {
      await logoutAdmin();
      sessionRef.current += 1; setProducts([]); setFormOpen(false); setDialog(null);
      setStatus({ configured: true, authenticated: false });
    } catch { setError(t.unavailable); }
    finally { setBusy(false); }
  }

  if (!status) return <main className="admin-page standalone-page"><div className="admin-status-card" role="status">{t.loading}</div></main>;
  const unavailable = !status.configured || status.unavailable;
  const name = form.names.ru || "";
  const displayCategory = CATEGORY_LABELS[form.category] || categoryChoices.find(item => item.value === form.category)?.label || "";
  const previewPrice = form.priceAmount !== "" && form.priceCurrency
    ? formatPrice({ priceAmount: Number(form.priceAmount), priceCurrency: form.priceCurrency }) : t.priceMissing;

  return (
    <main className="admin-page standalone-page">
      <header className="admin-page-heading">
        <span className="admin-eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.guidance}</p>
      </header>

      {unavailable && (
        <section className="admin-status-card" role="status">
          <LockKeyhole size={25} aria-hidden="true" />
          <h2>{status.unavailable ? t.unavailable : t.notConfigured}</h2>
          <p>{status.unavailable ? t.unavailableBody : t.notConfiguredBody}</p>
        </section>
      )}

      {status.configured && !status.unavailable && !status.authenticated && (
        <form className="admin-login-card" onSubmit={submitLogin}>
          <div className="admin-login-icon"><LockKeyhole size={20} aria-hidden="true" /></div>
          <h2>{t.loginTitle}</h2>
          <label>{t.email}<input ref={emailInputRef} type="email" autoComplete="username" value={email}
            onChange={event => setEmail(event.target.value)} required /></label>
          <label>{t.password}<input type="password" autoComplete="current-password" value={password}
            onChange={event => setPassword(event.target.value)} required /></label>
          <button className="admin-password-reset" type="button" onClick={sendAdminReset} disabled={busy}>
            {t.forgotPassword}
          </button>
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="admin-button admin-button--primary" type="submit" disabled={busy}>
            <LockKeyhole size={16} aria-hidden="true" />{busy ? t.loading : t.login}
          </button>
        </form>
      )}

      {status.configured && status.authenticated && (
        <section className="admin-workspace" aria-label={t.title}>
          <div className="admin-workspace-top">
            <div className="admin-workspace-title">
              <span className="admin-section-kicker">КАТАЛОГ · ТАШКЕНТ</span>
              <h2>{t.all} <span>{products.length}</span></h2>
            </div>
            <div className="admin-workspace-actions">
          <button className="admin-button admin-button--primary admin-add-button" type="button" onClick={startCreate} disabled={busy || loadFailed || loadingProducts}>
                <Plus size={18} aria-hidden="true" />{t.add}
              </button>
              <button className="admin-logout" type="button" onClick={logout} disabled={busy}>
                <LogOut size={16} aria-hidden="true" /><span>{t.logout}</span>
              </button>
            </div>
          </div>

          {notice && <p className="admin-notice" role="status" tabIndex="-1" ref={noticeRef}><Check size={17} aria-hidden="true" />{notice}</p>}
          {error && <p className="admin-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{error}</p>}

          <div className="admin-stat-grid" aria-label="Сводка каталога">
            {[
              ["all", t.all, counts.all], ["in_stock", t.inStock, counts.in_stock],
              ["out_of_stock", t.outOfStock, counts.out_of_stock], ["drafts", t.drafts, counts.drafts]
            ].map(([key, label, count], index) => (
              <button key={key} type="button" className={`admin-stat-card ${filter === key ? "is-active" : ""} stat-${index}`}
                onClick={() => setFilter(filter === key && key !== "all" ? "all" : key)}
                aria-pressed={filter === key}>
                <span>{label}</span><strong>{count}</strong><ArrowDownUp size={14} aria-hidden="true" />
              </button>
            ))}
          </div>

          {formOpen && (
            <form className="admin-product-form" onSubmit={submit} ref={formRef} noValidate>
              <div className="admin-form-heading">
                <div><span className="admin-section-kicker">{editingId ? "КАРТОЧКА ИЗДЕЛИЯ" : "НОВАЯ ЗАПИСЬ"}</span>
                  <h3>{editingId ? t.editTitle : t.createTitle}</h3></div>
                <button type="button" className="admin-form-close" onClick={requestCloseForm} aria-label={t.cancel} disabled={busy}><X size={19} /></button>
              </div>
              <p className="admin-form-intro">{t.requiredHint}</p>

              <fieldset className="admin-form-lock" disabled={saving}>
              <div className="admin-form-layout">
                <div className="admin-form-fields">
                  <ProductPhotoUrlField
                    key={editingId ?? "new-product"}
                    value={form.imageUrl}
                    onChange={url => updateField("imageUrl", url)}
                    onStatusChange={onPhotoStatusChange}
                    messages={photoText}
                    disabled={saving}
                    error={fieldErrors.imageUrl}
                  />
                  <label className="admin-field admin-field--wide">{t.nameRu}
                    <input aria-label={t.nameRu} value={form.names.ru} onChange={event => updateLocalized("names", "ru", event.target.value)}
                      maxLength={160} aria-invalid={Boolean(fieldErrors["names.ru"])} aria-describedby={fieldErrors["names.ru"] ? "err-name-ru" : undefined} />
                    <FieldError id="err-name-ru">{fieldErrors["names.ru"]}</FieldError>
                  </label>
                  <div className="admin-field-row">
                    <label className="admin-field">{t.category}
                      <select aria-label={t.category} value={form.category} onChange={event => updateField("category", event.target.value)}
                        aria-invalid={Boolean(fieldErrors.category)} aria-describedby={fieldErrors.category ? "err-category" : undefined}>
                        <option value="">{t.chooseCategory}</option>
                        {categoryChoices.map(category => <option value={category.value} key={category.value}>{category.label}</option>)}
                      </select><FieldError id="err-category">{fieldErrors.category}</FieldError>
                    </label>
                    <label className="admin-field">{t.sku}
                      <input aria-label={t.sku} value={form.sku} onChange={event => updateField("sku", event.target.value)} maxLength={100}
                        aria-invalid={Boolean(fieldErrors.sku)} aria-describedby={fieldErrors.sku ? "err-sku" : undefined} /><FieldError id="err-sku">{fieldErrors.sku}</FieldError>
                    </label>
                  </div>
                  <div className="admin-field-row">
                    <label className="admin-field">{t.price}
                      <input aria-label={t.price} type="number" min="0" max="999999999999.99" step="0.01" inputMode="decimal"
                        value={form.priceAmount} onChange={event => updateField("priceAmount", event.target.value)}
                        aria-invalid={Boolean(fieldErrors.priceAmount)} aria-describedby={fieldErrors.priceAmount ? "err-price" : undefined} /><FieldError id="err-price">{fieldErrors.priceAmount}</FieldError>
                    </label>
                    <label className="admin-field">{t.currency}
                      <select aria-label={t.currency} value={form.priceCurrency} onChange={event => updateField("priceCurrency", event.target.value)}
                        aria-invalid={Boolean(fieldErrors.priceCurrency)} aria-describedby={fieldErrors.priceCurrency ? "err-currency" : undefined}>
                        <option value="">—</option>{currencies.map(currency => <option key={currency}>{currency}</option>)}
                      </select><FieldError id="err-currency">{fieldErrors.priceCurrency}</FieldError>
                    </label>
                  </div>
                  <label className="admin-field admin-field--wide">{t.availability}
                    <select aria-label={t.availability} value={form.availability} onChange={event => updateField("availability", event.target.value)}>
                      <option value="in_stock">{t.inStock}</option><option value="out_of_stock">{t.outOfStock}</option>
                      <option value="unknown">{t.unknown}</option>
                    </select><small>{t.availabilityHelp}</small>
                  </label>

                  <details className="admin-details" open={detailsOpen} onToggle={event => setDetailsOpen(event.currentTarget.open)}>
                    <summary>{t.details}<ChevronDown size={17} aria-hidden="true" /></summary>
                    <div className="admin-details-content">
                      <p className="admin-translation-hint">{t.translationsHint}</p>
                      <label className="admin-field">{t.nameEn}<input value={form.names.en} maxLength={160}
                        onChange={event => updateLocalized("names", "en", event.target.value)} aria-invalid={Boolean(fieldErrors["names.en"])}
                        aria-describedby={fieldErrors["names.en"] ? "err-name-en" : undefined} />
                        <FieldError id="err-name-en">{fieldErrors["names.en"]}</FieldError></label>
                      <label className="admin-field">{t.nameUz}<input value={form.names.uz} maxLength={160}
                        onChange={event => updateLocalized("names", "uz", event.target.value)} aria-invalid={Boolean(fieldErrors["names.uz"])}
                        aria-describedby={fieldErrors["names.uz"] ? "err-name-uz" : undefined} />
                        <FieldError id="err-name-uz">{fieldErrors["names.uz"]}</FieldError></label>
                      {["ru", "en", "uz"].map(code => (
                        <label className="admin-field admin-field--wide" key={`description-${code}`}>{t.descriptions} — {code.toUpperCase()}
                          <textarea rows={3} maxLength={4000} value={form.descriptions[code]}
                            onChange={event => updateLocalized("descriptions", code, event.target.value)} />
                        </label>
                      ))}
                      <label className="admin-field admin-field--wide">{t.gemstones}
                        <input value={form.gemstonesText} onChange={event => updateField("gemstonesText", event.target.value)}
                          placeholder="Бриллиант, сапфир" aria-invalid={Boolean(fieldErrors.gemstonesText)}
                          aria-describedby={fieldErrors.gemstonesText ? "err-gemstones" : undefined} />
                        <FieldError id="err-gemstones">{fieldErrors.gemstonesText}</FieldError>
                      </label>
                      {["ru", "en", "uz"].map(code => (
                        <label className="admin-field admin-field--wide" key={`characteristics-${code}`}>{t.characteristics} — {code.toUpperCase()}
                          <textarea rows={2} maxLength={4000} value={form.characteristics[code]}
                            onChange={event => updateLocalized("characteristics", code, event.target.value)} />
                        </label>
                      ))}
                      <label className="admin-field admin-field--wide">{t.brand}
                        <input value={form.brand} onChange={event => updateField("brand", event.target.value)} maxLength={100}
                          aria-invalid={Boolean(fieldErrors.brand)} aria-describedby={fieldErrors.brand ? "err-brand" : undefined} />
                        <FieldError id="err-brand">{fieldErrors.brand}</FieldError>
                      </label>
                    </div>
                  </details>
                </div>

                <aside className="admin-preview">
                  <div className="admin-preview-heading"><span>{t.preview}</span><small>{t.previewHint}</small></div>
                  <Photo
                    src={photoVerification.url === form.imageUrl.trim() && photoVerification.status === "loaded"
                      ? form.imageUrl : ""}
                    alt={t.imageUnavailable}
                    className="admin-preview-photo"
                  />
                  <div className="admin-preview-copy">
                    <span>{displayCategory || t.category}</span>
                    <strong>{name || t.nameRu}</strong>
                    {form.sku && <small>{t.sku}: {form.sku}</small>}
                    <b>{previewPrice}</b>
                    <span className={`admin-preview-stock ${form.availability}`}>{form.availability === "in_stock" ? t.inStock : form.availability === "out_of_stock" ? t.outOfStock : t.unknown}</span>
                  </div>
                </aside>
              </div>

              {editingId == null && formMode === "published" &&
                <p className="admin-publish-note">Кнопка «Сохранить» опубликует изделие. В публичном каталоге видны только опубликованные изделия в наличии.</p>}
              {editingId && products.find(item => item.id === editingId)?.published &&
                <p className="admin-publish-note">Публикация существующего изделия сохранится. Для черновика потребуется подтверждение.</p>}
              <div className="admin-form-actions">
                <button className="admin-button admin-button--primary" type="submit" data-mode="published" disabled={busy}>
                  <Save size={16} aria-hidden="true" />{saving ? t.saving : t.save}
                </button>
                <button className="admin-button admin-button--draft" type="submit" data-mode="draft" disabled={busy}>
                  {t.saveDraft}
                </button>
                <button className="admin-button admin-button--quiet" type="button" onClick={requestCloseForm} disabled={busy}>{t.cancel}</button>
              </div>
              </fieldset>
            </form>
          )}

          <div className="admin-list-tools">
            <label className="admin-search">
              <Search size={18} aria-hidden="true" />
              <span className="admin-visually-hidden">{t.search}</span>
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder={t.search} />
              {search && <button type="button" aria-label="Очистить поиск" onClick={() => setSearch("")}><X size={16} /></button>}
            </label>
            <div className="admin-filter-tabs" role="group" aria-label="Фильтры изделий">
              {[
                ["all", t.filterAll], ["in_stock", t.filterAvailable],
                ["out_of_stock", t.filterUnavailable], ["drafts", t.filterDrafts]
              ].map(([key, label]) => <button key={key} type="button" onClick={() => setFilter(key)}
                className={filter === key ? "is-active" : ""} aria-pressed={filter === key}>{label}</button>)}
            </div>
          </div>

          {loadFailed ? (
            <section className="admin-empty-state admin-load-error" role="alert">
              <CircleAlert size={22} aria-hidden="true" /><h3>{t.loadError}</h3>
              <button className="admin-button admin-button--quiet" type="button" onClick={() => load(sessionRef.current)}>{t.retry}</button>
            </section>
          ) : loadingProducts ? (
            <div className="admin-skeleton-list" role="status" aria-label={t.loading}>
              {[0, 1, 2].map(index => <div className="admin-skeleton-row" key={index}>
                <span /><div><i /><i /><i /></div><b />
              </div>)}
            </div>
          ) : products.length === 0 ? (
            <section className="admin-empty-state">
              <span className="admin-empty-ornament"><ImageIcon size={24} aria-hidden="true" /></span>
              <h3>{t.empty}</h3><p>{t.emptyHint}</p>
              <button className="admin-button admin-button--primary" type="button" onClick={startCreate} disabled={busy}><Plus size={17} />{t.noProductsYet}</button>
            </section>
          ) : shownProducts.length === 0 ? (
            <section className="admin-empty-state admin-empty-filtered"><Search size={22} aria-hidden="true" />
              <h3>{t.noResults}</h3><p>{t.noResultsHint}</p>
              <button type="button" className="admin-button admin-button--quiet" onClick={() => { setSearch(""); setFilter("all"); }}>{t.filterAll}</button>
            </section>
          ) : (
            <div className="admin-product-list" aria-live="polite">
              {shownProducts.map(product => {
                const productName = product.names?.ru || t.nameRu;
                const published = Boolean(product.published);
                const available = product.availability === "in_stock";
                const categoryName = CATEGORY_LABELS[product.category] || categoryChoices.find(c => c.value === product.category)?.label || product.category;
                return (
                  <article className="admin-product-row" key={product.id}>
                    <Photo src={product.imageUrl} alt="" className="admin-row-photo" />
                    <div className="admin-product-row-copy">
                      <span className="admin-product-category">{categoryName || "—"}</span>
                      <strong>{productName}</strong>
                      <span className="admin-product-meta">{product.sku ? `${t.sku}: ${product.sku}` : t.sku + ": —"}</span>
                    </div>
                    <div className="admin-product-price">{formatPrice(product) || t.priceMissing}</div>
                    <div className="admin-row-statuses">
                      <span className={`admin-status-pill ${available ? "is-stock" : product.availability === "out_of_stock" ? "is-out" : "is-unknown"}`}>
                        <i aria-hidden="true" />{available ? t.inStock : product.availability === "out_of_stock" ? t.outOfStock : t.unknown}
                      </span>
                      <span className={`admin-status-pill ${published ? "is-published" : "is-draft"}`}>
                        <i aria-hidden="true" />{published ? t.published : t.hidden}
                      </span>
                    </div>
                    <div className="admin-row-actions">
                      <button className="admin-row-action admin-edit-button" type="button" onClick={() => startEdit(product)} disabled={busy}>{t.edit}</button>
                      <button className={`admin-row-action admin-stock-action ${available ? "is-enabled" : ""}`}
                        type="button" onClick={() => changeStock(product)} disabled={busy}
                        aria-label={`${t.stockAction} ${available ? t.outOfStock : t.inStock}`}>
                        {available ? t.outOfStock : t.inStock}
                      </button>
                      <button className={`admin-row-action admin-publication-action ${published ? "is-published" : ""}`}
                        type="button" onClick={() => changePublication(product, !published)} disabled={busy}>
                        {published ? t.hide : t.publish}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      <ConfirmDialog dialog={dialog} onClose={closeDialog} t={t} />
    </main>
  );
}
