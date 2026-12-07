---
title: Graphviz diagram renderer
status: parked
started: 2026-10-22
updated: 2026-10-22
summary: Render the development management model with Graphviz rather than Mermaid.
open: index.html
listed: true
contents: [page, renderer, DOT generator, data transform]
---
# Graphviz diagram renderer

## What it is

A prototype page that draws the Development Management architecture model as a Graphviz diagram, with container and process view modes, spline and spacing controls, and a detail panel for the selected component.

## What it was exploring

Whether Graphviz (compiled to WebAssembly, or viz.js) could lay out the nested containers, process steps, and "uses" edges more cleanly than the Mermaid-based diagram renderer, by treating "uses" edges as `constraint=false`.

## What it found

Graphviz handles compound clusters and orthogonal-looking edges well, but gives little control over the fixed three-band layout inside each container, and the DOT output needed a lot of tuning. The work was parked in favour of the hand-coded SVG renderer (`architecture-renderer`) and the ELK research (`elk-layout`).

## How to open or run it

Open `index.html` in this folder from a web server (for example `python3 -m http.server` from the repository root, then browse to `/gds-local/experiments/graphviz-renderer/`).

The helper scripts use `dm-data.json` beside them and can be run from any directory:

- `python3 generate_dot.py [path-to-dm-data.json]` prints the DOT source. The committed `dm-data.json` is an early snapshot and `generate_dot.py` currently fails on it with `KeyError: 'from'`; it did so before the move too.
- `transform_dm_data.py` rewrites `dm-data.json` in place. Do not run it again without a backup.

## Dependencies and pinned files

- `dm-data-2026-10-13.js` and `diagram-renderer-2026-10-13.js` are the versions of `js/diagrams/dm-data.js` and `js/diagram-renderer.js` at commit `0f72054` (13 Oct 2026). They are the last versions of the data that this page renders with: from commit `3fd928a` onwards the model contains perimeter containers and an edge with no endpoints, which makes viz.js fail with "undefined 4". Later versions of both files have since moved on, so they are pinned here.
- `graphviz-renderer.js` (moved from `js/`), `generate_dot.py` and `transform_dm_data.py` (moved from `_build/`), and `dm-data.json` (moved from `js/diagrams/`).
- `../../css/application.css`, panzoom 9.4.3 and viz.js 2.1.2, loaded from CDNs.
- The page originally also loaded `@hpcc-js/wasm-graphviz@1.8.2`. That version does not exist (404) and the package is ESM-only, so the page always fell back to viz.js; the script tag has been removed.

## Why it is parked

The approach was explored on 22 October 2026 and not taken further. It is kept as a reference for Graphviz-based layout.
