import { useEffect, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { productImageUrl } from "../lib/productImage.js";

export default function Photo({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <div className={`admin-photo ${className}`} aria-label={failed ? alt : undefined}>
      {src && !failed
        ? <img src={productImageUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} />
        : <span className="admin-photo-fallback">
          <ImageIcon size={23} aria-hidden="true" /><small>{alt}</small>
        </span>}
    </div>
  );
}
