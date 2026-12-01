import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Heart, LoaderCircle, LockKeyhole, MessageCircle, Minus, Plus, ShoppingBag, Trash2, UserRound, X } from "lucide-react";
import { buildInquiry, cartTotals, formatMinor, resolveCart } from "./shoppingData.js";
import getCustomerMessages, { customerErrorMessage } from "./messages.js";
import "./customer.css";

const TELEGRAM_URL = "https://t.me/fotimaxon_gold";

function PageHeading({ kicker, title, copy }) {
  return <header className="customer-heading"><span className="customer-kicker">{kicker}</span><h1>{title}</h1>{copy && <p>{copy}</p>}</header>;
}

function SyncNotice({ store, t }) {
  const state = store.syncState || (store.user ? "loading" : "guest");
  return (
    <div className={`customer-sync customer-sync--${state}`} role="status">
      <span className="customer-sync-mark" aria-hidden="true" />
      <span>{!store.user && store.storageUnavailable ? t.toast.storageUnavailable : t.sync[state] || t.sync.loading}</span>
      {store.syncError && <span className="customer-sync-detail">{store.syncError === "rules" ? t.sync.unavailable : t.sync.error}</span>}
      {store.user && ["error", "unavailable"].includes(state) && <button type="button" className="customer-text-button" onClick={store.retrySync}>{t.retry}</button>}
    </div>
  );
}

export function CustomerToast({ store, language }) {
  const t = getCustomerMessages(language);
  const text = t.toast[store.toast?.key] || (store.storageUnavailable ? t.toast.storageUnavailable : "");
  if (!text) return null;
  return <div className="customer-toast" role="status" aria-live="polite">
    <span>{text}</span>
    {store.toast && <button type="button" onClick={store.dismissToast} aria-label={t.dismiss}><X size={17} /></button>}
  </div>;
}

function EmptyState({ icon: Icon, title, copy, action }) {
  return <div className="customer-empty"><span className="customer-empty-mark"><Icon size={24} strokeWidth={1.35} aria-hidden="true" /></span><h2>{title}</h2><p>{copy}</p>{action}</div>;
}

export default function CustomerPages({ page, language, store, products, catalogState, renderProductCard, formatPrice, onNavigate }) {
  const t = getCustomerMessages(language);
  if (page === "favorites") return <FavoritesPage {...{ language, store, products, catalogState, renderProductCard, onNavigate, t }} />;
  if (page === "cart") return <CartPage {...{ language, store, products, catalogState, formatPrice, onNavigate, t }} />;
  if (page === "account") return <AccountPage {...{ language, store, onNavigate, t }} />;
  return null;
}

function FavoritesPage({ language, store, products = [], catalogState, renderProductCard, onNavigate, t }) {
  const ids = store.favorites || [];
  const productById = useMemo(() => new Map(products.map((item) => [String(item.id), item])), [products]);
  const saved = ids.map((id) => productById.get(String(id))).filter(Boolean);
  const missing = ids.filter((id) => !productById.has(String(id)));
  return (
    <main className="customer-page page-favorites">
      <div className="customer-wrap">
        <PageHeading kicker="FOTIMAXON DIAMOND" title={t.savedTitle} copy={t.savedIntro} />
        <SyncNotice store={store} t={t} />
        {catalogState !== "ready" && ids.length > 0 ? <div className="customer-catalog-note" role="status">{catalogState === "error" ? t.unverified : t.catalogLoading}</div> : null}
        {!ids.length ? <EmptyState icon={Heart} title={t.emptyFavorites} copy={t.emptyFavoritesCopy} action={<button className="customer-button customer-button--dark" onClick={() => onNavigate?.("catalog")} type="button">{t.browse}<ArrowRight size={16} aria-hidden="true" /></button>} /> :
          <div className="customer-favorites">
            {saved.length > 0 && <div className="product-grid customer-product-grid">{saved.map((item, index) => renderProductCard?.(item, index))}</div>}
            {missing.length > 0 && <section className="customer-missing" aria-label={t.unavailable}>
              {missing.map((id) => <article className="customer-missing-row" key={String(id)}>
                <span className="customer-missing-icon"><Heart size={19} aria-hidden="true" /></span>
                <div><strong>{t.unavailable}</strong><p>{catalogState === "ready" ? t.unavailable : t.catalogLoading}</p></div>
                <button type="button" className="customer-icon-button customer-remove-favorite" onClick={() => store.toggleFavorite(id)} aria-label={`${t.remove}: ${t.unavailable}`}><Trash2 size={18} aria-hidden="true" /></button>
              </article>)}
            </section>}
          </div>}
        {!store.user && <div className="customer-guest-note">{t.guestNote}</div>}
      </div>
    </main>
  );
}

function displayName(row, language) {
  const names = row.product?.names || row.snapshot?.names || {};
  return names[language] || names.ru || names.en || names.uz || row.product?.name || "";
}

function CartPage({ language, store, products = [], catalogState, formatPrice, onNavigate, t }) {
  const rows = useMemo(() => resolveCart(store.cart || [], products, catalogState), [store.cart, products, catalogState]);
  const { totals, hasUnknown } = cartTotals(rows);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [copyState, setCopyState] = useState("idle");
  const allVerified = catalogState === "ready" && rows.length > 0 && rows.every((row) => row.available);
  const message = useMemo(() => reviewOpen && allVerified ? buildInquiry(rows, language) : "", [reviewOpen, allVerified, rows, language]);

  useEffect(() => { setCopyState("idle"); }, [message]);

  const openReview = () => {
    if (!allVerified) return;
    setCopyState("idle");
    setReviewOpen(true);
  };
  const copyMessage = async () => {
    if (!allVerified || !message) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(message);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      document.getElementById("customer-inquiry-text")?.focus();
      document.getElementById("customer-inquiry-text")?.select();
    }
  };
  const totalsLabel = (currency, cents) => {
    return formatMinor(cents, currency, language);
  };

  return (
    <main className="customer-page page-cart">
      <div className="customer-wrap">
        <PageHeading kicker="FOTIMAXON DIAMOND" title={t.cartTitle} copy={t.cartIntro} />
        <SyncNotice store={store} t={t} />
        {!rows.length ? <EmptyState icon={ShoppingBag} title={t.emptyCart} copy={t.emptyCartCopy} action={<button className="customer-button customer-button--dark" onClick={() => onNavigate?.("catalog")} type="button">{t.browse}<ArrowRight size={16} aria-hidden="true" /></button>} /> :
          <>
            <div className="customer-cart-layout">
              <section className="customer-cart-list" aria-label={t.cartTitle}>
                {rows.map((row) => {
                  const title = displayName(row, language) || t.unavailable;
                  const image = row.product ? (row.product.image || row.product.imageUrl || "") : (row.snapshot?.imageUrl || "");
                  const priced = row.product || row.snapshot;
                  const price = priced?.priceAmount != null && priced?.priceCurrency
                    ? (formatPrice ? formatPrice(priced) : t.priceRequest)
                    : t.priceRequest;
                  return <article className={`customer-cart-row${row.available ? "" : " is-unverified"}`} key={String(row.productId)}>
                    <div className="customer-cart-photo">{image ? <img src={image} alt="" /> : <span aria-hidden="true"><ShoppingBag size={22} /></span>}</div>
                    <div className="customer-cart-copy">
                      <span className="customer-item-kicker">{t.item}</span>
                      <h2>{title}</h2>
                      {(row.product?.sku || row.snapshot?.sku) && <p className="customer-sku">{t.sku}: {row.product?.sku || row.snapshot?.sku}</p>}
                      <p className="customer-cart-price">{price}</p>
                      {priced?.priceAmount != null && priced?.priceCurrency && <p className="customer-cart-line-total">
                        {{ ru: "Сумма", en: "Line total", uz: "Qator jami" }[language]}: {
                          formatMinor(String(BigInt(Math.round(priced.priceAmount * 100)) * BigInt(row.quantity)), priced.priceCurrency, language)}
                      </p>}
                      {!row.available && <p className="customer-unverified">{t.unavailableItem}</p>}
                    </div>
                    <div className="customer-quantity" aria-label={t.quantity}>
                      <button type="button" aria-label={t.decrease} disabled={row.quantity <= 1} onClick={() => store.changeQuantity(row.productId, row.quantity - 1)}><Minus size={15} /></button>
                      <output aria-label={`${t.quantity}: ${row.quantity}`}>{row.quantity}</output>
                      <button type="button" aria-label={t.increase} disabled={row.quantity >= 999} onClick={() => store.changeQuantity(row.productId, row.quantity + 1)}><Plus size={15} /></button>
                    </div>
                    <button type="button" className="customer-icon-button customer-cart-remove" aria-label={`${t.removeItem}: ${title}`} onClick={() => store.removeFromCart(row.productId)}><Trash2 size={17} /></button>
                  </article>;
                })}
              </section>
              <aside className="customer-total-panel">
                <span className="customer-kicker">{t.subtotal}</span>
                {totals.length ? totals.map(({ currency, cents }) => <div className="customer-total-line" key={currency}><span>{currency}</span><strong>{totalsLabel(currency, cents)}</strong></div>) : <div className="customer-total-line"><span>{t.priceRequest}</span></div>}
                {hasUnknown && <p className="customer-total-note">{t.unknownPrice}</p>}
                {!allVerified && <p className="customer-total-warning" role="status">{t.unverified}</p>}
                <button type="button" className="customer-button customer-button--gold customer-request-button" onClick={openReview} disabled={!allVerified}>{t.prepareRequest}<ArrowRight size={16} aria-hidden="true" /></button>
                <p className="customer-no-order">{t.reviewCopy}</p>
                <button type="button" className="customer-clear-button" onClick={() => {
                  if (window.confirm(language === "ru" ? "Очистить подборку?" : language === "uz" ? "Tanlov tozalansinmi?" : "Clear this selection?")) store.clearCart();
                }}>{t.clearCart}</button>
              </aside>
            </div>
            {reviewOpen && <section className="customer-review" aria-labelledby="customer-review-title">
              <div className="customer-review-head"><div><span className="customer-kicker">{t.item}</span><h2 id="customer-review-title">{t.reviewTitle}</h2><p>{t.reviewCopy}</p></div><button type="button" className="customer-icon-button" onClick={() => setReviewOpen(false)} aria-label={t.closeReview}>×</button></div>
              <label className="customer-visually-hidden" htmlFor="customer-inquiry-text">{t.reviewTitle}</label>
              <textarea id="customer-inquiry-text" className="customer-inquiry-text" readOnly value={message} onFocus={(event) => event.currentTarget.select()} />
              <p className={`customer-copy-feedback ${copyState}`} role="status" aria-live="polite">
                {copyState === "copied" ? t.copied : copyState === "failed" ? t.copyFailed : t.telegramNote}
              </p>
              <div className="customer-review-actions">
                <button type="button" className="customer-button customer-button--dark" onClick={copyMessage} disabled={!allVerified}><Check size={16} aria-hidden="true" />{t.copyMessage}</button>
                <a className="customer-button customer-button--gold" href={allVerified ? TELEGRAM_URL : undefined} aria-disabled={!allVerified} tabIndex={allVerified ? 0 : -1} target="_blank" rel="noreferrer" onClick={(event) => { if (!allVerified) event.preventDefault(); }}>{t.telegram}<MessageCircle size={16} aria-hidden="true" /></a>
              </div>
            </section>}
          </>}
        {!store.user && <div className="customer-guest-note">{t.guestNote}</div>}
      </div>
    </main>
  );
}

function AccountPage({ language, store, onNavigate, t }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const user = store.user;
  const resetMode = mode === "reset";
  const setAuthMode = (next) => { setMode(next); setError(""); setNotice(""); setPassword(""); };
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(""); setNotice("");
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(t.emailInvalid); return; }
    if (mode === "register" && name.length > 100) { setError(t.nameMax); return; }
    if (!resetMode && password.length < 6) { setError(t.passwordMin); return; }
    if (!resetMode && password.length > 128) { setError(t.passwordMax); return; }
    setBusy(true);
    try {
      await store.authAction(mode, { email: email.trim(), password, name: name.trim() });
      if (resetMode) setNotice(t.resetSent);
      else { setPassword(""); setName(""); }
    } catch (err) {
      const friendly = customerErrorMessage(err, language, mode);
      setError(friendly);
    } finally { setBusy(false); }
  };
  const handleLogout = async () => {
    setBusy(true); setError("");
    try { await store.logout(); } catch { setError(t.authGeneric); }
    finally { setBusy(false); }
  };

  return (
    <main className="customer-page page-account">
      <div className="customer-wrap customer-account-wrap">
        <PageHeading kicker="FOTIMAXON DIAMOND" title={t.accountTitle} copy={t.accountIntro} />
        <SyncNotice store={store} t={t} />
        {user ? <section className="customer-profile">
          <div className="customer-profile-mark"><UserRound size={24} strokeWidth={1.4} /></div>
          <span className="customer-kicker">{t.signedIn}</span>
          <h2>{user.displayName || user.email}</h2>
          <p>{user.email}</p>
          <p className="customer-profile-copy">{store.syncState === "ready" ? t.signedCopy : store.syncState === "error" ? t.cloudUnavailable : t.sync.loading}</p>
          <div className="customer-profile-links">
            <button type="button" onClick={() => onNavigate?.("favorites")}><Heart size={17} />{t.favoritesCount}<strong>{store.favoriteCount ?? store.favorites?.length ?? 0}</strong></button>
            <button type="button" onClick={() => onNavigate?.("cart")}><ShoppingBag size={17} />{t.cartCount}<strong>{store.cartCount ?? 0}</strong></button>
          </div>
          {error && <p className="customer-form-message is-error" role="alert">{error}</p>}
          <button type="button" className="customer-button customer-button--dark customer-logout" onClick={handleLogout} disabled={busy}>{busy && <LoaderCircle size={16} className="customer-spin" />}{t.logout}</button>
        </section> : <section className="customer-auth-panel">
          <div className="customer-auth-mark"><LockKeyhole size={22} strokeWidth={1.4} /></div>
          <div className="customer-auth-tabs" role="tablist" aria-label={t.accountTitle}>
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "is-active" : ""} onClick={() => setAuthMode("login")}>{t.signIn}</button>
            <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "is-active" : ""} onClick={() => setAuthMode("register")}>{t.register}</button>
          </div>
          <form onSubmit={handleSubmit} noValidate>
            {mode === "register" && <label className="customer-field">{t.name}<input type="text" value={name} maxLength={101} autoComplete="name" onChange={(event) => setName(event.target.value)} aria-describedby="customer-name-hint" /><small id="customer-name-hint">{t.nameHint}</small></label>}
            <label className="customer-field">{t.email}<input type="email" value={email} maxLength={254} autoComplete="email" onChange={(event) => setEmail(event.target.value)} required /></label>
            {!resetMode && <label className="customer-field">{t.password}<input type="password" value={password} maxLength={129} autoComplete={mode === "register" ? "new-password" : "current-password"} onChange={(event) => setPassword(event.target.value)} required /></label>}
            {error && <p className="customer-form-message is-error" role="alert">{error}</p>}
            {notice && <p className="customer-form-message is-success" role="status">{notice}</p>}
            <button type="submit" className="customer-button customer-button--dark customer-auth-submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="customer-spin" /> : null}{resetMode ? t.submitReset : mode === "register" ? t.submitRegister : t.submitLogin}</button>
          </form>
          <div className="customer-auth-links">
            {mode === "login" && <button type="button" onClick={() => setAuthMode("reset")}>{t.forgot}<ArrowRight size={14} /></button>}
            {resetMode ? <button type="button" onClick={() => setAuthMode("login")}>{t.editMode}<ChevronDown size={14} /></button> :
              <button type="button" onClick={() => setAuthMode(mode === "register" ? "login" : "register")}>{mode === "register" ? t.haveAccount : t.noAccount}</button>}
          </div>
        </section>}
        {!store.user && <p className="customer-guest-note">{t.guestNote}</p>}
      </div>
    </main>
  );
}
