"use client";

import { useEffect, useRef, useState } from "react";

/** A page shown as a live thumbnail: rendered at `width` px and scaled down to fit its box. Not interactive. */
export function ScaledFrame({ src, title, width = 1440, ratio = 10 / 16 }: { src: string; title: string; width?: number; ratio?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="pointer-events-none relative w-full overflow-hidden" style={{ aspectRatio: `${1 / ratio}` }} aria-hidden="true">
      <iframe src={src} title={title} tabIndex={-1} loading="lazy" className="absolute left-0 top-0 origin-top-left border-0"
        style={{ width, height: width * ratio, transform: `scale(${scale})` }} />
    </div>
  );
}
