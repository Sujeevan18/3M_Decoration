import { useState } from 'react';
import { assetUrl } from '../api.js';

// Shows the photo; if the file is missing, shows a glowing placeholder instead.
export default function Img({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <div className={`img-fallback ${className}`} role="img" aria-label={alt} />;
  return <img className={className} src={assetUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
