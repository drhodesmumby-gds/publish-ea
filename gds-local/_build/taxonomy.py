"""The canonical LGAM taxonomy: resources/lgam-taxonomy.json.

Layers, optional sublayers and domains, with frozen IDs. Other models refer to
a domain as "<layer-id>/<domain-id>"; sublayers group domains for display only
and are never part of a reference.
"""
import json
import re

from lgam_home import normalise_label

SCHEMA = "lgam-taxonomy/0.1"
TAXONOMY_PATH = "resources/lgam-taxonomy.json"  # relative to gds-local/

_ID = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
_COLOUR = re.compile(r"^#[0-9A-Fa-f]{6}$")
_VERSION = re.compile(r"^\d+\.\d+\.\d+$")


class TaxonomyError(Exception):
    """The taxonomy file is missing, unreadable or breaks the schema."""


def slugify(label):
    """Make a new ID from a label. Used only when an ID is first assigned."""
    text = re.sub("[’‘']", "", label.lower()).replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def _require_object(item, where):
    if not isinstance(item, dict):
        raise TaxonomyError(f"{where}: must be an object, not {type(item).__name__}")


def _require_text(item, key, where):
    _require_object(item, where)
    value = item.get(key)
    if not isinstance(value, str) or not value.strip():
        raise TaxonomyError(f"{where}: missing or empty '{key}'")
    return value


def _check_id(item, where):
    value = _require_text(item, "id", where)
    if not _ID.match(value):
        raise TaxonomyError(f"{where}: id '{value}' is not a lower-case slug")
    return value


def _check_colour(item, where):
    value = _require_text(item, "colour", where)
    if not _COLOUR.match(value):
        raise TaxonomyError(f"{where}: colour '{value}' is not a #RRGGBB hex")


def _check_domains(domains, where, seen, seen_labels):
    if not isinstance(domains, list) or not domains:
        raise TaxonomyError(f"{where}: 'domains' must be a non-empty list")
    for i, dom in enumerate(domains):
        dwhere = f"{where} domain {i + 1}"
        dom_id = _check_id(dom, dwhere)
        dwhere = f"{where} domain '{dom_id}'"
        if dom_id in seen:
            raise TaxonomyError(f"{where}: duplicate domain id '{dom_id}'")
        seen.add(dom_id)
        label = normalise_label(_require_text(dom, "label", dwhere))
        if label in seen_labels:
            # detail links and the preview directory find a domain by its label within a layer
            raise TaxonomyError(f"{where}: duplicate domain label '{dom['label']}'")
        seen_labels.add(label)
        _require_text(dom, "definition", dwhere)


def validate(data):
    """Raise TaxonomyError, naming the item, if `data` breaks the schema."""
    if not isinstance(data, dict):
        raise TaxonomyError("taxonomy: top level must be an object")
    if data.get("schema") != SCHEMA:
        raise TaxonomyError(f"taxonomy: schema must be '{SCHEMA}', not {data.get('schema')!r}")
    version = data.get("version")
    if not isinstance(version, str) or not _VERSION.match(version):
        raise TaxonomyError(f"taxonomy: version must be MAJOR.MINOR.PATCH, not {version!r}")
    layers = data.get("layers")
    if not isinstance(layers, list) or not layers:
        raise TaxonomyError("taxonomy: 'layers' must be a non-empty list")

    structural_ids = set()  # layer and sublayer IDs share one namespace (both are page anchors)
    sublayered = []
    for i, layer in enumerate(layers):
        layer_id = _check_id(layer, f"layer {i + 1}")
        where = f"layer '{layer_id}'"
        if layer_id in structural_ids:
            raise TaxonomyError(f"{where}: duplicate layer or sublayer id '{layer_id}'")
        structural_ids.add(layer_id)
        _require_text(layer, "label", where)
        _require_text(layer, "definition", where)
        _check_colour(layer, where)
        if "intro" in layer and (not isinstance(layer["intro"], str) or not layer["intro"].strip()):
            raise TaxonomyError(f"{where}: 'intro' must be a non-empty HTML string")

        has_domains, has_subs = "domains" in layer, "sublayers" in layer
        if has_domains and has_subs:
            raise TaxonomyError(f"{where}: has both 'domains' and 'sublayers'")
        if not has_domains and not has_subs:
            raise TaxonomyError(f"{where}: needs 'domains' or 'sublayers'")

        seen, seen_labels = set(), set()  # domain IDs and labels are unique within a layer, across its sublayers
        if has_domains:
            _check_domains(layer["domains"], where, seen, seen_labels)
            continue
        sublayered.append(layer_id)
        subs = layer["sublayers"]
        if not isinstance(subs, list) or not subs:
            raise TaxonomyError(f"{where}: 'sublayers' must be a non-empty list")
        for j, sub in enumerate(subs):
            sub_id = _check_id(sub, f"{where} sublayer {j + 1}")
            swhere = f"{where} sublayer '{sub_id}'"
            if sub_id in structural_ids:
                raise TaxonomyError(f"{swhere}: duplicate layer or sublayer id '{sub_id}'")
            structural_ids.add(sub_id)
            _require_text(sub, "label", swhere)
            _require_text(sub, "definition", swhere)
            _check_colour(sub, swhere)
            _check_domains(sub.get("domains"), swhere, seen, seen_labels)

    if len(sublayered) > 1:
        # The home page script finds the sublayer open-all button by a single ID
        raise TaxonomyError(f"taxonomy: only one layer may have sublayers, found {', '.join(sublayered)}")


def load_taxonomy(path):
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError) as exc:
        raise TaxonomyError(f"{path}: {exc}") from exc
    validate(data)
    return data


def dump_taxonomy(data):
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def iter_domains(data):
    """Yield (layer_id, sublayer dict or None, domain dict) in display order."""
    for layer in data["layers"]:
        for dom in layer.get("domains", []):
            yield layer["id"], None, dom
        for sub in layer.get("sublayers", []):
            for dom in sub["domains"]:
                yield layer["id"], sub, dom


def reference_ids(data):
    """Every layer ID, sublayer ID and "layer-id/domain-id" reference."""
    ids = set()
    for layer in data["layers"]:
        ids.add(layer["id"])
        ids.update(sub["id"] for sub in layer.get("sublayers", []))
    ids.update(f"{layer_id}/{dom['id']}" for layer_id, _, dom in iter_domains(data))
    return ids
