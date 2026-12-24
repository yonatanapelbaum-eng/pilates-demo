"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";

const optimized = ["images.unsplash.com", "lh3.googleusercontent.com"];

/** next/image that falls back to the original photo when a link from the sheet doesn't load. */
export default function Photo({ src, fallback, alt, ...rest }: Omit<ImageProps, "src"> & { src: string; fallback: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const current = broken === src ? fallback : src;
  // Catches an image that already failed before the script was running.
  const ref = useCallback(
    (el: HTMLImageElement | null) => {
      if (el?.complete && el.naturalWidth === 0 && el.currentSrc) setBroken(src);
    },
    [src],
  );
  const direct = current.startsWith("https://") && !optimized.includes(new URL(current).hostname);
  return <Image key={current} ref={ref} src={current} alt={alt} unoptimized={direct} onError={() => setBroken(src)} {...rest} />;
}
