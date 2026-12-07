---
title: Taxonomy mapping workbench
status: active
started: 2026-08-20
updated: 2026-08-20
summary: Curate ESD functions and services against LGAM domains.
open: index.html
listed: true
contents: [page, generator, taxonomy JSON]
---
# Taxonomy mapping workbench

## What it is

An interactive, three-pane workbench for mapping the official Electronic Service Delivery (ESD) functions and services onto LGAM domains. Curators can assign or unmap functions, add rationale notes, inspect statutory powers and duties, and export the result.

## What it was exploring

Whether the ESD taxonomy can be aligned with the LGAM domains in a way that people can curate and review, rather than editing JSON by hand.

## What it found

The mapping is workable as a curated, exportable data set: 22 LGAM domains mapped to 176 ESD functions and their child services. The workbench makes gaps and ambiguous assignments easy to see.

## How to open or run it

Open `index.html` in this folder. The page is a built page: its source is `_build/_pages/experiments/taxonomy-workbench/index.html`, and `python3 _build/build.py` assembles it into this folder. `generate_taxonomy_workbench.py` generates that source from the taxonomy data; run it from `gds-local/` with `python3 experiments/taxonomy-workbench/generate_taxonomy_workbench.py`. The committed page source has hand edits made after the last generator run, so the generator refuses to run (exits non-zero, writes nothing) while that file exists. Running it with `--force` overwrites the hand edits.

## Dependencies

- `resources/taxonomy/` (the LGAM mapping, ESD function hierarchy, and ESD powers and duties JSON), read by the generator at build time and embedded in the page.
- `src/scss/components/_taxonomy-workbench.scss`, which stays where it is.

## Why it is active

It is the working tool for the ESD to LGAM mapping and is still being used to curate the taxonomy.
