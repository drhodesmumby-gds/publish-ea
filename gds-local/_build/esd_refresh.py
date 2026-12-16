#!/usr/bin/env python3
"""Refresh the ESD functions and services data in resources/taxonomy/ from the LGA's ESD standards.

The webservices.esd.org.uk JSON API returns discontinued functions and services alongside live ones
but does not say which are which. The standards.esd.org.uk CSV downloads do, so this script joins
the two: every function and service gets a `status` ("Live" or "Discontinued"), and `historyNotes`
where ESD records one (often the replacement, e.g. "Merged into service ID 642").

It writes, in the same shape as before plus those fields:
  esd-functions.json            the functions list
  esd-services.json             the full services list
  esd-functions-hierarchy.json  each function with parents, children, linked services (with status)
                                and the organisation types that perform it (isPerformedBy)
  esd-powers-and-duties.json    the powers and duties list, with status and historyNotes
  esd-service-legislation.json  service id -> the legislation that requires or allows it
  esd-proclass-mappings.json    function identifier -> ProClass procurement classification codes,
                                kept apart because ESD has discontinued the ProClass list (the API
                                does not say so); the hierarchy does not refer to it

Metric types (`subjectOf`) are left out: the bulk download is about 20 MB.

It stops without writing anything if the JSON and CSV sources disagree on identifiers or links.
Raw downloads are kept in the cache folder (git-ignored .scratch/ by default); --offline rebuilds
from them without touching the network.

    python3 _build/esd_refresh.py [--cache DIR] [--offline]
"""

import argparse
import copy
import csv
import datetime
import io
import json
import os
import sys
import time
import urllib.request

BUILD_DIR = os.path.dirname(os.path.abspath(__file__))
GDS_LOCAL = os.path.dirname(BUILD_DIR)
TAXONOMY_DIR = os.path.join(GDS_LOCAL, "resources", "taxonomy")

API = "https://webservices.esd.org.uk/lists"
STANDARDS = "https://standards.esd.org.uk"
USER_AGENT = "lgam-taxonomy-refresh"
PAGE_DELAY_SECONDS = 0.3
STATUSES = {"Live", "Discontinued"}
PROCLASS_TYPE = "proClassClassification"
# The API serves neither the ProClass list nor its status, so this is what the standards site showed
PROCLASS_METADATA = {
    "list": "ProClass procurement classification",
    "status": "Discontinued",
    "statusNote": "Shown on standards.esd.org.uk as 'Discontinued/deprecated. Will not be deleted but will no "
                  "longer be updated.' The JSON API does not report this.",
    "statusSource": "https://standards.esd.org.uk/?uri=proClassClassification/260000",
    "statusChecked": "2026-12-15",
    "mapping": "ESD's 'maps to' (mappingRelation) mapping on each function page",
    "functionKeys": "Keys of `functions` are the function identifiers used as keys in esd-functions-hierarchy.json",
    "descriptionNote": "A classification's `description` is ESD's, and is mostly a scope qualifier such as "
                       "'Service', 'Products' or 'Products or supply & fit', not prose",
    "rights": "Open Government Licence; must be attributed to the LG Inform Plus programme (standards.esd.org.uk)",
}


class EsdRefreshError(Exception):
    pass


def parse_status_csv(text):
    """{identifier: {"status", "historyNotes"?}} from a standards.esd.org.uk list CSV."""
    statuses = {}
    for row in csv.DictReader(io.StringIO(text.lstrip("﻿"))):
        identifier = row["Identifier"]
        if identifier in statuses:
            raise EsdRefreshError(f"identifier {identifier} appears twice in the status CSV")
        if row["Status"] not in STATUSES:
            raise EsdRefreshError(f"identifier {identifier} has unknown status {row['Status']!r}")
        entry = {"status": row["Status"]}
        if row.get("History notes"):
            entry["historyNotes"] = row["History notes"]
        statuses[identifier] = entry
    return statuses


def _require_same_ids(what, have, statuses):
    missing = sorted(set(have) - set(statuses), key=_numeric)
    extra = sorted(set(statuses) - set(have), key=_numeric)
    if missing or extra:
        raise EsdRefreshError(f"{what}: no status for {missing or 'none'}; status but no item for {extra or 'none'}")


def _numeric(identifier):
    return (0, int(identifier)) if identifier.isdigit() else (1, identifier)


def annotate_list(api_list, statuses):
    """A copy of an API list response with status (and historyNotes) on each item."""
    out = copy.deepcopy(api_list)
    items = out["list"]["items"]
    _require_same_ids("list items", [i["identifier"] for i in items], statuses)
    for item in items:
        item.update(statuses[item["identifier"]])
    return out


def _plain_ref(item):
    return {"identifier": item["identifier"], "label": item["label"], "uri": item["uri"]}


def build_hierarchy(pages, fn_status, svc_status):
    """{identifier: function} from function page items, in the order given."""
    hierarchy = {}
    for item in pages:
        identifier = item["identifier"]
        if identifier not in fn_status:
            raise EsdRefreshError(f"function {identifier} has no status")
        mappings = item.get("mappings", {})

        def items(key):
            return mappings.get(key, {}).get("items", [])

        services = []
        for svc in items("contains"):
            if svc["identifier"] not in svc_status:
                raise EsdRefreshError(f"service {svc['identifier']} (under function {identifier}) has no status")
            services.append(dict(_plain_ref(svc), status=svc_status[svc["identifier"]]["status"]))
        hierarchy[identifier] = {
            "identifier": identifier,
            "label": item["label"],
            "uri": item["uri"],
            "description": item.get("description", ""),
            "status": fn_status[identifier]["status"],
            "parents": item.get("parents", []),
            "children": item.get("children", []),
            "services": services,
            "isPerformedBy": [_plain_ref(i) for i in items("isPerformedBy")],
        }
    return hierarchy


def build_proclass(pages):
    """The ProClass file: list metadata, each classification once, and function id -> codes."""
    classifications, functions = {}, {}
    for item in pages:
        codes = []
        for m in item.get("mappings", {}).get("mappingRelation", {}).get("items", []):
            kind = m["itemType"]["identifier"]
            if kind != PROCLASS_TYPE:
                raise EsdRefreshError(f"function {item['identifier']} maps to a {kind}, not ProClass: "
                                      "decide where that list belongs before refreshing")
            code = m["identifier"]
            entry = _plain_ref(m)
            if m.get("description"):
                entry["description"] = m["description"]
            if code in classifications and classifications[code]["label"] != entry["label"]:
                raise EsdRefreshError(f"ProClass {code} is labelled both {classifications[code]['label']!r} "
                                      f"and {entry['label']!r}")
            classifications.setdefault(code, entry)
            codes.append(code)
        if codes:
            functions[item["identifier"]] = codes
    return {"metadata": dict(PROCLASS_METADATA),
            "classifications": {k: classifications[k] for k in sorted(classifications, key=_numeric)},
            "functions": functions}


def contains_links(mapping_csv):
    """{(function id, service id)} from the functions-mapped-to-services CSV."""
    return {(row["Identifier"], row["Mapped identifier"])
            for row in csv.DictReader(io.StringIO(mapping_csv.lstrip("﻿")))
            if row["Mapping type"] == "contains"}


def check_hierarchy(hierarchy, links, list_ids):
    """Raise unless the hierarchy agrees with the functions list, the bulk links and itself."""
    problems = []
    if set(hierarchy) != set(list_ids):
        problems.append(f"functions not in list {sorted(set(hierarchy) - set(list_ids), key=_numeric)}, "
                        f"list functions missing {sorted(set(list_ids) - set(hierarchy), key=_numeric)}")
    have = {(fid, s["identifier"]) for fid, f in hierarchy.items() for s in f["services"]}
    for label, diff in (("only on function pages", have - links), ("only in bulk download", links - have)):
        if diff:
            problems.append(f"links {label}: " + ", ".join(f"{f}->{s}" for f, s in sorted(diff)))
    derived = {fid: set() for fid in hierarchy}
    for fid, f in hierarchy.items():
        for parent in f["parents"]:
            derived.setdefault(parent["identifier"], set()).add(fid)
    for fid, f in hierarchy.items():
        if {c["identifier"] for c in f["children"]} != derived[fid]:
            problems.append(f"function {fid}: children disagree with the parents that name it")
    if problems:
        raise EsdRefreshError("; ".join(problems))


RELATIONS = {"is required by": "requiredBy", "is allowed by": "allowedBy"}
LEGISLATION_RIGHTS = ("Open Government Licence; must be attributed to the LG Inform Plus programme "
                      "(standards.esd.org.uk)")
SERVICE_LEGISLATION_URL = f"{STANDARDS}/csv?uri=list/services&mappedToUri=list/powersAndDuties"


def legislation_kind(uri):
    """"duty" or "power" from an id.esd.org.uk URI."""
    for kind in ("duty", "power"):
        if f"/{kind}/" in uri:
            return kind
    raise EsdRefreshError(f"{uri} is neither a duty nor a power")


def service_legislation(csv_text, known_ids, known_services=None):
    """({service id: [{"identifier", "relation"}]}, dropped links) from the services-mapped-to-legislation CSV.

    The download repeats rows, and its "Mapped status" and "Mapped type" headers are swapped relative
    to their contents, so only "Mapped identifier" is read. Rows with no mapping are services with no
    legislation. Links to legislation not in known_ids (or from services not in known_services) are
    dropped and listed.
    """
    found, dropped = set(), set()
    for row in csv.DictReader(io.StringIO(csv_text.lstrip("﻿"))):
        if not row["Mapping type"]:
            continue
        if row["Mapping type"] not in RELATIONS:
            raise EsdRefreshError(f"unknown mapping type {row['Mapping type']!r} on service {row['Identifier']}")
        link = (row["Identifier"], row["Mapped identifier"], RELATIONS[row["Mapping type"]])
        known = row["Mapped identifier"] in known_ids and (known_services is None or row["Identifier"] in known_services)
        (found if known else dropped).add(link)
    links = {}
    for service, legislation, relation in sorted(found, key=lambda l: (_numeric(l[0]), l[2], _numeric(l[1]))):
        links.setdefault(service, []).append({"identifier": legislation, "relation": relation})
    return links, [{"service": s, "legislation": l, "relation": r}
                   for s, l, r in sorted(dropped, key=lambda l: (_numeric(l[0]), l[2], _numeric(l[1])))]


def build_service_legislation(links, dropped, source_modified):
    """The esd-service-legislation.json document."""
    relations = [link["relation"] for service in links.values() for link in service]
    return {"metadata": {"source": "ESD list of services mapped to the powers and duties list",
                         "sourceUrl": SERVICE_LEGISLATION_URL,
                         "rights": LEGISLATION_RIGHTS,
                         "sourceModified": source_modified,
                         "services": len(links),
                         "links": len(relations),
                         "duties": relations.count("requiredBy"),
                         "powers": relations.count("allowedBy"),
                         "droppedLinks": dropped},
            "services": links}


def dump_json(data):
    """The existing files' format: two-space indent, characters unescaped, no final newline."""
    return json.dumps(data, indent=2, ensure_ascii=False)


# --- Fetching (network) -------------------------------------------------------------------------

def _fetch(url, path, offline):
    if not (offline and os.path.exists(path)):
        if offline:
            raise EsdRefreshError(f"--offline but {path} is not cached")
        request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(request, timeout=60) as response:
            body = response.read()
        with open(path, "wb") as f:
            f.write(body)
        return body.decode("utf-8-sig"), True
    with open(path, encoding="utf-8-sig") as f:
        return f.read(), False


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--cache", default=os.path.join(
        GDS_LOCAL, ".scratch", f"{datetime.date.today().isoformat()}-esd-refresh"),
        help="folder for raw downloads (default: a dated folder in .scratch/)")
    parser.add_argument("--offline", action="store_true", help="rebuild from the cache only")
    args = parser.parse_args(argv)
    os.makedirs(os.path.join(args.cache, "functions"), exist_ok=True)

    def get(url, name):
        return _fetch(url, os.path.join(args.cache, name), args.offline)[0]

    try:
        functions = json.loads(get(f"{API}/functions", "functions.json"))
        services = json.loads(get(f"{API}/services", "services.json"))
        fn_status = parse_status_csv(get(f"{STANDARDS}/csv?uri=list/functions", "functions.csv"))
        svc_status = parse_status_csv(get(f"{STANDARDS}/csv?uri=list/services", "services.csv"))
        powers = json.loads(get(f"{API}/powersAndDuties", "powers-and-duties.json"))
        pd_status = parse_status_csv(get(f"{STANDARDS}/csv?uri=list/powersAndDuties", "powers-and-duties.csv"))
        links = contains_links(get(f"{STANDARDS}/csv?uri=list/functions&mappedToUri=list/services",
                                   "functions-services.csv"))
        list_ids = [i["identifier"] for i in functions["list"]["items"]]
        pages = []
        for n, fid in enumerate(list_ids, 1):
            text, fetched = _fetch(f"{API}/functions/{fid}", os.path.join(args.cache, "functions", f"{fid}.json"),
                                   args.offline)
            pages.append(json.loads(text)["item"])
            if fetched:
                print(f"\r  function pages {n}/{len(list_ids)}", end="", flush=True)
                time.sleep(PAGE_DELAY_SECONDS)
        print()

        out_functions = annotate_list(functions, fn_status)
        out_services = annotate_list(services, svc_status)
        hierarchy = build_hierarchy(pages, fn_status, svc_status)
        check_hierarchy(hierarchy, links, list_ids)
        proclass = build_proclass(pages)
        out_powers = annotate_list(powers, pd_status)
        legislation, dropped = service_legislation(get(SERVICE_LEGISLATION_URL, "services-legislation.csv"),
                                                   set(pd_status), set(svc_status))
        out_legislation = build_service_legislation(legislation, dropped, powers["list"]["modified"])
    except (EsdRefreshError, OSError, ValueError, KeyError) as e:
        print(f"[esd] refresh failed, nothing written: {e}", file=sys.stderr)
        return 1

    for name, data in (("esd-functions.json", out_functions), ("esd-services.json", out_services),
                       ("esd-functions-hierarchy.json", hierarchy), ("esd-proclass-mappings.json", proclass),
                       ("esd-powers-and-duties.json", out_powers), ("esd-service-legislation.json", out_legislation)):
        with open(os.path.join(TAXONOMY_DIR, name), "w", encoding="utf-8") as f:
            f.write(dump_json(data))

    def count(statuses):
        return ", ".join(f"{sum(1 for s in statuses.values() if s['status'] == k)} {k.lower()}"
                         for k in sorted(STATUSES, reverse=True))
    mapped = {s for _, s in links}
    if dropped:
        print(f"[esd] dropped {len(dropped)} links to legislation not in the list")
    meta = out_legislation["metadata"]
    print(f"[esd] {len(list_ids)} functions ({count(fn_status)}); {len(svc_status)} services ({count(svc_status)}); "
          f"{len(links)} links; {len(set(svc_status) - mapped)} services under no function; "
          f"ProClass (discontinued) {len(proclass['classifications'])} codes on {len(proclass['functions'])} functions; "
          f"{len(pd_status)} powers and duties ({count(pd_status)}); {meta['links']} service-legislation links "
          f"({meta['duties']} duties, {meta['powers']} powers) across {meta['services']} services")
    return 0


if __name__ == "__main__":
    sys.exit(main())
