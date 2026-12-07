---
title: Architecture alignment demo
status: active
started: 2026-05-22
updated: 2026-12-03
summary: Map a council's systems onto the LGAM layers.
open: index.html
listed: true
contents: [page, system register]
---
# Architecture alignment demo

## What it is

A single-page demonstration of how a council's own systems could be registered and aligned against the LGAM layers, showing domain dependencies as a network.

## What it was exploring

Whether a council could use the LGAM as a frame for describing its existing technology estate, and what that alignment looks like when it is visualised.

## What it found

Aligning a system register to the layers is quick to demonstrate and gives a useful overview. The dependency data between domains still needs a canonical source.

## How to open or run it

Open `index.html` in this folder. It is a standalone hand-authored page, served as it is (it is not built by `build.py`). It uses the site's local `../../css/application.css` for styling, and loads GOV.UK Frontend 5.13 JavaScript (and its assets), Tailwind CSS and Vis.js from CDNs.

## Dependencies

- `lgam_graph.json`, kept in this folder. It is a layered positional graph (layers and nodes, no edges), created in May 2026 by Phil Rumens for an external experiment. It holds all nine LGAM layers (l0 to l8, with Foundational Technology split into l5a to l5e) and individual technology items as nodes with layer assignments. The schema is minimal: id, label, and layerId only. The page does not fetch it at runtime; a comment in `index.html` cites it as the provenance of the domain dependency data. Do not archive it without checking with Phil.
- `css/application.css` (local), plus Vis.js Network, Tailwind CSS, and GOV.UK Frontend 5.13 JavaScript, loaded from CDNs.

## Why it is active

It is the current demonstration of the alignment idea and was last changed in December 2026.
