import getCustomerMessages from "./messages.js";
import "./customer.css";

export default function CustomerToast({ store, language }) {
  const t = getCustomerMessages(language);
  const text = t.toast[store.toast?.key] || (store.storageUnavailable ? t.toast.storageUnavailable : "");
  if (!text) return null;
  return <div className="customer-toast" role="status" aria-live="polite">
    <span>{text}</span>
    {store.toast && <button type="button" onClick={store.dismissToast} aria-label={t.dismiss}>×</button>}
  </div>;
}
