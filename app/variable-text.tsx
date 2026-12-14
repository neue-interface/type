"use client";

import { useEffect, useRef, useState } from "react";

export default function VariableText({ fontClassName }: { fontClassName: string }) {
  const [value, setValue] = useState(50);
  const current = useRef(50);
  const target = useRef<number | null>(null);
  const direction = useRef(1);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;

    function animate(time: number) {
      const elapsed = previous ? Math.min(time - previous, 50) : 0;
      previous = time;
      if (target.current !== null) {
        const smoothing = 1 - Math.exp(-elapsed / 120);
        current.current += (target.current - current.current) * smoothing;
      } else if (!reducedMotion.matches) {
        current.current += direction.current * elapsed * 0.015;
        if (current.current >= 100) {
          current.current = 100;
          direction.current = -1;
        } else if (current.current <= 0) {
          current.current = 0;
          direction.current = 1;
        }
      }
      setValue(current.current);
      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className="variable-text-area"
      onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        target.current = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
      }}
      onPointerLeave={() => { target.current = null; }}
      onPointerUp={(event) => { if (event.pointerType !== "mouse") target.current = null; }}
      onPointerCancel={() => { target.current = null; }}
    >
      <span className="variable-text-stack">
        <span className={`variable-text variable-text-outline ${fontClassName}`} aria-hidden="true">
          Text
        </span>
        <span
          className={`variable-text variable-text-foreground ${fontClassName}`}
          style={{ fontVariationSettings: `"wght" ${200 + value * 7}, "wdth" ${62 + value * 0.63}` }}
        >
          Text
        </span>
      </span>
    </div>
  );
}
