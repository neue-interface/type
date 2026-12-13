"use client";

import { useEffect, useRef, useState } from "react";
import DemoHeader from "../demo-header";

type FieldPoint = { id: number; x: number; y: number; radius: number; intensity: number };
type CursorSettings = { radius: number; intensity: number };
type Letter = { ch: string; x: number; y: number };
type Layout = { fontSize: number; items: Letter[] };

const passage =
  "Typography is not only what is written, but how it stands in space. A letterform has weight, width, and posture, and each can change with what moves around it. Bring something close and the type responds, gathering strength as if leaning toward a voice. Move away and it settles back into quiet. A field of influence is invisible, yet everything inside it is rearranged. Place a point and the page holds a permanent pressure, a small weather system of its own. Add another and the fields meet, overlap, and argue. Instead of styling text directly, we shape the conditions around it and let the letters answer. Proximity becomes a design tool, distance a kind of silence, and the page a place where relationships are made visible.";
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const DEFAULT_CURSOR: CursorSettings = { radius: 180, intensity: 80 };
const BUCKETS = 20;
const BUCKET_SETTINGS = Array.from({ length: BUCKETS + 1 }, (_, bucket) => {
  const t = bucket / BUCKETS;
  return `'wght' ${Math.round(200 + t * 700)}, 'wdth' ${Math.round(62 + t * 63)}`;
});

export default function FieldCanvas({ fontClassName }: { fontClassName: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const nextId = useRef(3);
  const seeded = useRef(false);
  const dragging = useRef<number | null>(null);
  const sizeRef = useRef({ width: 0, height: 0 });
  const layoutRef = useRef<Layout | null>(null);
  const bucketCache = useRef<{ items: Letter[]; values: Int16Array } | null>(null);
  const pointsRef = useRef<FieldPoint[]>([]);
  const selectedRef = useRef<number | null>(null);
  const cursorSettingsRef = useRef<CursorSettings>(DEFAULT_CURSOR);
  const cursorTarget = useRef({ x: 0, y: 0, active: false });
  const cursorSmooth = useRef({ x: 0, y: 0, active: false, init: false });

  const [points, setPoints] = useState<FieldPoint[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [cursorSettings, setCursorSettings] = useState<CursorSettings>(DEFAULT_CURSOR);
  const [layout, setLayout] = useState<Layout | null>(null);

  useEffect(() => { pointsRef.current = points; }, [points]);
  useEffect(() => { selectedRef.current = selectedId; }, [selectedId]);
  useEffect(() => { cursorSettingsRef.current = cursorSettings; }, [cursorSettings]);
  useEffect(() => { layoutRef.current = layout; }, [layout]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (event.key === "Escape") { setSelectedId(null); return; }
      if ((event.key === "Backspace" || event.key === "Delete") && selectedRef.current !== null) {
        event.preventDefault();
        const id = selectedRef.current;
        setPoints((all) => all.filter((point) => point.id !== id));
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = document.createElement("canvas").getContext("2d");
    if (!measure) return;
    const family = getComputedStyle(el).fontFamily;
    function arrange(width: number, height: number) {
      if (!width || !height || !measure) return;
      const prev = sizeRef.current;
      if (!seeded.current && width > 0 && height > 0) {
        seeded.current = true;
        setPoints([
          { id: 1, x: width * 0.3, y: height * 0.62, radius: 200, intensity: 70 },
          { id: 2, x: width * 0.68, y: height * 0.38, radius: 240, intensity: 85 },
        ]);
      } else if (prev.width > 0 && (prev.width !== width || prev.height !== height)) {
        const sx = width / prev.width;
        const sy = height / prev.height;
        setPoints((all) => all.map((point) => ({ ...point, x: clamp(point.x * sx, 0, width), y: clamp(point.y * sy, 0, height) })));
        cursorTarget.current.x *= sx;
        cursorTarget.current.y *= sy;
        cursorSmooth.current.x *= sx;
        cursorSmooth.current.y *= sy;
      }
      sizeRef.current = { width, height };

      // Reserve each glyph's advance before applying the field so words never rewrap on hover.
      const fontSize = clamp(Math.round(width / 54), 19, 32);
      measure.font = `800 ${fontSize}px ${family}`;
      const words = passage.split(" ").map((word) => {
        const letters = Array.from(word, (ch) => ({ ch, advance: measure.measureText(ch).width * 1.15 }));
        return { letters, width: letters.reduce((sum, letter) => sum + letter.advance, 0) };
      });
      const rows = Math.max(1, Math.floor(height / (fontSize * 1.4)));
      const items: Letter[] = [];
      let index = 0;
      for (let row = 0; row < rows; row++) {
        let x = 0;
        const y = (row + 0.5) * height / rows;
        while (x === 0 || x + words[index].width <= width) {
          for (const { ch, advance } of words[index].letters) {
            items.push({ ch, x: x + advance / 2, y });
            x += advance;
          }
          x += fontSize * 0.38;
          index = (index + 1) % words.length;
        }
      }
      setLayout({ fontSize, items });
    }
    const observer = new ResizeObserver(([entry]) => {
      arrange(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    document.fonts.ready.then(() => {
      if (el.isConnected) arrange(el.clientWidth, el.clientHeight);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const currentLayout = layoutRef.current;

      const target = cursorTarget.current;
      const smooth = cursorSmooth.current;
      if (target.active) {
        if (!smooth.init) { smooth.x = target.x; smooth.y = target.y; smooth.init = true; }
        smooth.x += (target.x - smooth.x) * 0.2;
        smooth.y += (target.y - smooth.y) * 0.2;
        smooth.active = true;
      } else {
        smooth.active = false;
        smooth.init = false;
      }

      if (!currentLayout) return;
      let cache = bucketCache.current;
      if (!cache || cache.items !== currentLayout.items) {
        cache = { items: currentLayout.items, values: new Int16Array(currentLayout.items.length).fill(-1) };
        bucketCache.current = cache;
      }

      const fields = pointsRef.current.map((point) => ({ x: point.x, y: point.y, radius: point.radius, factor: point.intensity / 100 }));
      if (smooth.active) {
        fields.push({ x: smooth.x, y: smooth.y, radius: cursorSettingsRef.current.radius, factor: cursorSettingsRef.current.intensity / 100 });
      }

      for (let i = 0; i < currentLayout.items.length; i++) {
        const letter = currentLayout.items[i];
        let total = 0;
        for (const field of fields) {
          const dx = letter.x - field.x;
          const dy = letter.y - field.y;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq >= field.radius * field.radius) continue;
          const t = 1 - Math.sqrt(distanceSq) / field.radius;
          const falloff = t * t * (3 - 2 * t);
          const contribution = clamp(falloff * field.factor, 0, 1);
          total += contribution * (1 - total);
          if (total >= 0.999) break;
        }
        const bucket = Math.round(total * BUCKETS);
        if (bucket === cache.values[i]) continue;
        cache.values[i] = bucket;
        const el = letterRefs.current[i];
        if (el) el.style.fontVariationSettings = BUCKET_SETTINGS[bucket];
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const selectedPoint = points.find((point) => point.id === selectedId) ?? null;
  const radiusValue = selectedPoint ? selectedPoint.radius : cursorSettings.radius;
  const intensityValue = selectedPoint ? selectedPoint.intensity : cursorSettings.intensity;

  function position(event: React.PointerEvent) {
    const rect = stage.current!.getBoundingClientRect();
    return { x: clamp(event.clientX - rect.left, 0, rect.width), y: clamp(event.clientY - rect.top, 0, rect.height) };
  }

  function updateRadius(value: number) {
    if (selectedPoint) setPoints((all) => all.map((point) => point.id === selectedPoint.id ? { ...point, radius: value } : point));
    else setCursorSettings((settings) => ({ ...settings, radius: value }));
  }

  function updateIntensity(value: number) {
    if (selectedPoint) setPoints((all) => all.map((point) => point.id === selectedPoint.id ? { ...point, intensity: value } : point));
    else setCursorSettings((settings) => ({ ...settings, intensity: value }));
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const pt = position(event);
    cursorTarget.current.active = false;
    event.currentTarget.setPointerCapture(event.pointerId);

    let nearest: FieldPoint | null = null;
    let nearestDistance = Infinity;
    for (const point of points) {
      const distance = Math.hypot(point.x - pt.x, point.y - pt.y);
      if (distance < nearestDistance) { nearest = point; nearestDistance = distance; }
    }

    if (nearest && nearestDistance <= 14) {
      setSelectedId(nearest.id);
      dragging.current = nearest.id;
    } else {
      const point: FieldPoint = { id: nextId.current++, x: pt.x, y: pt.y, radius: radiusValue, intensity: intensityValue };
      setPoints([...points, point]);
      setSelectedId(point.id);
      dragging.current = point.id;
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const pt = position(event);
    cursorTarget.current = { x: pt.x, y: pt.y, active: dragging.current === null };
    if (dragging.current !== null) {
      const id = dragging.current;
      setPoints((all) => all.map((point) => point.id === id ? { ...point, x: pt.x, y: pt.y } : point));
    }
  }

  function onPointerUp() {
    dragging.current = null;
  }

  return (
    <section className="workspace" aria-label="Interactive type field experiment">
      <DemoHeader onClear={() => { cursorTarget.current.active = false; setPoints([]); setSelectedId(null); }} />
      <div
        className={`field-stage ${fontClassName}`}
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => { if (selectedPoint) cursorTarget.current.active = false; }}
      >
        <div className="field-letters" style={layout ? { fontSize: layout.fontSize } : undefined} aria-hidden="true">
          {layout?.items.map((letter, index) => (
            <span
              key={index}
              ref={(el) => { letterRefs.current[index] = el; }}
              className="field-letter"
              style={{ left: letter.x, top: letter.y }}
            >
              {letter.ch}
            </span>
          ))}
        </div>
        {points.map((point) => (
          <span key={point.id} className="field-point-wrap" style={{ left: point.x, top: point.y }}>
            {point.id === selectedId && (
              <span
                className="field-point-radius"
                style={{ width: point.radius * 2, height: point.radius * 2 }}
              />
            )}
            <span className={`field-point${point.id === selectedId ? " selected" : ""}`} />
          </span>
        ))}
        <span className="sr-only">{passage}</span>
      </div>
      <div className="field-controls">
        {selectedPoint && <button className="field-target" onClick={() => setSelectedId(null)}>Done</button>}
        <label className="field-control">
          Radius
          <input type="range" min={40} max={450} step={5} value={radiusValue} onChange={(event) => updateRadius(Number(event.target.value))} />
          <span className="field-value">{radiusValue}px</span>
        </label>
        <label className="field-control">
          Intensity
          <input type="range" min={0} max={150} step={1} value={intensityValue} onChange={(event) => updateIntensity(Number(event.target.value))} />
          <span className="field-value">{intensityValue}%</span>
        </label>
      </div>
    </section>
  );
}
