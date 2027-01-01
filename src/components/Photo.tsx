"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Image avec contenu de remplacement si le fichier manque. */
export function Photo({ src, alt, className, style, fallback, eager }: {
  src: string; alt: string; className?: string; style?: CSSProperties; fallback: ReactNode; eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // L'erreur peut arriver avant que React soit prêt
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) return fallback;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt={alt} className={className} style={style} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />;
}
