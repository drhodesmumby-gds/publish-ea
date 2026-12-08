---
title: Hand-coded SVG architecture renderer
status: active
started: 2026-10-22
updated: 2026-12-03
summary: Draw the development management model as a three-tier pipeline in native SVG.
open: index.html
listed: false
contents: [page, renderer, pinned data]
---
# Hand-coded SVG architecture renderer

## What it is

A prototype page that draws the Development Management model with a hand-written SVG renderer (`architecture-renderer.js`) instead of Mermaid or Graphviz. Containers are placed in a three-column macro pipeline (Intake, Processing, Outcomes), with domain capabilities, process steps, and reusable capabilities in fixed tiers inside each container.

## What it was exploring

Whether controlling the geometry directly gives cleaner, more predictable diagrams than an automatic layout engine.

## What it found

The container and tier layout is clear and the edges route with clean vertical and horizontal connectors. The renderer has no layout for the perimeter containers ("Ingress and Reference" and "Egress") that the data model gained in October, so those draw badly at the top left and the console logs 48 SVG attribute errors (`x`/`y` of `NaN` or `undefined`). The main diagram otherwise renders. These errors were present with the pinned data and with the later 23 and 28 October versions, and have not been fixed because that means changing the renderer's logic.

## How to open or run it

Open `index.html` in this folder from a web server (for example `python3 -m http.server` from the repository root, then browse to `/gds-local/experiments/architecture-renderer/`). It is unlisted, so it does not appear in the committed preview directory, but it is reachable by URL.

## Dependencies and pinned files

- `dm-data-2026-10-22.js` and `diagram-renderer-2026-10-22.js`, the versions of `js/diagrams/dm-data.js` and `js/diagram-renderer.js` at commit `caa62c6` (22 Oct 2026). The pinned `dm-data-2026-10-22.js` is identical to `js/diagrams/dm-data-baseline.js` apart from the global variable name; the copy here is kept in case the baseline is removed.
- `architecture-renderer.js` (moved from `js/`).
- `../../css/application.css` and panzoom 9.4.3 from a CDN.

## Why it is active

It is the current direction for rendering the model, and the renderer was last worked on in early December 2026. It is unlisted because it is not yet a finished piece of work to show.
