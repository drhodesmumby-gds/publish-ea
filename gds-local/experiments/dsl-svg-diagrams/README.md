---
title: DSL to SVG model-driven diagrams
status: parked
started: 2026-05-24
updated: 2026-06-12
summary: Generate architecture diagrams as SVG from a text description of the model, on a separate branch.
open: README.md
listed: true
contents: [README, branch]
---
# DSL to SVG model-driven diagrams

## What it is

An exploration of drawing LGAM architecture diagrams from a small domain-specific language (DSL) that describes the model, and turning that description into SVG, rather than hand-drawing each diagram or writing Mermaid by hand.

## What it was exploring

Whether a single, model-driven description could generate consistent diagrams for every domain, so that changing the model changes the diagram.

## Where the work lives

The work is on the branch `feat/model-driven-diagrams`, which has 31 commits that are not on `main`. It has not been merged. Nothing from it is in this folder: this README is the only file here.

To look at it, from the repository root:

```bash
git switch feat/model-driven-diagrams
```

Commit any local changes first, then switch back with `git switch feature/standard-profile-prototypes` (or the branch you came from).

## Follow-on

A runnable snapshot of the branch, copied into this folder so it can be opened without switching branches, is a follow-on and has not been done.

## Why it is parked

The last commit on the branch is from 12 June 2026. The later diagram work (the hand-coded SVG renderer in `architecture-renderer`, and the Graphviz and ELK experiments) took a different route, and this branch was left as it was.
