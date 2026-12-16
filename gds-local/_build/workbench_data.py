#!/usr/bin/env python3
"""Data for the taxonomy workbench: the LGAM-ESD mapping (format 2.0) and, later, its data file.

The mapping file, resources/taxonomy/lgam-to-esd-mapping.json, holds only curator decisions: which
LGAM domains each ESD function maps to, and the review state. Labels, services and domain names
come from the ESD files and the taxonomy, so none are stored here.

    python3 _build/workbench_data.py --migrate-mapping   # convert the old format once
"""
import argparse
import json
import os
import sys

from taxonomy import TaxonomyError, iter_domains, load_taxonomy

BUILD_DIR = os.path.dirname(os.path.abspath(__file__))
GDS_LOCAL = os.path.dirname(BUILD_DIR)
TAXONOMY_PATH = os.path.join(GDS_LOCAL, "resources", "lgam-taxonomy.json")
MAPPING_PATH = os.path.join(GDS_LOCAL, "resources", "taxonomy", "lgam-to-esd-mapping.json")
HIERARCHY_PATH = os.path.join(GDS_LOCAL, "resources", "taxonomy", "esd-functions-hierarchy.json")

MAPPING_SCHEMA = "lgam-esd-mapping/2.0"

# The old mapping's domain keys, by name, to taxonomy references.
LEGACY_DOMAINS = {
    "FG_AdultSocial": "business-areas/adult-social-care",
    "FG_Childrenssocialcare": "business-areas/childrens-social-care",
    "FG_Democratic": "business-areas/democratic-services",
    "FG_Education": "business-areas/education",
    "FG_Highwaysandtransport": "business-areas/highways-and-transport",
    "FG_Housing": "business-areas/housing",
    "FG_Leisureandculture": "business-areas/leisure-and-culture",
    "FG_Licensingandregulation": "business-areas/licensing-and-regulation",
    "FG_Planninganddevelopment": "business-areas/planning-and-development",
    "FG_PublicHealth": "business-areas/public-health",
    "FG_Revenuesandbenefits": "business-areas/revenues-and-benefits",
    "FG_Waste": "business-areas/waste-management",
    "FG_Businessplanningandperformance": "corporate-areas/business-planning-and-performance",
    "FG_CommunicationsandPR": "corporate-areas/communications-and-pr",
    "FG_Corporategovernanceandrisk": "corporate-areas/corporate-governance-and-risk",
    "FG_CustomerrelationshipB2C": "corporate-areas/customer-relationship-b2c",
    "FG_Facilities": "corporate-areas/facilities",
    "FG_Financial": "corporate-areas/financial",
    "FG_GIS": "corporate-areas/geographical",
    "FG_HR": "corporate-areas/human-resources-and-workforce",
    "FG_Legalandcompliance": "corporate-areas/legal-and-compliance",
    "FG_ProcurementB2B": "corporate-areas/procurement-b2b",
}


class WorkbenchDataError(Exception):
    """A workbench input is missing, invalid or in an unexpected format."""


def taxonomy_refs(taxonomy):
    """Every domain reference ("layer-id/domain-id") in display order. Sublayers are not part of one."""
    return [f"{layer_id}/{dom['id']}" for layer_id, _, dom in iter_domains(taxonomy)]


def migrate_legacy_mapping(old, refs, taxonomy_version):
    """Convert the old per-domain mapping to format 2.0. Every entry starts unreviewed."""
    domains_by_function = {}
    for key, group in old["mappings"].items():
        ref = LEGACY_DOMAINS.get(key)
        if ref is None:
            raise WorkbenchDataError(f"Unknown legacy domain key {key}")
        if ref not in refs:
            raise WorkbenchDataError(f"Legacy domain {key} maps to {ref}, which is not in the taxonomy")
        for fn in group["functions"]:
            domains = domains_by_function.setdefault(str(fn["function_id"]), [])
            if ref not in domains:
                domains.append(ref)
    return {
        "schema": MAPPING_SCHEMA,
        "taxonomyVersion": taxonomy_version,
        "functions": {fid: {"domains": domains_by_function[fid], "reviewed": False}
                      for fid in sorted(domains_by_function, key=int)},
        "serviceExceptions": {},
    }


def _check_entry(label, entry, refs, problems):
    if not isinstance(entry, dict):
        problems.append(f"{label} is not an object")
        return
    if "domains" in entry:
        domains = entry["domains"]
        if not isinstance(domains, list):
            problems.append(f"{label} has domains that are not a list")
        else:
            for ref in domains:
                if ref not in refs:
                    problems.append(f"{label} uses unknown domain {ref}")
    if "reviewed" in entry and not isinstance(entry["reviewed"], bool):
        problems.append(f"{label} has a reviewed value that is not true or false")


def validate_mapping(mapping, function_ids, services_by_function, refs):
    """Problems with a format 2.0 mapping, in plain English. Empty means valid.

    services_by_function maps each ESD function ID to the set of service IDs under it; the known
    services are the union of its values. An exception's `function` is for information only, so a
    stale one is not a problem here; mapping_warnings repairs it.
    """
    service_ids = set().union(*services_by_function.values()) if services_by_function else set()
    problems = []
    if mapping.get("schema") != MAPPING_SCHEMA:
        problems.append(f"Schema is {mapping.get('schema')!r}, not {MAPPING_SCHEMA!r}")
    for fid, entry in mapping.get("functions", {}).items():
        if fid not in function_ids:
            problems.append(f"Function {fid} is not in the ESD hierarchy")
        _check_entry(f"Function {fid}", entry, refs, problems)
    for sid, entry in mapping.get("serviceExceptions", {}).items():
        if sid not in service_ids:
            problems.append(f"Service {sid} is not in the ESD hierarchy")
        _check_entry(f"Service {sid}", entry, refs, problems)
        if isinstance(entry, dict) and "domains" not in entry:
            problems.append(f"Service {sid} has no domains list")
    for sid in mapping.get("keptDiscontinuedServices", []):
        if sid not in service_ids:
            problems.append(f"Kept service {sid} is not in the ESD hierarchy")
    return problems


def mapping_warnings(mapping, services_by_function, taxonomy_version):
    """(mapping, warnings): the mapping with each exception's `function` set to a function that
    still lists the service (the first, in numeric order, if it sits under two), plus one warning
    per service changed, and one if the mapping was saved against another taxonomy version.
    The input is not modified."""
    fixed = {**mapping, "serviceExceptions": {}}
    warnings = []
    for sid, entry in mapping.get("serviceExceptions", {}).items():
        fixed["serviceExceptions"][sid] = entry
        if not isinstance(entry, dict) or entry.get("function") is None:
            continue
        current = sorted((f for f, svcs in services_by_function.items() if sid in svcs), key=int)
        if not current or entry["function"] in current:
            continue
        fixed["serviceExceptions"][sid] = {**entry, "function": current[0]}
        warnings.append(f"Service {sid}: its exception named function {entry['function']}, which no longer "
                        f"lists it, so it now names function {current[0]}")
    saved = mapping.get("taxonomyVersion")
    if saved != taxonomy_version:
        warnings.append(f"The committed mapping was saved against LGAM taxonomy version {saved}; "
                        f"the taxonomy is at version {taxonomy_version}")
    return fixed, warnings


def dump_mapping(mapping):
    return json.dumps(mapping, indent=2, ensure_ascii=False) + "\n"


def _read_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError) as exc:
        raise WorkbenchDataError(f"{path}: {exc}") from exc


def hierarchy_indexes(hierarchy):
    """(function IDs, function ID -> service IDs) from the ESD hierarchy."""
    by_function = {fid: {s["identifier"] for s in fn.get("services", [])} for fid, fn in hierarchy.items()}
    return set(hierarchy), by_function


ATTRIBUTION = ("Contains data from the Electronic Service Delivery (ESD) standards, standards.esd.org.uk, "
               "licensed under the Open Government Licence and attributed to the LG Inform Plus programme.")

RELATION_CODES = {"requiredBy": "r", "allowedBy": "a"}


def _taxonomy_bundle(taxonomy):
    def domains(layer_id, items):
        return [{"ref": f"{layer_id}/{d['id']}", "id": d["id"], "label": d["label"],
                 "definition": d.get("definition", "")} for d in items]

    layers = []
    for layer in taxonomy["layers"]:
        sublayers = layer.get("sublayers")
        layers.append({
            "id": layer["id"], "label": layer["label"], "definition": layer.get("definition", ""),
            "colour": layer["colour"],
            "sublayers": None if not sublayers else [
                {"id": s["id"], "label": s["label"], "definition": s.get("definition", ""),
                 "colour": s["colour"], "domains": domains(layer["id"], s["domains"])} for s in sublayers],
            "domains": [] if sublayers else domains(layer["id"], layer["domains"]),
        })
    return layers


def _with_notes(entry, source):
    if source.get("historyNotes"):
        entry["historyNotes"] = source["historyNotes"]
    return entry


def build_bundle(taxonomy, functions_list, hierarchy, services_list, powers_list, service_legislation, mapping):
    """The data the workbench page loads, as plain data. Raises WorkbenchDataError on bad input."""
    function_ids, by_function = hierarchy_indexes(hierarchy)
    refs = taxonomy_refs(taxonomy)
    problems = validate_mapping(mapping, function_ids, by_function, set(refs))
    if problems:
        raise WorkbenchDataError("The mapping is invalid:\n  " + "\n  ".join(problems))
    mapping, _ = mapping_warnings(mapping, by_function, taxonomy["version"])

    for fid, fn in hierarchy.items():
        if len(fn.get("parents", [])) > 1:
            raise WorkbenchDataError(f"Function {fid} has more than one parent; the workbench assumes a tree")

    def depth(fid):
        parents = hierarchy[fid].get("parents", [])
        return 0 if not parents else 1 + depth(parents[0]["identifier"])

    functions = {}
    for item in functions_list["list"]["items"]:
        fid = item["identifier"]
        node = hierarchy.get(fid)
        if node is None:
            raise WorkbenchDataError(f"Function {fid} is in the function list but not the hierarchy")
        parents = node.get("parents", [])
        functions[fid] = _with_notes({
            "label": item["label"], "status": item["status"],
            "parent": parents[0]["identifier"] if parents else None,
            "children": [c["identifier"] if isinstance(c, dict) else c for c in node.get("children", [])],
            "performedBy": [o["label"] for o in node.get("isPerformedBy", [])],
            "services": [s["identifier"] for s in node.get("services", [])],
            "depth": depth(fid),
        }, item)

    functions_of = {}
    for fid in sorted(by_function, key=int):
        for sid in by_function[fid]:
            functions_of.setdefault(sid, []).append(fid)

    services, orphans = {}, []
    for item in services_list["list"]["items"]:
        sid = item["identifier"]
        if sid in functions_of:
            services[sid] = _with_notes({
                "label": item["label"], "description": item.get("description", ""), "status": item["status"],
                "functions": functions_of[sid],
                "legislation": [[link["identifier"], RELATION_CODES[link["relation"]]]
                                for link in service_legislation["services"].get(sid, [])],
            }, item)
        else:
            orphans.append([sid, item["label"], item["status"], item.get("description", "")])
    missing = set(functions_of) - set(services)
    if missing:
        raise WorkbenchDataError(f"Services in the hierarchy but not the service list: {sorted(missing, key=int)}")

    linked = {pd for s in services.values() for pd, _ in s["legislation"]}
    legislation = {}
    for item in powers_list["list"]["items"]:
        if item["identifier"] not in linked:
            continue
        kind = "duty" if "/duty/" in item["uri"] else "power" if "/power/" in item["uri"] else None
        if kind is None:
            raise WorkbenchDataError(f"Legislation {item['identifier']} is neither a duty nor a power")
        entry = {"label": item["label"], "kind": kind, "status": item["status"]}
        if item.get("description"):
            entry["description"] = item["description"]
        legislation[item["identifier"]] = entry
    if linked - set(legislation):
        raise WorkbenchDataError(f"Services link to unknown legislation: {sorted(linked - set(legislation), key=int)}")

    return {
        "meta": {
            "taxonomyVersion": taxonomy["version"], "mappingSchema": mapping["schema"],
            "esdModified": {"functions": functions_list["list"]["modified"],
                            "services": services_list["list"]["modified"],
                            "powersAndDuties": powers_list["list"]["modified"]},
            "attribution": ATTRIBUTION,
        },
        "taxonomy": _taxonomy_bundle(taxonomy),
        "functions": functions,
        "services": services,
        "legislation": legislation,
        "orphanServices": orphans,
        "legacyDomains": LEGACY_DOMAINS,
        "baseline": mapping,
    }


def render_bundle(bundle):
    return "window.WORKBENCH_DATA = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"


def write_workbench_data(gds_local_dir):
    """Build and write experiments/taxonomy-workbench/workbench-data.js.
    Returns (path, bytes, warnings), the warnings being about the committed mapping."""
    res = os.path.join(gds_local_dir, "resources")
    tax = os.path.join(res, "taxonomy")
    try:
        taxonomy = load_taxonomy(os.path.join(res, "lgam-taxonomy.json"))
    except TaxonomyError as exc:
        raise WorkbenchDataError(str(exc)) from exc
    mapping = _read_json(os.path.join(tax, "lgam-to-esd-mapping.json"))
    hierarchy = _read_json(os.path.join(tax, "esd-functions-hierarchy.json"))
    _, warnings = mapping_warnings(mapping, hierarchy_indexes(hierarchy)[1], taxonomy["version"])
    bundle = build_bundle(
        taxonomy, _read_json(os.path.join(tax, "esd-functions.json")), hierarchy,
        _read_json(os.path.join(tax, "esd-services.json")),
        _read_json(os.path.join(tax, "esd-powers-and-duties.json")),
        _read_json(os.path.join(tax, "esd-service-legislation.json")),
        mapping)
    data = render_bundle(bundle).encode("utf-8")
    path = os.path.join(gds_local_dir, "experiments", "taxonomy-workbench", "workbench-data.js")
    with open(path, "wb") as f:
        f.write(data)
    return path, len(data), warnings


def migrate_file(path=MAPPING_PATH):
    """Convert the committed mapping in place. Returns the number of function entries, or None if
    it is already in format 2.0."""
    old = _read_json(path)
    if old.get("schema") == MAPPING_SCHEMA:
        return None
    taxonomy = load_taxonomy(TAXONOMY_PATH)
    refs = taxonomy_refs(taxonomy)
    new = migrate_legacy_mapping(old, set(refs), taxonomy["version"])
    function_ids, by_function = hierarchy_indexes(_read_json(HIERARCHY_PATH))
    problems = validate_mapping(new, function_ids, by_function, set(refs))
    if problems:
        raise WorkbenchDataError("The migrated mapping is invalid:\n  " + "\n  ".join(problems))
    with open(path, "w", encoding="utf-8") as f:
        f.write(dump_mapping(new))
    return len(new["functions"])


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--migrate-mapping", action="store_true",
                        help="convert resources/taxonomy/lgam-to-esd-mapping.json to format 2.0")
    args = parser.parse_args(argv)
    if not args.migrate_mapping:
        parser.error("nothing to do; pass --migrate-mapping")
    try:
        count = migrate_file()
    except (WorkbenchDataError, TaxonomyError) as exc:
        print(f"[workbench] {exc}", file=sys.stderr)
        return 1
    print("[workbench] mapping already migrated" if count is None
          else f"[workbench] migrated {count} functions to {MAPPING_SCHEMA}, all unreviewed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
