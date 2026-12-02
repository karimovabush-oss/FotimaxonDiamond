import { useEffect, useRef, useState } from "react";
import { getProductImageUrlIssue } from "../../shared/productSchema.js";
import FieldError from "./FieldError.jsx";

export default function ProductPhotoUrlField({
  value = "",
  onChange,
  onStatusChange,
  disabled = false,
  error = "",
  messages
}) {
  const url = value.trim();
  const issue = getProductImageUrlIssue(url);
  const currentUrl = useRef(url);
  currentUrl.current = url;
  const [imageStatus, setImageStatus] = useState("empty");

  useEffect(() => {
    if (!url) {
      setImageStatus("empty");
      onStatusChange(url, "empty");
      return;
    }
    if (issue) {
      const status = issue === "private" ? "blocked" : "invalid";
      setImageStatus(status);
      onStatusChange(url, status);
      return;
    }
    setImageStatus("loading");
    onStatusChange(url, "loading");
  }, [url, issue, onStatusChange]);

  function handleLoad(event) {
    const image = event.currentTarget;
    if (currentUrl.current !== url) return;
    if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
      handleError();
      return;
    }
    const markLoaded = () => {
      if (currentUrl.current !== url) return;
      setImageStatus("loaded");
      onStatusChange(url, "loaded");
    };
    if (typeof image.decode === "function") {
      image.decode().then(markLoaded).catch(handleError);
    } else markLoaded();
  }

  function handleError() {
    if (currentUrl.current !== url) return;
    setImageStatus("error");
    onStatusChange(url, "error");
  }

  const statusText = imageStatus === "loading" ? messages.checking
    : imageStatus === "loaded" ? messages.loaded
      : imageStatus === "error" ? messages.loadError
        : issue === "private" ? messages.publicOnly
          : issue && issue !== "missing" ? messages.invalid : "";
  const descriptionIds = ["photo-url-hint", "photo-url-status", error ? "err-image" : ""]
    .filter(Boolean).join(" ");

  return (
    <div className="admin-photo-url-field admin-field admin-field--wide">
      <label htmlFor="product-photo-url">
        <span>{messages.label} <span className="admin-required-mark" aria-hidden="true">*</span></span>
        <input
          id="product-photo-url"
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder={messages.placeholder}
          value={value}
          onChange={event => onChange(event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error || (issue && issue !== "missing"))}
          aria-describedby={descriptionIds}
          aria-required="false"
        />
      </label>
      <small id="photo-url-hint" className="admin-photo-url-hint">{messages.hint} {messages.requiredForPublish}.</small>
      {statusText && (
        <p
          id="photo-url-status"
          className={`admin-photo-url-status is-${imageStatus}`}
          data-state={imageStatus}
          role={imageStatus === "error" || imageStatus === "blocked" || imageStatus === "invalid" ? "alert" : "status"}
          aria-live="polite"
        >
          {statusText}
        </p>
      )}
      {error && <FieldError id="err-image">{error}</FieldError>}
      <div className={`admin-photo-url-preview ${imageStatus === "loaded" ? "is-loaded" : ""}`}>
        {url && !issue && imageStatus !== "error" && (
          <img
            key={url}
            src={url}
            alt={messages.label}
            referrerPolicy="no-referrer"
            onLoad={handleLoad}
            onError={handleError}
          />
        )}
        {imageStatus !== "loaded" && <span aria-hidden="true">{statusText || messages.label}</span>}
      </div>
    </div>
  );
}
