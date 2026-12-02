import { productImageUrl } from "../lib/productImage.js";
import ResolutionAwareImage from "../ResolutionAwareImage.jsx";

export default function Photo({ src, alt, className = "" }) {
  return (
    <div className={`admin-photo ${className}`}>
      <ResolutionAwareImage src={productImageUrl(src)} alt={alt}
        placeholderLabel={alt} width={240} height={235} loading="lazy" />
    </div>
  );
}
