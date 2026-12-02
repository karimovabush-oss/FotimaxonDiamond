import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";

export default function ResolutionAwareImage({
  src,
  alt = "",
  placeholderLabel,
  width = 640,
  height = 640,
  loading = "lazy",
  fetchPriority,
  className = ""
}) {
  const [failed, setFailed] = useState(false);
  const available = typeof src === "string" && src.trim().length > 0;
  const setResolutionBoundHoverScale = event => {
    const image = event.currentTarget;
    const bounds = image.getBoundingClientRect();
    const horizontalLimit = bounds.width > 0 ? image.naturalWidth / bounds.width : 1;
    const verticalLimit = bounds.height > 0 ? image.naturalHeight / bounds.height : 1;
    const scale = Math.max(1, Math.min(1.06, horizontalLimit, verticalLimit));
    image.style.setProperty("--natural-hover-scale", scale.toFixed(3));
  };

  useEffect(() => setFailed(false), [src]);

  if (!available || failed) {
    return (
      <span className={`resolution-image-placeholder${className ? ` ${className}` : ""}`}
        role="img" aria-label={placeholderLabel || alt || "Image unavailable"}>
        <ImageOff size={24} strokeWidth={1.35} aria-hidden="true" />
        {placeholderLabel && <span>{placeholderLabel}</span>}
      </span>
    );
  }

  return (
    <img
      className={`resolution-aware-image${className ? ` ${className}` : ""}`}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      fetchpriority={fetchPriority}
      decoding="async"
      onLoad={setResolutionBoundHoverScale}
      onError={() => setFailed(true)}
    />
  );
}
