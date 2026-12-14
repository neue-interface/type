"use client";

import DemoHeader from "../demo-header";

import { useCallback, useEffect, useRef, useState } from "react";

type Shape = { id: number; x: number; y: number; w: number; h: number; kind: "rectangle" | "circle"; image?: string };
type Point = { x: number; y: number };
type Gesture = { mode: "draw" | "move" | "resize"; start: Point; original: Shape };

const initialShapes: Shape[] = [
  { id: 1, x: 18, y: 15, w: 17, h: 29, kind: "rectangle" },
  { id: 2, x: 64, y: 48, w: 15, h: 25, kind: "rectangle" },
];

const passage = `A page is a place where things meet. Words find their way across its surface, gathering into lines, lines into paragraphs, paragraphs into something like a thought. For a moment, everything seems to have a place.\nBut a page need not be still. Put an object in the path of a sentence and the words must find another way around. They bend and gather, making space for something that was not there before. The interruption becomes part of the story.\nWe are used to thinking of empty space as an absence. Yet space has a shape of its own. It can open a passage, create a pause, or give a thought room to breathe. What is left unsaid can be as deliberate as what is printed.\nLook closely and the relationship begins to change. The object is no longer simply resting on top of the page; it is in conversation with everything around it. Each small movement rearranges the whole.\nThis is an invitation to pay attention to that conversation. Draw a shape, move it somewhere unexpected, make it larger or smaller. Notice how the words adapt, how a familiar rhythm becomes something new.\nThere is no right composition here, no final arrangement to arrive at. There is only the pleasure of finding out what happens next. A page is a place where things meet, and every meeting leaves a trace.`;
const paragraphs = passage.split("\n").map((p) => p.split(" "));
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const COLUMN_GAP = 32;
const COLUMN_MIN_WIDTH = 300;
const SNAP_THRESHOLD_PX = 10;

function getColumnCount(width: number) {
  return Math.max(1, Math.floor((width + COLUMN_GAP) / (COLUMN_MIN_WIDTH + COLUMN_GAP)));
}

function getColumnEdgesPx(width: number) {
  if (width <= 0) return [];
  const columns = getColumnCount(width);
  const colWidth = (width - COLUMN_GAP * (columns - 1)) / columns;
  const edges: number[] = [];
  for (let col = 0; col < columns; col++) {
    const left = col * (colWidth + COLUMN_GAP);
    edges.push(left, left + colWidth);
  }
  return edges;
}

function nearestColumnEdge(valuePct: number, widthPx: number): number | null {
  if (widthPx <= 0) return null;
  const thresholdPct = SNAP_THRESHOLD_PX / widthPx * 100;
  let best: number | null = null;
  let bestDistance = Infinity;
  for (const edgePx of getColumnEdgesPx(widthPx)) {
    const edgePct = edgePx / widthPx * 100;
    const distance = Math.abs(valuePct - edgePct);
    if (distance <= thresholdPct && distance < bestDistance) {
      best = edgePct;
      bestDistance = distance;
    }
  }
  return best;
}

export default function FlowCanvas() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const nextId = useRef(3);
  const [shapes, setShapes] = useState<Shape[]>(initialShapes);
  const [selected, setSelected] = useState<number | null>(null);
  const [squareSnap, setSquareSnap] = useState<number | null>(null);
  const [guides, setGuides] = useState<number[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.key !== "Backspace" ||
        selected === null ||
        (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))
      ) return;
      event.preventDefault();
      setShapes((all) => all.filter((shape) => shape.id !== selected));
      setSelected(null);
      setSquareSnap(null);
      setGuides([]);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !size.width || !size.height) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const ratio = window.devicePixelRatio || 1;
    el.width = size.width * ratio;
    el.height = size.height * ratio;
    ctx.scale(ratio, ratio);
    ctx.fillStyle = "#404040";
    ctx.font = "15px Georgia, 'Times New Roman', serif";
    ctx.textBaseline = "top";
    const gap = COLUMN_GAP;
    const columns = getColumnCount(size.width);
    const colWidth = (size.width - gap * (columns - 1)) / columns;
    const lineHeight = 26;
    let paragraph = 0;
    let word = 0;
    for (let col = 0; col < columns; col++) {
      const left = col * (colWidth + gap);
      for (let y = 0; y + lineHeight <= size.height; y += lineHeight) {
        let segments: [number, number][] = [[left, left + colWidth]];
        for (const shape of shapes) {
          const sx = shape.x / 100 * size.width;
          const sy = shape.y / 100 * size.height;
          const sw = shape.w / 100 * size.width;
          const sh = shape.h / 100 * size.height;
          const mid = y + lineHeight / 2;
          if (mid < sy - 9 || mid > sy + sh + 9) continue;
          let start = sx - 10, end = sx + sw + 10;
          if (shape.kind === "circle") {
            const relativeY = clamp((mid - (sy + sh / 2)) / (sh / 2 + 9), -1, 1);
            const half = (sw / 2 + 10) * Math.sqrt(1 - relativeY * relativeY);
            start = sx + sw / 2 - half;
            end = sx + sw / 2 + half;
          }
          segments = segments.flatMap(([a, b]) => end <= a || start >= b ? [[a, b] as [number, number]] : [[a, Math.max(a, start)] as [number, number], [Math.min(b, end), b] as [number, number]]);
        }
        for (const [a, b] of segments) {
          if (b - a < 30) continue;
          let line = "";
          const words = paragraphs[paragraph];
          while (word < words.length) {
            const candidate = line ? `${line} ${words[word]}` : words[word];
            if (ctx.measureText(candidate).width > b - a) break;
            line = candidate;
            word++;
          }
          if (line) ctx.fillText(line, a, y);
          if (word === words.length) { paragraph = (paragraph + 1) % paragraphs.length; word = 0; break; }
        }
      }
    }
  }, [shapes, size]);

  const point = useCallback((event: React.PointerEvent): Point => {
    const rect = stage.current!.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) / rect.width * 100, 0, 100), y: clamp((event.clientY - rect.top) / rect.height * 100, 0, 100) };
  }, []);

  function begin(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const id = Number(target.closest<HTMLElement>("[data-shape]")?.dataset.shape);
    const found = shapes.find((shape) => shape.id === id);
    let start = point(event);
    if (!found && stage.current) {
      const snapped = nearestColumnEdge(start.x, stage.current.getBoundingClientRect().width);
      if (snapped !== null) start = { ...start, x: snapped };
    }
    if (found) {
      setSelected(found.id);
      gesture.current = { mode: target.dataset.resize ? "resize" : "move", start, original: found };
    } else {
      const shape: Shape = { id: nextId.current++, x: start.x, y: start.y, w: 0, h: 0, kind: "rectangle" };
      setShapes((all) => [...all, shape]);
      setSelected(shape.id);
      gesture.current = { mode: "draw", start, original: shape };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || !stage.current) return;
    const p = point(event), dx = p.x - active.start.x, dy = p.y - active.start.y;
    const o = active.original;
    const bounds = stage.current.getBoundingClientRect();
    const guidesFound: number[] = [];
    let x = o.x;
    let w = o.w;

    if (active.mode === "move") {
      let newX = clamp(o.x + dx, 0, 100 - o.w);
      const leftEdge = nearestColumnEdge(newX, bounds.width);
      const rightEdge = nearestColumnEdge(newX + o.w, bounds.width);
      // Snap using whichever edge is closer to a column edge.
      const leftDist = leftEdge === null ? Infinity : Math.abs(newX - leftEdge);
      const rightDist = rightEdge === null ? Infinity : Math.abs(newX + o.w - rightEdge);
      if (leftEdge !== null && leftDist <= rightDist) {
        newX = clamp(leftEdge, 0, 100 - o.w);
        guidesFound.push(leftEdge);
      } else if (rightEdge !== null) {
        newX = clamp(rightEdge - o.w, 0, 100 - o.w);
        guidesFound.push(rightEdge);
      }
      x = newX;
    } else if (active.mode === "resize") {
      // Left edge stays put; snap the moving right edge to a column edge.
      let newW = clamp(o.w + dx, 3, 100 - o.x);
      const rightEdge = nearestColumnEdge(o.x + newW, bounds.width);
      if (rightEdge !== null && rightEdge - o.x >= 3) {
        newW = rightEdge - o.x;
        guidesFound.push(rightEdge);
      }
      w = newW;
    } else {
      // Draw: snap the moving edge first, then the anchor edge if it is also near a column.
      const movingRight = p.x >= active.start.x;
      if (movingRight) {
        x = active.start.x;
        w = clamp(p.x - x, 0, 100 - x);
        const rightEdge = nearestColumnEdge(x + w, bounds.width);
        if (rightEdge !== null && rightEdge > x) {
          w = rightEdge - x;
          guidesFound.push(rightEdge);
        }
        const leftEdge = nearestColumnEdge(x, bounds.width);
        if (leftEdge !== null && leftEdge < x + w) {
          w = x + w - leftEdge;
          x = leftEdge;
          if (!guidesFound.includes(leftEdge)) guidesFound.push(leftEdge);
        }
      } else {
        const anchorRight = active.start.x;
        x = clamp(p.x, 0, anchorRight);
        w = anchorRight - x;
        const leftEdge = nearestColumnEdge(x, bounds.width);
        if (leftEdge !== null && leftEdge < anchorRight) {
          w = anchorRight - leftEdge;
          x = leftEdge;
          guidesFound.push(leftEdge);
        }
        const rightEdge = nearestColumnEdge(anchorRight, bounds.width);
        if (rightEdge !== null && rightEdge > x) {
          w = rightEdge - x;
          if (!guidesFound.includes(rightEdge)) guidesFound.push(rightEdge);
        }
      }
    }

    const y = active.mode === "draw" ? Math.min(active.start.y, p.y) : o.y;
    let h = active.mode === "draw" ? Math.abs(dy) : clamp(o.h + dy, 3, 100 - o.y);
    const widthPx = w * bounds.width / 100;
    const heightPx = h * bounds.height / 100;
    const square = active.mode !== "move" && widthPx > 10 && heightPx > 10 &&
      Math.abs(widthPx - heightPx) <= 10 &&
      widthPx <= (100 - y) * bounds.height / 100;
    if (square) h = widthPx / bounds.height * 100;
    setSquareSnap(square ? o.id : null);
    setGuides(guidesFound);
    setShapes((all) => all.map((shape) => {
      if (shape.id !== o.id) return shape;
      if (active.mode === "move") return { ...o, x, y: clamp(o.y + dy, 0, 100 - o.h) };
      return { ...o, x, y, w, h };
    }));
  }

  function end() {
    const active = gesture.current;
    if (active?.mode === "draw") setShapes((all) => all.filter((shape) => shape.id !== active.original.id || (shape.w > 1 && shape.h > 1)));
    gesture.current = null;
    setSquareSnap(null);
    setGuides([]);
  }

  function dropImage(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = Array.from(event.dataTransfer.files).find((item) => item.type.startsWith("image/"));
    const target = event.target as HTMLElement;
    const id = Number(target.closest<HTMLElement>("[data-shape]")?.dataset.shape);
    if (!file || !id) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const image = reader.result;
      setShapes((all) => all.map((shape) => shape.id === id ? { ...shape, image } : shape));
    };
    reader.readAsDataURL(file);
    setSelected(id);
  }

  return (
    <section className="workspace" aria-label="Interactive text flow experiment">
      <DemoHeader onClear={() => { setShapes([]); setSelected(null); setGuides([]); }} />
      <div className="flow-stage" ref={stage} aria-label="Draw rectangles to reflow the text. Move or resize a rectangle, drop an image onto it, or select it and press Backspace to delete it." onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onDragOver={(event) => event.preventDefault()} onDrop={dropImage}>
        <canvas ref={canvas} aria-hidden="true" />
        <span className="sr-only">{passage}</span>
        {shapes.map((shape) => <div key={shape.id} data-shape={shape.id} className={`shape ${selected === shape.id ? "selected" : ""}`} style={{ left: `${shape.x}%`, top: `${shape.y}%`, width: `${shape.w}%`, height: `${shape.h}%`, backgroundImage: shape.image ? `url("${shape.image}")` : undefined }} aria-label="Rectangle object">{squareSnap === shape.id && <span className="snap-label">Square</span>}{selected === shape.id && <span className="resize-handle" data-resize="true" />}</div>)}
        {guides.map((guide, index) => <span key={index} className="column-guide" style={{ left: `${guide}%` }} />)}
      </div>
    </section>
  );
}
