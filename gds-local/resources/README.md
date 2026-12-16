# resources/

Data files supporting the LGAM site.

## Canonical taxonomy

### lgam-taxonomy.json
**Format:** `lgam-taxonomy/0.1`: layers → optional sublayers → domains, with IDs, labels, definitions and colours
**Created:** December 2026 (version 1.0.0, seeded from the home page)
**Status:** **Canonical.** `build.py` generates the home page's taxonomy section and the preview directory's definitions from it. Other models refer to a domain as `layer-id/domain-id`. Every change bumps `version` and adds an entry to `lgam-taxonomy-CHANGELOG.md`. See "Taxonomy" in `AGENTS.md`.

## Historical LGAM model files

These are earlier iterations, kept for reference. None is canonical, and their layer and domain names may differ from `lgam-taxonomy.json`.

### lgam-data.json
**Format:** Graph (types/nodes/edges)
**Created:** April 2026
**Status:** Not loaded at runtime — a newer iteration of the model with 9-layer types (PublicChannel, CouncilAgent, Capability, ITSystem, FunctionGroup, Layer, FoundationalTechnology, Integration, Security, DataAndInfo). Contains 93 nodes, 94 edges. Relationships: ROUTES_TO, USES, PROVIDED_BY, REALIZES. The lower-layer edges (PROVIDED_BY, REALIZES) are known to be brittle — they assert council-specific system/domain relationships as universal truths.

### lgam-data-lgaFunctions.json
**Format:** Graph (types/nodes/edges)
**Created:** April 2026
**Status:** Source data for `experiments/graph-view/index.html` (inlined, not fetched). Contains 229 nodes, 414 edges. Extends the base graph model with 163 LGA/ESD Function nodes and PART_OF hierarchy relationships. Uses a simpler 5-type model (PublicChannel, CouncilAgent, Capability, ITSystem, Function, FunctionGroup) without the lower architecture layers.

### lgam-register-data.json
**Format:** Taxonomy registry + system catalogue
**Created:** May 2026
**Status:** Not loaded at runtime. Most structured file — layers, domains, capabilities, and 38 systems with metadata (lifecycle, hosting, contracts, dependencies). Missing Public Channels and Council Interfaces layers. FT subdomain colours not yet added (canonical colours are in AGENTS.md).

## taxonomy/

ESD (Electronic Service Delivery) taxonomy data used by the taxonomy mapping workbench. The data is © LGA, under the Open Government Licence, and must be attributed to the LG Inform Plus programme.

**Refreshing.** `python3 _build/esd_refresh.py` rewrites `esd-functions.json`, `esd-services.json`, `esd-functions-hierarchy.json`, `esd-proclass-mappings.json`, `esd-powers-and-duties.json` and `esd-service-legislation.json` from the ESD JSON API (webservices.esd.org.uk) and the standards.esd.org.uk CSV downloads. It is not run by `build.py`. Raw downloads are kept in a dated `.scratch/` folder, and `--offline` rebuilds from them. It writes nothing if the two sources disagree on identifiers or function-to-service links.

**Status.** The JSON API returns discontinued functions and services alongside live ones and does not say which are which. Only the CSV and XML downloads carry it. The refresh adds `status` (`Live` or `Discontinued`) to every function and service, and to each linked service in the hierarchy, and `historyNotes` where ESD records them (often naming a replacement). As at 2026-12-15: 176 functions (9 discontinued), 1,611 services (30 discontinued), and 1,167 function-to-service links; 450 live services are linked to no function.

### lgam-to-esd-mapping.json
**Format:** Domain → ESD function mappings with full service hierarchy
**Created:** August 2026
**Status:** Active — used at build time by `experiments/taxonomy-workbench/generate_taxonomy_workbench.py` and at runtime by `experiments/taxonomy-workbench/index.html`. Contains 22 LGAM domains mapped to 156 of the 176 ESD functions, covering 1,012 services. `metadata.total_esd_functions` and `total_esd_services` are the totals in the ESD lists, not the counts mapped. Not produced by `esd_refresh.py` and has no `status` fields: it maps 9 discontinued functions and 22 discontinued services.

### esd-functions.json
The ESD functions list (176 entries), as the API returns it, with `status` and `historyNotes` added to each item. Source data, not directly loaded by any page.

### esd-functions-hierarchy.json
Each ESD function, keyed by identifier, with `status`, `parents`, `children`, the services it contains (`services`, each with its `status`), and the organisation types that perform it (`isPerformedBy`; all six are live). It does not refer to ProClass. Metric types (`subjectOf`) are left out: the bulk download is about 20 MB (`https://standards.esd.org.uk/csv?uri=list/functions&mappedToUri=list/metricTypes`). Used by `experiments/taxonomy-workbench/generate_taxonomy_workbench.py` at build time.

### esd-proclass-mappings.json
ESD's mappings from functions to the ProClass procurement (spend) classification, kept apart from the hierarchy because ESD has **discontinued** the ProClass list. The standards site says so; the JSON API does not, and does not serve the list itself. `metadata` records the status and where it was checked. `classifications` holds each code once (606, by code, with ESD's label, URI and, for most, a scope qualifier in `description` such as "Service" or "Products"). `functions` maps a function identifier, a key of `esd-functions-hierarchy.json`, to its codes (65 functions, 613 links). Codes nest by digit (`260000` → `261000` → `261410`), but the file records only what ESD maps, not that nesting. Not loaded by any page.

### esd-services.json
The full ESD services list (1,611 entries), as the API returns it, with `status` and `historyNotes` added to each item. ESD services have no hierarchy of their own. Source data, not directly loaded by any page.

### esd-powers-and-duties.json
ESD statutory powers and duties (4,039 entries, all live), as the API returns them, with `status` and `historyNotes` added to each item from the standards.esd.org.uk CSV. Used by `experiments/taxonomy-workbench/generate_taxonomy_workbench.py` to populate the inspector pane.

### esd-service-legislation.json
Which legislation requires or allows each service, from ESD's services-mapped-to-powers-and-duties CSV (`https://standards.esd.org.uk/csv?uri=list/services&mappedToUri=list/powersAndDuties`, about 18 MB). `services` maps a service identifier (a key of `esd-services.json`) to links, each `{"identifier", "relation"}`: `identifier` is a key into `esd-powers-and-duties.json`, and `relation` is `requiredBy` (a duty) or `allowedBy` (a power). The download repeats rows (31,401 rows for 8,409 distinct links), which the refresh de-duplicates, and its "Mapped status" and "Mapped type" headers are swapped relative to their contents, so only "Mapped identifier" is read. As at 2026-12-15: 8,409 links (5,237 duties, 3,172 powers) across 968 services. `metadata.droppedLinks` lists links to legislation or services missing from the lists (none at present).
