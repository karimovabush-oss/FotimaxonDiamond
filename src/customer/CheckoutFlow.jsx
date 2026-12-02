import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, MessageCircle } from "lucide-react";
import { cartTotals, formatMinor, resolveCart } from "./shoppingData.js";
import {
  buildCheckoutMessage, buildTelegramUrl, clearCheckoutDraft, sameCheckoutRows,
  saveCheckoutDraft, snapshotCheckoutRows, TELEGRAM_CONTACT_URL,
  validateCheckoutContact
} from "./checkoutData.js";
import ResolutionAwareImage from "../ResolutionAwareImage.jsx";
import { productImageUrl } from "../lib/productImage.js";

function productFor(row) {
  return row.product || row.snapshot || {};
}

function fulfillmentText(value, t) {
  return value === "delivery" ? t.delivery : t.pickup;
}

export default function CheckoutFlow({
  language, t, store, products, catalogState, initialDraft, restoreFromSession, refreshCatalog, onExit
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [step, setStep] = useState(initialDraft.step);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState("idle");
  const needsRestoreCheck = restoreFromSession && ["contact", "review"].includes(initialDraft.step);
  const [restoreChecked, setRestoreChecked] = useState(!needsRestoreCheck);
  const checkoutT = t.checkout;
  const rows = useMemo(() => draft.rows || [], [draft.rows]);
  const activeRows = useMemo(() => resolveCart(store.cart || [], products || [], catalogState),
    [store.cart, products, catalogState]);

  function persist(next, nextStep = step) {
    const value = { ...draft, ...next, step: nextStep };
    setDraft(value);
    setStep(nextStep);
    saveCheckoutDraft(value);
    return value;
  }

  async function verifyCurrentCart() {
    if (typeof refreshCatalog !== "function") throw new Error("CATALOG_REFRESH_UNAVAILABLE");
    const currentCart = store.cart || [];
    if (!currentCart.length) return [];
    const fresh = await refreshCatalog();
    return resolveCart(currentCart, fresh.records, "ready");
  }

  useEffect(() => {
    if (!restoreFromSession || !["contact", "review"].includes(initialDraft.step)) return;
    let active = true;
    setBusy(true);
    verifyCurrentCart().then(freshRows => {
      if (!active) return;
      if (!freshRows.length || freshRows.some(row => !row.available)) {
        setError(checkoutT.unavailable);
        setStep("cart");
        saveCheckoutDraft({ ...draft, rows: snapshotCheckoutRows(freshRows), step: "cart" });
      } else {
        const freshSnapshots = snapshotCheckoutRows(freshRows);
        const changed = !sameCheckoutRows(draft.rows || [], freshSnapshots);
        const nextStep = initialDraft.step === "review" ? "review" : "contact";
        const nextDraft = { ...draft, rows: freshSnapshots, step: nextStep };
        setDraft(nextDraft);
        setStep(nextStep);
        saveCheckoutDraft(nextDraft);
        if (changed && nextStep === "review") setError(checkoutT.updated);
      }
    }).catch(() => {
      if (!active) return;
      setError(checkoutT.refreshFailed);
      setStep("cart");
      saveCheckoutDraft({ ...draft, step: "cart" });
    }).finally(() => {
      if (active) { setBusy(false); setRestoreChecked(true); }
    });
    return () => { active = false; };
    // This restoration check must run once for a session-restored checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setField(field, value) {
    const next = { ...draft, [field]: value };
    setDraft(next);
    saveCheckoutDraft({ ...next, step });
    setError("");
  }

  async function updateReview() {
    setBusy(true);
    setError("");
    try {
      const freshRows = await verifyCurrentCart();
      if (!freshRows.length || freshRows.some(row => !row.available)) {
        setError(checkoutT.unavailable);
        setStep("cart");
        saveCheckoutDraft({ ...draft, rows: snapshotCheckoutRows(freshRows), step: "cart" });
        return false;
      }
      const snapshots = snapshotCheckoutRows(freshRows);
      const next = { ...draft, rows: snapshots };
      setDraft(next);
      return next;
    } catch {
      setError(checkoutT.refreshFailed);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function continueToReview(event) {
    event.preventDefault();
    const validation = validateCheckoutContact(draft);
    if (!validation.ok) {
      setError(validation.error === "name" ? checkoutT.invalidName : checkoutT.invalidPhone);
      return;
    }
    const next = await updateReview();
    if (!next) return;
    const value = { ...next, ...validation.value, step: "review" };
    setDraft(value);
    setStep("review");
    saveCheckoutDraft(value);
  }

  const message = useMemo(() => rows.length && draft.phone
    ? buildCheckoutMessage({
      rows, language, name: draft.name, phone: draft.phone,
      fulfillment: draft.fulfillment, comment: draft.comment
    }) : "", [rows, language, draft.name, draft.phone, draft.fulfillment, draft.comment]);
  const telegramUrl = message ? buildTelegramUrl(message) : "";
  const totals = cartTotals(rows);
  const rowAvailable = activeRows.length === rows.length && activeRows.every(row => row.available);

  function openTelegram(url = telegramUrl) {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function sendToTelegram() {
    if (busy || !rows.length || !rowAvailable || !restoreChecked) return;
    const validation = validateCheckoutContact(draft);
    if (!validation.ok) {
      setError(validation.error === "name" ? checkoutT.invalidName : checkoutT.invalidPhone);
      setStep("contact");
      saveCheckoutDraft({ ...draft, step: "contact" });
      return;
    }
    // Open a tab synchronously inside the user gesture. After the fresh
    // Firestore check completes, navigate that tab to the encoded Telegram URL.
    let telegramTab = null;
    try {
      telegramTab = window.open("about:blank", "_blank");
      if (telegramTab) telegramTab.opener = null;
    } catch { telegramTab = null; }
    setBusy(true);
    setError("");
    try {
      const freshRows = await verifyCurrentCart();
      if (!freshRows.length || freshRows.some(row => !row.available)) {
        telegramTab?.close?.();
        setError(checkoutT.unavailable);
        const value = { ...draft, rows: snapshotCheckoutRows(freshRows), step: "cart" };
        setDraft(value); setStep("cart"); saveCheckoutDraft(value);
        return;
      }
      const freshSnapshots = snapshotCheckoutRows(freshRows);
      if (!sameCheckoutRows(rows, freshSnapshots)) {
        telegramTab?.close?.();
        const value = { ...draft, rows: freshSnapshots, step: "review" };
        setDraft(value); setStep("review"); saveCheckoutDraft(value);
        setError(checkoutT.updated);
        return;
      }
      const value = { ...draft, ...validation.value, step: "return" };
      setDraft(value); setStep("return"); saveCheckoutDraft(value);
      const url = buildTelegramUrl(buildCheckoutMessage({
        rows: freshSnapshots, language, name: value.name, phone: value.phone,
        fulfillment: value.fulfillment, comment: value.comment
      }));
      if (telegramTab) telegramTab.location.replace(url);
      else setError(checkoutT.popupBlocked);
    } catch {
      telegramTab?.close?.();
      setError(checkoutT.refreshFailed);
    } finally {
      setBusy(false);
    }
  }

  async function copyRequest() {
    if (!message) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("CLIPBOARD_UNAVAILABLE");
      await navigator.clipboard.writeText(message);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      const textarea = document.getElementById("checkout-message");
      textarea?.focus();
      textarea?.select();
    }
  }

  function changeStep(nextStep) {
    setError("");
    persist({}, nextStep);
    if (nextStep === "cart") onExit();
  }

  function finish(shouldClear) {
    if (shouldClear) store.clearCart();
    clearCheckoutDraft();
    onExit();
  }

  const summary = (
    <section className="checkout-summary" aria-labelledby="checkout-summary-heading">
      <h2 id="checkout-summary-heading">{checkoutT.summary}</h2>
      <div className="checkout-summary-contact">
        <p><span>{checkoutT.summaryName}</span><strong>{draft.name}</strong></p>
        <p><span>{checkoutT.summaryPhone}</span><strong dir="ltr">{draft.phone}</strong></p>
        <p><span>{checkoutT.summaryFulfillment}</span><strong>{fulfillmentText(draft.fulfillment, checkoutT)}</strong></p>
        {draft.comment.trim() && <p><span>{checkoutT.summaryComment}</span><strong>{draft.comment}</strong></p>}
      </div>
      <div className="checkout-lines">
        {rows.map((row, index) => {
          const product = productFor(row);
          const name = product.names?.[language] || product.names?.ru || product.name || t.unavailable;
          const image = productImageUrl(product.imageUrl || product.image || "");
          const lineTotal = product.priceAmount != null && product.priceCurrency
            ? formatMinor(
              String(BigInt(Math.round(product.priceAmount * 100)) * BigInt(row.quantity)),
              product.priceCurrency, language
            ) : t.priceRequest;
          return <article className="checkout-line" key={`${row.productId}-${index}`}>
            <div className="checkout-line-image"><ResolutionAwareImage src={image} alt=""
              placeholderLabel={t.photoUnavailable} width={84} height={84} loading="lazy" /></div>
            <div className="checkout-line-copy">
              <h3>{name}</h3>
              <p>{t.sku}: {product.sku || "—"} · {t.quantity}: {row.quantity}</p>
              <strong>{lineTotal}</strong>
            </div>
          </article>;
        })}
      </div>
      <div className="checkout-totals">
        {totals.totals.map(({ currency, cents }) => <p key={currency}>
          <span>{t.subtotal} · {currency}</span>
          <strong>{formatMinor(cents, currency, language)}</strong>
        </p>)}
        {totals.hasUnknown && <p><span>{t.priceRequest}</span><strong>{checkoutT.managerPrice}</strong></p>}
      </div>
    </section>
  );

  if (!restoreChecked || (busy && step === "contact")) return (
    <section className="checkout-flow" role="status" aria-live="polite">
      <LoaderCircle className="customer-spin" size={20} aria-hidden="true" /> {checkoutT.checking}
    </section>
  );

  if (step === "cart") return (
    <section className="checkout-flow">
      {error && <p className="customer-form-message is-error" role="alert">{error}</p>}
      <button type="button" className="customer-button customer-button--dark" onClick={onExit}>{checkoutT.backToCart}</button>
    </section>
  );

  return <section className="checkout-flow" aria-labelledby="checkout-flow-title">
    <div className="checkout-flow-head">
      <button type="button" className="checkout-back-button" onClick={() => step === "contact" ? changeStep("cart") : step === "review" ? changeStep("contact") : changeStep("review")}>
        <ArrowLeft size={16} aria-hidden="true" />{step === "contact" ? checkoutT.backToCart : checkoutT.backToEdit}
      </button>
      <span className="customer-kicker">FOTIMAXON DIAMOND</span>
      <h1 id="checkout-flow-title">{checkoutT.title}</h1>
      <ol className="checkout-progress" aria-label={checkoutT.title}>
        {[checkoutT.stepContact, checkoutT.stepReview, checkoutT.stepTelegram].map((label, index) => {
          const currentIndex = step === "contact" ? 0 : step === "review" ? 1 : step === "return" || step === "success" ? 2 : -1;
          return <li key={label} className={index <= currentIndex ? "is-current" : ""} aria-current={index === currentIndex ? "step" : undefined}>
            <span>{index < currentIndex ? <Check size={14} aria-hidden="true" /> : index + 1}</span>{label}
          </li>;
        })}
      </ol>
    </div>

    {error && <p className="customer-form-message is-error" role="alert">{error}</p>}

    {step === "contact" && <form className="checkout-form" onSubmit={continueToReview} noValidate>
      <label className="customer-field">{checkoutT.name}
        <input value={draft.name} onChange={event => setField("name", event.target.value)} maxLength={100}
          autoComplete="name" placeholder={checkoutT.namePlaceholder} required aria-required="true" />
      </label>
      <label className="customer-field">{checkoutT.phone}
        <input type="tel" inputMode="tel" value={draft.phone} onChange={event => setField("phone", event.target.value)}
          maxLength={40} autoComplete="tel" placeholder={checkoutT.phonePlaceholder} required aria-required="true" dir="ltr" />
      </label>
      <fieldset className="checkout-fulfillment">
        <legend>{checkoutT.fulfillment}</legend>
        {["pickup", "delivery"].map(value => <label className="checkout-choice" key={value}>
          <input type="radio" name="fulfillment" value={value} checked={draft.fulfillment === value}
            onChange={() => setField("fulfillment", value)} />
          <span>{checkoutT[value]}</span>
        </label>)}
        {draft.fulfillment === "delivery" && <p>{checkoutT.deliveryHint}</p>}
      </fieldset>
      <label className="customer-field">{checkoutT.comment}
        <textarea value={draft.comment} onChange={event => setField("comment", event.target.value)}
          maxLength={500} rows={3} placeholder={checkoutT.commentPlaceholder} />
      </label>
      <button className="customer-button customer-button--gold checkout-primary" type="submit" disabled={busy}>
        {busy ? <LoaderCircle size={17} className="customer-spin" aria-hidden="true" /> : null}
        {checkoutT.continue}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </form>}

    {step === "review" && <>
      {summary}
      <p className="checkout-no-reservation">{t.reviewCopy}</p>
      <div className="checkout-actions">
        <button type="button" className="customer-button customer-button--dark" onClick={() => changeStep("contact")}>{checkoutT.backToEdit}</button>
        <button type="button" className="customer-button customer-button--gold checkout-primary"
          onClick={sendToTelegram} disabled={busy || !rows.length || !rowAvailable}>
          {busy ? <LoaderCircle size={17} className="customer-spin" aria-hidden="true" /> : null}
          {checkoutT.sendTelegram}<MessageCircle size={16} aria-hidden="true" />
        </button>
      </div>
    </>}

    {step === "return" && <>
      {summary}
      <div className="checkout-return-panel">
        <h2>{checkoutT.returnQuestion}</h2>
        <p>{checkoutT.returnCopy}</p>
        <div className="checkout-actions">
          <button type="button" className="customer-button customer-button--gold checkout-primary" onClick={() => changeStep("success")}>
            <Check size={17} aria-hidden="true" />{checkoutT.didSend}
          </button>
          <button type="button" className="customer-button customer-button--dark" onClick={() => openTelegram()}>{checkoutT.returnTelegram}<MessageCircle size={16} aria-hidden="true" /></button>
        </div>
        <div className="checkout-fallback-actions">
          <button type="button" className="customer-text-button" onClick={copyRequest}>{copyState === "copied" ? t.copied : checkoutT.copyRequest}</button>
          <a href={TELEGRAM_CONTACT_URL} target="_blank" rel="noreferrer">{t.telegram}</a>
        </div>
        <p className={`customer-copy-feedback ${copyState}`} role="status" aria-live="polite">
          {copyState === "failed" ? t.copyFailed : checkoutT.copyFallback}
        </p>
        <label className="customer-visually-hidden" htmlFor="checkout-message">{checkoutT.summary}</label>
        <textarea id="checkout-message" className="customer-inquiry-text" readOnly value={message}
          onFocus={event => event.currentTarget.select()} />
      </div>
    </>}

    {step === "success" && <section className="checkout-success" role="status">
      <span className="checkout-success-mark"><Check size={25} aria-hidden="true" /></span>
      <span className="customer-kicker">FOTIMAXON DIAMOND</span>
      <h2>{checkoutT.successTitle}</h2>
      <p>{checkoutT.successCopy}</p>
      <div className="checkout-actions">
        <button type="button" className="customer-button customer-button--dark" onClick={() => finish(false)}>{checkoutT.keepAfter}</button>
        <button type="button" className="customer-button customer-button--gold" onClick={() => finish(true)}>{checkoutT.clearAfter}</button>
      </div>
    </section>}
  </section>;
}
