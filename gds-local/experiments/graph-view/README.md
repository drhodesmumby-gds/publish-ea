---
title: Interactive graph view
status: parked
started: 2026-04-14
updated: 2026-07-06
summary: A Vis.js network of LGAM and LGA functions.
open: index.html
listed: true
contents: [page, Vis.js, lgam-data JSON]
---
# Interactive graph view

## What it is

An interactive graph of the LGAM and the Local Government Association (LGA) functions, rendered as a Vis.js network with the site's GOV.UK styling. It was previously published at the site root as `gds-local-alt.html`.

## What it was exploring

Whether the model reads better as a navigable graph of nodes and relationships than as the layered page on the home page.

## What it found

The graph shows relationships well but becomes dense at scale (229 nodes and 414 edges), and is harder to use than the layered view for most readers.

## How to open or run it

Open `index.html` in this folder. The graph data is inlined in the page (originally from `resources/lgam-data-lgaFunctions.json`), so it is not fetched at runtime and is not kept in sync with the JSON.

## Dependencies

- Vis.js Network, loaded from unpkg.
- Tailwind CSS, loaded from its CDN.
- `css/application.css` for the GOV.UK styling.
- `resources/lgam-data*.json` is the origin of the inlined data and stays in `resources/`.

## Why it is parked

The layered home page replaced it as the main view. It is kept as a reference for graph-based approaches, and its live URL changed from `gds-local-alt.html` to `experiments/graph-view/` with no redirect.
