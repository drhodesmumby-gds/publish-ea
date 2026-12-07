---
title: Development management data model proposal
status: archived
started: 2026-10-21
updated: 2026-10-21
summary: A proposed overlay on the 21 October development management model, since adopted into the live data.
open: README.md
listed: true
contents: [README, proposed overlay, pinned base]
---
# Development management data model proposal

## What it is

`dm-data-proposed.js` is a non-destructive overlay on the Development Management data model as it stood on 21 October 2026. It reads the base model, keeps its containers, components, and actors, and replaces its relationships with a proposed set. No page ever loaded it, so there is nothing to open: this README is the entry point.

## What it was exploring

- Grouping relationships by source, so that there are no flat `{ from, to }` edges.
- A complete 1 to 15 statutory workflow spine: intake progression, consultation symmetry, the reporting trigger, enforcement progression, and the data publication trigger.
- Strict decoupling of capabilities, so that process steps consume capabilities and data is reached only through the data layer.

## What it found

The ideas were adopted into `js/diagrams/dm-data.js` (version 3), so the proposal is superseded. Loading the overlay against today's model would replace the model's 36 relationship groups with the proposal's 22. Its relationships are identical to those in `experiments/graphviz-renderer/dm-data.json`.

## How to open or run it

There is no page. The overlay sets `DM_DATA_PROPOSED` in a browser, and exports it under Node:

```bash
cd gds-local/experiments/dm-data-proposal
node -e "console.log(require('./dm-data-proposed.js').relationships.length)"
```

This prints `22`.

## Dependencies and pinned files

- `dm-data-2026-10-21.js` is `js/diagrams/dm-data.js` at commit `0049387` (21 Oct 2026), the base the proposal was written against. It is pinned here because the live file has moved on. Under Node, `dm-data-proposed.js` reads it from beside itself; in a browser it uses `window.DM_DATA` if one is loaded.
- `js/diagrams/matrix-layout.js` has a harmless fallback read of the `DM_DATA_PROPOSED` global, which is left in place.

## Why it is archived

The proposal was adopted into the live model, so the overlay is kept only as a record.
