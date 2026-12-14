"use client";

import Link from "next/link";
import { useRef, useState } from "react";

const demos = [
  { href: "/text-flow", title: "Text flow", description: "Text that makes room for objects." },
  { href: "/type-field", title: "Type field", description: "Letterforms shaped by proximity." },
  { href: "/expanding-language", title: "Expanding language", description: "A document with layers to discover." },
  { href: "/little-letters", title: "Type thread", description: "A sentence that winds through space." },
];

export default function DemoList() {
  const list = useRef<HTMLDivElement>(null);
  const [highlight, setHighlight] = useState({ top: 0, height: 0, visible: false, animate: false });

  function activate(element: HTMLElement) {
    const parent = list.current;
    if (!parent) return;
    setHighlight((current) => ({
      top: element.offsetTop,
      height: element.offsetHeight,
      visible: true,
      animate: current.visible,
    }));
  }

  return (
    <section className="demo-list" aria-labelledby="demos-heading">
      <h1 id="demos-heading">Experiments in typography, interaction, and the space between.</h1>
      <div
        className="demo-rows"
        ref={list}
        onPointerLeave={() => setHighlight((current) => ({ ...current, visible: false }))}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHighlight((current) => ({ ...current, visible: false }));
          }
        }}
      >
        <span
          className="demo-highlight"
          aria-hidden="true"
          data-moving={highlight.animate}
          style={{ transform: `translateY(${highlight.top}px)`, height: highlight.height, opacity: highlight.visible ? 1 : 0 }}
        />
        {demos.map((demo) => (
          <Link
            key={demo.href}
            href={demo.href}
            className="demo-row"
            onPointerEnter={(event) => activate(event.currentTarget)}
            onFocus={(event) => activate(event.currentTarget)}
          >
            <span>{demo.title}</span>
            <span className="demo-description">{demo.description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
