---
title: ELK layout research
status: active
started: 2026-10-22
updated: 2026-10-22
summary: Lay out the development management model with the ELK engine, directly and via Mermaid.
open: index.html
listed: true
contents: [recursive layout page, two-phase page, pinned data]
---
# ELK layout research

## What it is

Two prototype pages that test the Eclipse Layout Kernel (ELK) as the layout engine for the Development Management model:

- [`index.html`](index.html) lays out the nested containers with `elkjs` directly, using a recursive compound graph.
- [`two-phase-elk-preview.html`](two-phase-elk-preview.html) runs a two-phase pipeline (lock the container grid, then route cross-tier edges) through Mermaid's ELK renderer, with a panel of ELK option controls and presets.

## What it was exploring

Whether ELK can produce a balanced, landscape layout for containers with three sub-bands each, and which layered options (wrapping, partitioning, merged edges, crossing minimisation) give the best result.

## What it found

ELK places the containers and sub-bands well, and the option controls make the trade-offs easy to see. Edge routing across containers and labels for the perimeter actors still need work. With the pinned data the data model also contains an edge with no endpoints, which shows as `undefined -> undefined` in the generated Mermaid source and as stray overlapping labels at the top left of the recursive page.

## How to open or run it

Open either page from a web server (for example `python3 -m http.server` from the repository root, then browse to `/gds-local/experiments/elk-layout/`). Both render a diagram with no console errors.

## Dependencies and pinned files

- `dm-data-2026-10-22.js`, the version of `js/diagrams/dm-data.js` at commit `caa62c6` (22 Oct 2026). The pages were written against it, and the current `dm-data.js` has since changed schema, which broke them.
- elkjs 0.9.3, panzoom 9.4.3, and Mermaid 12, loaded from CDNs. `two-phase-elk-preview.html` also uses `../../css/application.css`.

## Why it is active

The layout question is not settled. The pages were last changed on 22 October 2026 (the started and updated dates are estimates, not recorded when the work was done) and are kept as a working basis for further layout research.
