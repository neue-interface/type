# Neue Interface — Type

![Type — Neue Interface](app/opengraph-image.png)

A collection of interactive experiments in typography, interaction, and space.

## Getting started

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to explore the demos.

Set `NEXT_PUBLIC_SITE_URL` to the public site URL when building for production so social previews use the correct image URL. On Vercel, Next.js can also infer the deployment URL.

## Experiments

- **Text flow** — Draw rectangles to see text recompose around them. Drag an image onto a rectangle, resize it, or select it and press Backspace to delete it.
- **Type field** — Move the pointer over the text to change nearby letterforms. Click to place a point, drag it to move it, and adjust its radius and intensity with the sliders.
- **Expanding language** — Select underlined words to reveal definitions and use the plus buttons to open supporting paragraphs in place.
- **Type thread** — Type to feed a thread of letters into the page, or use Play to see an example. Drag the thread to move it.

Each experiment has a Clear button to reset its interactive elements.

## Checks

```bash
npm run lint
npm run build
```

Built with Next.js, React, and variable fonts.
