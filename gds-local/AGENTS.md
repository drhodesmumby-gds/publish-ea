# AGENTS.md

This file provides guidance to agents when working with code in this repository subtree.

## Scope

Work in this session is scoped to the `gds-local/` folder only. The parent `publish-ea` repository contains other architecture resources — ignore them unless explicitly asked.

## What This Is

GDS Local is the **Local Government Architecture Model (LGAM)** — a 9-layer reference architecture for UK local government digital services. It is part of the wider PublishEA enterprise architecture resource library.

The upstream repository is `https://github.com/gds-dtx/publish-ea`. Deployment is via **GitHub Pages** (auto-deploys on merge to main). Live at `architecture.cddo.cabinetoffice.gov.uk/gds-local/`.

## Development

This project uses the official `govuk-frontend` NPM package for styling and JavaScript, plus `@ministryofjustice/frontend` for the feedback modal dialog component.

**Prerequisites:**
- Node.js (for `npm` and `npx`)
- Python 3 (for the build script)
- Dart Sass (via `npx sass`, installed as a dependency of govuk-frontend)

**Workflow:**
1. Install dependencies: `npm install` (within `gds-local/`)
2. Edit custom styles in `src/scss/`
3. Edit page content in `_build/_pages/`, and the taxonomy (layers, sublayers and domains) in `resources/lgam-taxonomy.json`
4. Run the build script: `python3 _build/build.py`

**Commit workflow (stage, build, stage, commit).** The site is deployed straight from the branch with no CI, so `preview/directory.html` is built *before* the commit that contains it:
1. Stage the sources you changed (`git add <files>`, by name).
2. Run `python3 _build/build.py`.
3. Stage the generated output (live pages, `preview/`, `css/`).
4. Commit.

The directory's "Last modified" and "Created" columns come from git, and a staged file counts as committed (dated with the build date). That lets a build run before its own commit still show correct dates. `preview/directory.html` is deterministic: rebuilding with the same commits and the same staged set gives an identical file. Unstaged or uncommitted state goes only into the git-ignored local sidecar, `preview/directory-local.js`, which the directory loads from the local machine and which 404s harmlessly on the live site. `_build/check_artefacts.py` warns if the sidecar is ever force-added.

Unit tests for the build modules: `python3 -m unittest discover -s _build/tests -t _build`. Unit tests for the workbench model (JavaScript): `npm test`.

### Customisation Approach

To ensure updates to GOV.UK Frontend do not break LGAM customizations, we use an override-first approach:
- **Never modify `govuk-frontend` files directly.**
- GOV.UK Frontend is imported via `@use` with configuration in `src/scss/application.scss`:
  ```scss
  @use "node_modules/govuk-frontend/dist/govuk/index" as * with (
    $govuk-assets-path: "../assets/"
  );
  ```
- Component-specific overrides (like `_lgam-accordion.scss`, `_lgam-tags.scss`, `_taxonomy-workbench.scss`) are imported *after* the GOV.UK dependency using `@import`.
- Use `@extend` targeting vanilla classes (e.g. `@extend .govuk-tag`) or custom variables (`%lgam-tag-base`) whenever possible rather than duplicating CSS blocks.

### Build system for subpages

Subpages (everything except `index.html`) are **generated** by a Python build script from shared partials + per-page source files:

```bash
python3 _build/build.py
```

This script:
1. Compiles `src/scss/application.scss` to `css/application.css` using Dart Sass (via `npx sass`).
2. Copies the UMD JavaScript bundle (`all.bundle.js`) from `node_modules` to `js/govuk-frontend.min.js`.
3. Assembles the output HTML files from `_build/_partials/` (header, footer) and `_build/_pages/` (content).

**Do not edit generated HTML files directly** — edit the source in `_build/_pages/` instead, then re-run `build.py`. Generated files are committed to git for legacy GitHub Pages deploy-from-branch.

The build script also generates the preview directory at `preview/directory.html`, with two tabs: a Content tab (pages grouped by LGAM layer and domain, with status, dates and discrepancy tags) and an Experiments tab. Its modules are `_build/lgam_home.py` (parses the home page taxonomy), `git_info.py` (dates from git, staged counts as committed), `directory_model.py`, `discrepancies.py`, `experiments.py` (reads experiment READMEs), `directory_render.py` and `directory_assets/directory.js`; styles are in `src/scss/components/_directory.scss`.

Sources under `_build/_pages/experiments/` are built straight to `experiments/<name>/...` whatever their status (`is_experiment_source` in `build.py`). They are not built to `preview/` and do not appear in the Content tab.

### Taxonomy

`resources/lgam-taxonomy.json` is the canonical LGAM taxonomy: its layers, sublayers and domains, with their IDs, labels, definitions and colours. Array order is display order. The home page's taxonomy section, between `<!-- lgam-taxonomy:start -->` and `<!-- lgam-taxonomy:end -->` in `index.html`, is **generated** from it by `build.py`: edit the JSON, never that section. The rest of `index.html` is hand-authored. The preview directory's layer and domain definitions also come from the JSON.

- **IDs.** A layer's or sublayer's ID is its page anchor (`business-areas`, `devops`, `infra-hosting`). A new domain's ID is made by slugging its label once (lower case, apostrophes removed, `&` as `and`, other characters as `-`). **IDs are frozen**: renaming a domain changes its `label`, never its `id`.
- **References.** Other models refer to a domain as `"<layer-id>/<domain-id>"`, for example `"business-areas/democratic-services"`. Domain IDs are unique within a layer, not across layers ("Email" is in two). Sublayers group domains for display and are never part of a reference. Never copy a domain's label, layer or code into another model.
- **Versions.** `schema` (`lgam-taxonomy/0.1`) is the file's format. `version` (`MAJOR.MINOR.PATCH`) is the content. Every change bumps it and adds a `## <version> — <YYYY-MM-DD>` entry to `resources/lgam-taxonomy-CHANGELOG.md`:
  - **major** when a reference can break: an ID is removed or changed, or a domain, layer or sublayer is split or merged;
  - **minor** when something is added, or a domain moves to another sublayer;
  - **patch** for wording, colour or order: a label or definition is reworded, a typo is fixed, a colour changes, or items are reordered within the same parent.
- **Checks.** The build fails, naming the problem, if the JSON breaks the schema or the markers in `index.html` are missing or duplicated. It prints `[taxonomy]` warnings if the content changed but the version did not, if an ID was removed without a major bump, or if the version has no change log entry.
- `_build/seed_taxonomy.py` was a one-off that created 1.0.0 from the hand-authored home page. It is kept for the copy round-trip test (`_build/tests/test_seed_taxonomy.py`), which proves the generated section says exactly what the original did.

### Experiments

Experiments (prototypes, spikes, parked work) live in **one folder for their whole life**: `experiments/<name>/`. The folder never moves when its status changes. Each has a `README.md` with front matter:

```yaml
---
title: Taxonomy mapping workbench
status: active          # active | parked | archived
started: 2026-08-20
updated: 2026-08-20
summary: Curate ESD functions and services against LGAM domains.
open: index.html        # entry file, relative to the folder; default index.html
listed: true            # false = unlisted; default true
contents: [page, generator, taxonomy JSON]   # labels shown in the directory
---
```

The body covers what it is, what question it explored, what it found, how to open or run it, its dependencies, and why it has its current status. Parked and archived experiments keep pinned copies of data or scripts that have since changed elsewhere, and load third-party libraries from version-pinned CDN URLs.

`listed: false` means the experiment is absent from the committed directory and shown only locally, through the sidecar. It is still public by URL on GitHub Pages. The build prints `[directory]` warnings (it does not fail) for a folder without a README; a missing or unknown `status`; a missing `title` or `summary`; a missing or invalid `started` or `updated` date; and a `listed` value that is not `true` or `false` (treated as unlisted).

### Page source format

Each `_build/_pages/*.html` file has front matter and tagged content blocks:

```html
---
title: Page Title
caption: LGAM Capabilities
status: published
description: "Summary outlining the purpose and content design concept of the page"
layout: default
parent: "../index.html"
parent_title: "Parent Page"
redirect_from:
  - "old-path.html"
---
<style>/* page-specific CSS */</style>
<nav-contents><!-- sidebar Contents li items --></nav-contents>
<main-content><!-- main page content --></main-content>
<page-script>/* optional page-specific JS */</page-script>
<page-modules>tenders</page-modules>
<page-history><!-- optional version history --></page-history>
```

**Front matter fields:**
- `title` — page heading (required)
- `caption` — subtitle / layer label (optional, shown in preview directory)
- `status` — `published` | `draft` | `modified` (controls linking from index and build output location)
- `description` — shown in the preview directory listing (optional)
- `layout` — `default` (sidebar + main) or `full-width` (no sidebar)
- `parent` / `parent_title` — back-link for hierarchical navigation (optional)
- `redirect_from` — generates a redirect shim at the old path (optional)
- `variant` — names this page as a variant of a same-titled page, e.g. "Technology and architecture view". Shown in the browser title and as a Variant tag in the preview directory (optional)
- `created` — creation date (`YYYY-MM-DD`) shown in the preview directory, overriding the date from git history; use it where history has been rewritten (optional)

**Content blocks:**
- `<nav-contents>` — sidebar navigation list items
- `<main-content>` — primary page content (required)
- `<page-script>` — inline JavaScript (optional)
- `<page-modules>` — comma-separated partial names to include (e.g. `tenders` loads `_partials/script-tenders.html`)
- `<page-history>` — version history shown in a collapsible details element (optional)

**Statuses and index linking:**
- `published` — built to root (live) AND preview/. The generated taxonomy section of `index.html` gets a "View X detail →" link on the domain whose label matches the page's `index_title` (or `title`), looked up only in the layer of the page's folder.
- `draft` — built to preview/ only. No link appears in `index.html`.
- `modified` — built to preview/ only (root keeps last-published version). The "View X detail →" link stays, pointing to the root (last-published) version.

## Testing artefacts

This repository is a shared monorepo, and `preview/` mirrors the live site. Testing artefacts must never be committed, and must never be written anywhere git could pick them up.

**Testing artefacts** are anything produced while developing or verifying that is not part of the site, for example:
- screenshots and crops
- DOM dumps and accessibility snapshots
- test or debug harness pages
- layout experiments and benchmark exports
- browser profiles, console logs, traces and heap snapshots
- throwaway prototypes and mockups

**Where they go:**
- Write all artefacts to `gds-local/.scratch/`, which is git-ignored, in one folder per piece of work: `.scratch/YYYY-MM-DD-<topic>/`. Use whatever subfolders help (`screenshots/`, `harnesses/`, `experiments/`…). Keep everything for one task together.
- **Always give tools an explicit output path inside `.scratch/`.** This covers Playwright and Chrome DevTools screenshots and snapshots, headless Chrome `--screenshot=` and `--user-data-dir=`, and scripts that write files. Never accept a tool's default output location.
- Plans and specs that tell an agent to save a screenshot or export must name a `.scratch/` path.
- Agent working notes (`.superpowers/`, `docs/superpowers/`) are git-ignored and stay local.

**Where they never go:**
- `preview/`: build output only. Everything in it must be generated by `build.py`. Nothing is hand-placed there.
- `_build/`, `js/`, `css/`, `src/`, the `gds-local/` root, or anywhere outside `gds-local/` in the monorepo.

**Prototypes that are meant to be kept** belong in `experiments/<name>/` with a `README.md` (see "Experiments"), or in `_build/_pages/` as `status: draft` pages if they are part of the site, not as loose HTML files.

**Before any commit**, check the staged file list for images, logs, DOM dumps, harness pages and files outside the established folder structure, and raise anything suspicious with the user before committing. `build.py` runs `_build/check_artefacts.py` automatically and warns about:
- files in `preview/` that the build did not generate
- committable screenshot, log or trace files outside `assets/`
- `preview/directory-local.js` (the local-only sidecar) if it has been force-added to git

Running `python3 _build/check_artefacts.py` on its own performs the stray-file check only; the preview and tracked-sidecar checks run only as part of `build.py`. Treat any warning as something to resolve before committing.

## Architecture: The 9-Layer Model

The LGAM describes local government technology as a stack of nine layers (top to bottom):

1. **Public Channels** — how citizens reach the council (Online, Phone, In Person, Post, etc.)
2. **Council Interfaces** — interfaces that handle interactions (Website, API Gateway, App, Human, Chatbot, etc.)
3. **Capabilities** — reusable functional tools (Payments, Forms, Identity, Booking, Workflow, Notifications, etc.)
4. **Business Areas** — service domains (Planning, Housing, Adult Social Care, Children's Social Care, etc.)
5. **Corporate Areas** — back-office functions (Finance, HR, Procurement, Legal, Facilities, etc.)
6. **Foundational Technology** — underlying platforms subdivided into:
   - Artificial Intelligence
   - Developer and Operations Tooling
   - End User and Productivity
   - Service Management
   - Infrastructure & Hosting
7. **Integration** — data exchange, APIs, messaging, bulk data movement
8. **Security** — cyber security, identity management, access control
9. **Data and Information** — standards, sharing, analytics, registers

The layers are a classification, not a strict stack: relationships between elements are typed and modelled in the metamodel (see "Data Models"), not implied by layer order.

## Key Files

| File | Purpose |
|---|---|
| `index.html` | Main LGAM page — hand-authored, except the taxonomy section between the `lgam-taxonomy` markers, which `build.py` generates |
| `resources/lgam-taxonomy.json` | **Canonical** taxonomy: layers, sublayers and domains, with IDs, definitions and colours (see "Taxonomy") |
| `resources/lgam-taxonomy-CHANGELOG.md` | One entry per taxonomy version |
| `_build/taxonomy.py`, `taxonomy_render.py`, `taxonomy_version.py` | Load and validate the taxonomy, render the home page section, warn about version bumps |
| `_build/seed_taxonomy.py` | One-off that seeded the taxonomy JSON from the old home page (refuses to overwrite it without `--force`) |
| `experiments/` | One folder per experiment, each with a `README.md` (see "Experiments"). Includes `experiments/graph-view/` (the interactive **Vis.js Network** graph view, formerly `gds-local-alt.html`; no redirect) |
| `_build/build.py` | Build script — compiles SCSS, assembles subpages from partials + page sources |
| `_build/_partials/` | Shared HTML fragments (header, footer, sidebar-lgam, script modules) |
| `_build/_pages/` | Page source files (edit these to change subpage content) |
| `_build/check_artefacts.py` | Warns about testing artefacts in `preview/` or committable locations (run by `build.py`) |
| `.scratch/` | **Git-ignored** — local home for all testing artefacts (see "Testing artefacts") |
| `_build/esd_refresh.py` | Refreshes the ESD functions, services and hierarchy JSON in `resources/taxonomy/`, adding the `Live`/`Discontinued` status the JSON API leaves out, and writes the discontinued ProClass mappings to their own file, `esd-proclass-mappings.json` (network; not run by `build.py`; see `resources/README.md`) |
| `_build/workbench_data.py` | Builds `experiments/taxonomy-workbench/workbench-data.js` (run by `build.py`) from `resources/taxonomy/` and `resources/lgam-taxonomy.json`; `--migrate-mapping` did the one-off conversion of the mapping file |
| `experiments/taxonomy-workbench/workbench-model.js` | The workbench's mapping rules, import and export formats (unit-tested with `npm test`) |
| `experiments/taxonomy-workbench/workbench.js`, `workbench-understand.js`, `workbench-decide.js`, `workbench-domain-view.js` | The workbench page: state, events and the three panes plus the by-domain view |
| `experiments/taxonomy-workbench/workbench-data.js` | **Generated** by `build.py`, committed, never hand-edited |
| `_build/lgam_home.py`, `git_info.py`, `directory_model.py`, `discrepancies.py`, `experiments.py`, `directory_render.py`, `directory_assets/` | Preview directory build modules (tests in `_build/tests/`); `lgam_home.py` holds the folder ↔ layer mapping and builds definitions from the taxonomy JSON |
| `preview/directory.html` | **Generated** — deterministic preview directory (Content and Experiments tabs) |
| `preview/directory.js` | **Generated** — copied by `build.py` from `_build/directory_assets/directory.js`; the directory's client-side script |
| `preview/directory-local.js` | **Generated, git-ignored** — local-only sidecar (uncommitted state, unlisted experiments) |
| `js/feedback-modal.js` | Progressive enhancement — feedback modal (MoJ dialog pattern) |
| `js/govuk-frontend.min.js` | **Copied** — GOV.UK Frontend JS bundle |
| `resources/` | The canonical taxonomy JSON, plus historical JSON models (see `resources/README.md` for the inventory) |
| `resources/taxonomy/` | ESD taxonomy data (functions, services, hierarchy, powers & duties, LGAM mapping) |

## Tech Stack & Asset Dependencies

- **GOV.UK Frontend 6.3** (CSS + JS) compiled locally via npm/Dart Sass — provides Design System components (accordions, details, header, footer, radios, textareas, tags)
- **MoJ Frontend** (`@ministryofjustice/frontend`) — dialog pattern reference for the feedback modal
- **Vis.js Network** via unpkg — interactive graph rendering in `experiments/graph-view/`
- **Tailwind CSS** via CDN — used only in `experiments/graph-view/`
- **GDS Transport** web font with Arial fallback

All pages initialise GOV.UK Frontend JS using local paths. `build.py` handles the prefixing to ensure relative paths resolve correctly from subdirectories:
```html
<script src="{{ prefix }}js/govuk-frontend.min.js"></script>
<script>
  window.GOVUKFrontend.initAll();
</script>
```

## Customising the Frontend (Sass / CSS)

All styling is managed in `src/scss/`. **Do not** edit `css/application.css` directly, as it will be overwritten by `build.py`.

1. **GOV.UK Frontend is imported with `@use`** in `src/scss/application.scss`:
   ```scss
   @use "node_modules/govuk-frontend/dist/govuk/index" as * with (
     $govuk-assets-path: "../assets/"
   );
   ```
2. **Custom component styles** live in `src/scss/components/` — imported via `@import` after the `@use` directive. Current components: `_layout.scss`, `_shared-components.scss`, `_lgam-accordion.scss`, `_lgam-tags.scss`, `_index.scss`, `_taxonomy-workbench.scss`, `_feedback-modal.scss`.
3. **Recompiling**: Run `python3 _build/build.py` from the `gds-local` directory. The script calls `npx sass --load-path=. src/scss/application.scss css/application.css`.

## GOV.UK Frontend v6 Header Layout Note

In GOV.UK Frontend v6, the standard `govuk-header` component was split, removing the inline service name and moving it to a new `govuk-service-navigation` band. To preserve vertical space, we have manually recreated the v5 inline layout classes (`.govuk-header__content`, `.govuk-header__service-name`) in `src/scss/components/_index.scss`. 
**Do not** replace the header layout with `govuk-service-navigation` unless explicitly requested. Keep the service name inline inside the `govuk-header`.

## Data Models

**The taxonomy is canonical; the metamodel is a working basis.**

- `resources/lgam-taxonomy.json` is the single source for layer, sublayer and domain names, definitions and colours (see "Taxonomy" under Development). Refer to domains as `layer-id/domain-id`.
- The metamodel (element kinds and typed relationships) is **not yet agreed**. The DM model in `js/diagrams/dm-data.js` (used by the Standard Profile E pages) is the working basis for new modelling: start new models from its structure rather than inventing a new one, even if the work later goes in a very different direction. It still copies domain names and hand-assigned codes (`BA-03` and similar); moving it to taxonomy references is planned.
- Other JSON files in `resources/` are historical iterations (graph view, system registry, ESD mapping). See `resources/README.md` for an inventory of each file, its format, and what (if anything) loads it.

The agreed structural hierarchy for LGAM is:

```
Layer → [Sublayer] → Domain → Component
         optional
```

- **Layer** — one of the 9 top-level technology concerns
- **Sublayer** — optional intermediate grouping (only Foundational Technology currently uses these: AI, DevOps, End User, Service Management, Infrastructure)
- **Domain** — named technology grouping at the working level (e.g. "Adult Social Care", "Generative AI", "API Management"). This is the universal term regardless of which layer a domain sits in.
- **Component** — individual technology element (e.g. a specific platform or system)

`experiments/graph-view/index.html` inlines its graph data (originally from `lgam-data-lgaFunctions.json`) rather than fetching it at runtime. The inline data and the JSON files are **not currently in sync**.

## Feedback Mechanism

User feedback is collected via a **service navigation link** ("Give feedback") rather than a phase banner. This link:
- **Without JS (base):** navigates to a `mailto:` with pre-filled subject line
- **With JS (enhanced):** opens a modal dialog (following the MoJ Design System dialog pattern) with structured prompts, then constructs a richer mailto on submit

Per-page "suggest a change" links appear at the bottom of each built subpage. A full structured survey (MS Forms, to be replaced with GOV.UK Forms when governance allows) is linked from the site footer.

## Mermaid Diagrams

Mermaid diagrams are used in Standard Profile pages and data-sharing topic pages. Key implementation notes:

- **Use the UMD build** (`mermaid.min.js`), not ESM (`+esm`). The ESM import from cdn.jsdelivr.net causes timing issues where `mermaid.initialize()` config (including `securityLevel: 'loose'`) is not applied before diagrams render, breaking click callbacks and other interactive features.
- **Load via CDN**: `<script src="https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.min.js"></script>`
- **Use `startOnLoad: false`** with explicit `mermaid.run()` to ensure config is applied before rendering.
- **Define callback functions before the Mermaid script** — `window.showDetail` must exist before `mermaid.run()` is called for `click nodeId call showDetail()` to work.
- **`securityLevel: 'loose'`** is required for click callbacks (`click nodeId call callback()`).
- **GOV.UK theme**: Use `theme: 'base'` with custom `themeVariables` matching the GDS colour palette. See any Standard Profile page for the full config.

## Design Conventions

- Follow **GOV.UK Design System** patterns: https://design-system.service.gov.uk/
- Use the GOV.UK colour palette — each layer has a distinct colour (see Taxonomy Colours below)
- All pages carry a **service nav** with Documentation, Contact, and Give feedback links
- **Back-links.** A page family's top page (a hub, or a variant's top page) links back to the LGAM home page with `parent: "{{ prefix }}index.html#<layer-anchor>"`. Child pages link to their own family's top page. A back-link never crosses into another variant.
- **`{{ prefix }}`** is resolved everywhere in a page, content included, to the relative path to the site root. Use it for links to root-level pages so they work from preview/ and live, at any depth.
- New subpages: create a file in the appropriate taxonomy-aligned folder (e.g., `_build/_pages/business-area/`) or a specific `topics/` folder (e.g. for cross-cutting concepts like the data sharing hub). Set `status: draft`, run `build.py`, iterate, then flip to `status: published` when ready
- Ensure accessibility: skip links, semantic HTML, sufficient contrast, ARIA attributes where needed

## Content Development Rules

- **Taxonomy Alignment:** Always check layers and domains against the taxonomy before adding them to pages. Do not deviate from the exact naming. `resources/lgam-taxonomy.json` is the source of truth.
- **British English:** Always use British English spellings (e.g., categorise, centre, colour, cancelling) and Oxford commas.
- **Architectural Principles:** `resources/lgam_architectural_principles.md` is a **draft**. Use it as a guide for domain and capability designs, not as binding rules. Where a design conflicts with it, raise the conflict with the user; the outcome may be recorded in the principles document. **Do not** include these internal debates or justifications in the public-facing HTML pages.

## LGAM Taxonomy Colours

When adding or styling elements for each LGAM layer, use the following hex codes for consistency. The build takes the home page's layer and sublayer colours from `resources/lgam-taxonomy.json`; the context-map blocks (`.lgam-context-map__block--*` in `_index.scss`) still hard-code them:

- **Public Channels:** `#CC00CC`
- **Council Interfaces:** `#800080`
- **Capabilities:** `#000080`
- **Business Areas:** `#0000FF`
- **Corporate Areas:** `#696969`
- **Foundational Technology:** `#008080`
  - Artificial Intelligence: `#006400`
  - Developer and Operations Tooling: `#008000`
  - End User and Productivity: `#228B22`
  - Service Management: `#2E8B57`
  - Infrastructure & Hosting: `#556B2F`
- **Integration:** `#6B6B00`
- **Security:** `#CC0000`
- **Data and Information:** `#800000`
