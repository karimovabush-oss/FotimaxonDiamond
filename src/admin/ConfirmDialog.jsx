import { useEffect, useRef } from "react";
import { CircleAlert } from "lucide-react";

export default function ConfirmDialog({ dialog, onClose, t }) {
  const panelRef = useRef(null);
  useEffect(() => {
    if (!dialog) return undefined;
    const previous = document.activeElement;
    const focusables = () => [...(panelRef.current?.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]'
    ) || [])].filter(element => element.getClientRects().length);
    focusables()[0]?.focus();
    const onKey = event => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "Tab") {
        const items = focusables();
        if (!items.length) return;
        if (event.shiftKey && document.activeElement === items[0]) {
          event.preventDefault();
          items.at(-1).focus();
        } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
          event.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      requestAnimationFrame(() => previous?.isConnected && previous.focus());
    };
  }, [dialog, onClose]);
  if (!dialog) return null;
  return (
    <div className="admin-dialog-scrim" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="admin-confirm-dialog" role="alertdialog" aria-modal="true"
        aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-copy" ref={panelRef}>
        <span className="admin-dialog-mark"><CircleAlert size={21} aria-hidden="true" /></span>
        <h2 id="admin-confirm-title">{dialog.title}</h2>
        <p id="admin-confirm-copy">{dialog.body}</p>
        <div className="admin-dialog-actions">
          <button type="button" className="admin-button admin-button--quiet" onClick={onClose}>{dialog.cancelLabel || t.cancel}</button>
          <button type="button" className="admin-button admin-button--danger" onClick={dialog.confirm}>{dialog.confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
