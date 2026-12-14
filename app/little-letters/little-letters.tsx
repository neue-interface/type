"use client";

import { useEffect, useRef, useState } from "react";
import DemoHeader from "../demo-header";

type Point = { x: number; y: number; oldX: number; oldY: number };
type Grip = { index: number; x: number; y: number };

const sample = [
  "A line begins with a single thought. It moves across the page, looking for a place to rest, then turns and finds another way forward.",
  "Each word follows the one before it. Together they become a thread, folding over itself, filling the space with the shape of a story.",
  "There is no fixed path to follow. The letters gather and drift, making room for what comes next, until the whole page holds the traces of their journey.",
  "Read it closely or step back and see the pattern. The same words can be a sentence, a line, or a drawing, depending on where you choose to look.",
].join(" ");

function characterSpacing(width: number, height: number) {
  return Math.max(11, Math.min(width, height) / 43, Math.sqrt(width * height / 3200));
}

// Distances are in character advances, so the same thread works on small screens.
function createThread(width: number, height: number) {
  const points: Point[] = [];
  const add = (x: number, y: number) => points.push({ x, y, oldX: x, oldY: y });
  const middle = height / 2;
  const capacity = Math.floor(width * height * 0.46);
  const stride = Math.ceil(width / 2) + 3;
  const heads = new Int32Array(stride * (Math.ceil(height / 2) + 3));
  const next = new Int32Array(capacity);
  let free = false;

  // Give the first few letters room to curl, then open up the whole stage.
  function leftEdge() {
    return Math.max(0.8, width - 5 - Math.max(0, points.length - 5) * 0.38);
  }

  function constrain(a: Point, b: Point, length: number, stiffness: number) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const distance = Math.sqrt(dx * dx + dy * dy) || 0.001;
    const correction = 0.5 * stiffness * (1 - length / distance);
    a.x += dx * correction;
    a.y += dy * correction;
    b.x -= dx * correction;
    b.y -= dy * correction;
  }

  function push() {
    if (!points.length) free = false;
    if (free) {
      // Keep typing from the relocated end instead of stretching back to the inlet.
      const end = points[points.length - 1];
      const prev = points[points.length - 2];
      const angle = prev ? Math.atan2(end.y - prev.y, end.x - prev.x) : 0;
      add(end.x + Math.cos(angle), end.y + Math.sin(angle));
      return;
    }
    // Move the straight run one character to the left until it meets a fold.
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      if (p.x < leftEdge() + 0.6 || (i > 0 && p.x - points[i - 1].x < 0.75) || Math.abs(p.y - middle) > 2) break;
      p.x--;
      p.oldX--;
    }
    add(width - 1, middle + 0.12 * Math.sin(points.length * 0.45));
    if (points.length >= 4 && points.length <= 8) points[0].y -= 0.35;
  }

  function step(grip: Grip | null = null) {
    const last = points.length - 1;
    if (grip) free = true;
    const left = free ? 0.8 : leftEdge();
    for (const p of points) {
      const vx = (p.x - p.oldX) * 0.86;
      const vy = (p.y - p.oldY) * 0.86;
      p.oldX = p.x;
      p.oldY = p.y;
      p.x += vx;
      p.y += vy;
    }
    for (let pass = 0; pass < 10; pass++) {
      // Keep non-neighbouring runs apart using a local grid search.
      heads.fill(-1);
      for (let i = 0; i <= last; i++) {
        const p = points[i];
        p.x = Math.max(left, Math.min(width - 0.8, p.x));
        p.y = Math.max(0.8, Math.min(height - 0.8, p.y));
        const cell = (1 + Math.floor(p.y / 2)) * stride + 1 + Math.floor(p.x / 2);
        for (let row = cell - stride; row <= cell + stride; row += stride) {
          for (let k = row - 1; k <= row + 1; k++) {
            for (let j = heads[k]; j >= 0; j = next[j]) {
              if (i - j < 3) continue;
              const q = points[j];
              if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 1.65 ** 2) {
                constrain(p, q, 1.65, 0.8);
              }
            }
          }
        }
        next[i] = heads[cell];
        heads[cell] = i;
      }
      if (!free) {
        points[last].x = width - 1;
        points[last].y = middle;
      }
      for (let i = last; i > 0; i--) {
        if (i > 1) constrain(points[i], points[i - 2], 2, 0.42);
        constrain(points[i], points[i - 1], 1, 1);
      }
      if (grip) {
        const held = points[grip.index];
        held.oldX = held.x = grip.x;
        held.oldY = held.y = grip.y;
      }
    }
  }
  return { points, push, step, capacity };
}

export default function TypeThread() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const chars = useRef<string[]>([]);
  const wake = useRef<() => void>(() => {});
  const playing = useRef(false);
  const restart = useRef(false);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const family = getComputedStyle(el).fontFamily;
    let frame = 0;
    let events: AbortController | undefined;
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame);
      events?.abort();
      events = new AbortController();
      const { signal } = events;
      const { width, height } = entry.contentRect;
      if (width < 60 || height < 60) return;
      const ratio = window.devicePixelRatio || 1;
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      const space = characterSpacing(width, height);
      const { points, push, step, capacity } = createThread(width / space, height / space);
      let grip: (Grip & { pointer: number; dx: number; dy: number }) | null = null;
      el.style.cursor = "text";
      function nearest(event: PointerEvent) {
        let best = -1;
        let distance = event.pointerType === "touch" ? 26 : 15;
        points.forEach((p, i) => {
          const d = Math.hypot(event.offsetX - p.x * space, event.offsetY - p.y * space);
          if (d < distance) { distance = d; best = i; }
        });
        return best;
      }
      el.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || grip) return;
        const index = nearest(event);
        if (index < 0) {
          input.current?.focus({ preventScroll: true });
          return;
        }
        event.preventDefault();
        el.setPointerCapture(event.pointerId);
        const { x, y } = points[index];
        grip = { index, pointer: event.pointerId, x, y, dx: x - event.offsetX / space, dy: y - event.offsetY / space };
        el.style.cursor = "grabbing";
        wake.current();
      }, { signal });
      el.addEventListener("pointermove", (event) => {
        if (!grip) {
          el.style.cursor = nearest(event) >= 0 ? "grab" : "text";
          return;
        }
        if (event.pointerId !== grip.pointer) return;
        grip.x = Math.max(0.8, Math.min(width / space - 0.8, event.offsetX / space + grip.dx));
        grip.y = Math.max(0.8, Math.min(height / space - 0.8, event.offsetY / space + grip.dy));
        wake.current();
      }, { signal });
      function release(event: PointerEvent) {
        if (grip?.pointer !== event.pointerId) return;
        grip = null;
        if (el) el.style.cursor = "grab";
        wake.current();
      }
      el.addEventListener("lostpointercapture", release, { signal });
      let settle = 0;
      ctx.font = `400 ${space * 1.05}px ${family}`;
      ctx.fillStyle = "#f5f5f5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      function draw() {
        if (!ctx) return;
        if (restart.current) {
          points.length = 0;
          restart.current = false;
        }
        const sequence = chars.current;
        const length = Math.min(sequence.length, capacity);
        const offset = sequence.length - length;
        if (points.length > length) points.length = length;
        if (grip && !points[grip.index]) {
          el?.releasePointerCapture(grip.pointer);
          grip = null;
          if (el) el.style.cursor = "text";
        }
        // Pace pasted text across frames, never feeding beyond the actual input.
        const batch = playing.current ? 2 : 5;
        for (let n = 0; n < batch && points.length < length; n++) {
          push();
          step(grip);
          settle = 12;
        }
        if (points.length >= length) playing.current = false;
        if (length) step(grip);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);
        if (!length) ctx.fillRect(width - space, (height - space) / 2, 1, space);
        for (let i = 0; i < points.length; i++) {
          const p = points[i], a = points[i - 1] ?? p, b = points[i + 1] ?? p;
          const angle = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.save();
          ctx.translate(p.x * space, p.y * space);
          ctx.rotate(angle);
          ctx.fillText(sequence[offset + i], 0, 0);
          ctx.restore();
        }
        if (length && --settle > 0) frame = requestAnimationFrame(draw);
      }
      wake.current = () => {
        cancelAnimationFrame(frame);
        settle = 12;
        frame = requestAnimationFrame(draw);
      };
      wake.current();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      events?.abort();
      cancelAnimationFrame(frame);
    };
  }, []);

  function update(value: string) {
    playing.current = false;
    chars.current = Array.from(value);
    wake.current();
    setText(value);
  }

  function play() {
    const { width = 0, height = 0 } = canvas.current?.getBoundingClientRect() ?? {};
    const space = characterSpacing(width, height);
    const capacity = Math.max(1, Math.floor((width / space) * (height / space) * 0.46));
    const passage = `${sample} `.repeat(Math.ceil(capacity / (sample.length + 1)));
    const example = Array.from(passage).slice(0, capacity).join("");
    restart.current = true;
    playing.current = true;
    chars.current = Array.from(example);
    setText(example);
    wake.current();
  }

  return (
    <>
      <DemoHeader onPlay={play} onClear={() => { update(""); input.current?.focus(); }} />
      <div className="thread-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <input
          ref={input}
          className="little-input"
          aria-label="Type a sentence"
          value={text}
          onClick={(event) => event.currentTarget.setSelectionRange(text.length, text.length)}
          onChange={(event) => update(event.target.value)}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </div>
    </>
  );
}
