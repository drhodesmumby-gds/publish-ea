"""One-off: seed resources/lgam-taxonomy.json from the hand-authored home page.

    python3 _build/seed_taxonomy.py [--force]

This created taxonomy 1.0.0 from index.html as it stood before the taxonomy
section was generated. The JSON is now the source: edit it, not index.html.
The script stays for reference and for the copy round-trip test.
"""
import os
import re
import sys
from html.parser import HTMLParser

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from lgam_home import LAYERS  # noqa: E402
from taxonomy import SCHEMA, TAXONOMY_PATH, dump_taxonomy, slugify, validate  # noqa: E402

GDS_LOCAL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED_VERSION = "1.0.0"

_LAYER_COLOURS = {layer.anchor: layer.colour for layer in LAYERS if layer.anchor}
# Sublayer colours were set per ID in src/scss/components/_index.scss
_SUBLAYER_COLOURS = {
    "artificial-intelligence": "#006400",
    "devops": "#008000",
    "enduser": "#228B22",
    "servicemanagement": "#2E8B57",
    "infra-hosting": "#556B2F",
}
_SPACE = re.compile(r"[ \t\r\n\f]+")  # ASCII only, so a no-break space survives
_DETAIL_LINK = re.compile(r"^View .+ detail\s*→?$")


def _collapse(text):
    return _SPACE.sub(" ", text).strip()


class _SeedParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.layers = []
        self.layer = None         # current layer dict
        self.section_depth = 0
        self.sub = None           # current sublayer dict
        self.details = []         # stack: "domain" | "sublayer" | "other"
        self.capture = None       # (kind, chunks)
        self.domain = None        # current domain dict
        self.domain_text = None   # chunks inside .govuk-details__text
        self.div_depth = 0
        self.link_text = None

    def _container(self):
        return self.sub if self.sub is not None else self.layer

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        if tag == "section":
            if self.layer is None and a.get("id") in _LAYER_COLOURS:
                self.layer = {"id": a["id"], "label": None, "colour": _LAYER_COLOURS[a["id"]], "definition": None}
                self.section_depth = 1
                self.layers.append(self.layer)
            elif self.layer is not None:
                self.section_depth += 1
            return
        if self.layer is None:
            return
        if tag == "h3" and "lgam-badge" in classes and not self.details:
            self.capture = ("layer-label", [])
        elif tag == "p" and not self.details and self.layer["definition"] is None \
                and self.layer["label"] is not None:
            self.capture = ("layer-definition", [])
        elif tag == "details":
            if "lgam-subdomain" in classes:
                self.details.append("sublayer")
                self.sub = {"id": a["id"], "label": None, "colour": _SUBLAYER_COLOURS[a["id"]],
                            "definition": None, "domains": []}
                self.layer.setdefault("sublayers", []).append(self.sub)
            elif "govuk-details" in classes:
                self.details.append("domain")
                self.domain = {"id": None, "label": None, "definition": None}
            else:
                self.details.append("other")
        elif tag == "span" and "lgam-subdomain__title" in classes:
            self.capture = ("sub-label", [])
        elif tag == "p" and self.details == ["sublayer"] and self.sub["definition"] is None:
            self.capture = ("sub-definition", [])
        elif tag == "span" and "govuk-details__summary-text" in classes:
            self.capture = ("domain-label", [])
        elif tag == "a" and self.domain_text is not None:
            self.link_text = []
        elif tag == "div":
            if self.domain_text is not None:
                self.div_depth += 1
            elif "govuk-details__text" in classes and self.domain is not None:
                self.domain_text = []
                self.div_depth = 1

    def handle_endtag(self, tag):
        if self.layer is None:
            return
        cap = self.capture[0] if self.capture else None
        if tag == "section":
            self.section_depth -= 1
            if self.section_depth == 0:
                self.layer = None
        elif tag == "h3" and cap == "layer-label":
            self.layer["label"] = self._take()
        elif tag == "p" and cap == "layer-definition":
            self.layer["definition"] = self._take()
        elif tag == "span" and cap == "sub-label":
            self.sub["label"] = self._take()
        elif tag == "p" and cap == "sub-definition":
            self.sub["definition"] = self._take()
        elif tag == "span" and cap == "domain-label":
            self.domain["label"] = self._take()
        elif tag == "a" and self.link_text is not None:
            text = "".join(self.link_text)
            if not _DETAIL_LINK.match(_collapse(text)):
                self.domain_text.append(text)
            self.link_text = None
        elif tag == "div" and self.domain_text is not None:
            self.div_depth -= 1
            if self.div_depth == 0:
                self.domain["definition"] = _collapse("".join(self.domain_text))
                self.domain_text = None
        elif tag == "details" and self.details:
            kind = self.details.pop()
            if kind == "domain":
                self.domain["id"] = slugify(self.domain["label"])
                self._container().setdefault("domains", []).append(self.domain)
                self.domain = None
            elif kind == "sublayer":
                self.sub = None

    def _take(self):
        text = _collapse("".join(self.capture[1]))
        self.capture = None
        return text

    def handle_data(self, data):
        if self.capture:
            self.capture[1].append(data)
        elif self.link_text is not None:
            self.link_text.append(data)
        elif self.domain_text is not None:
            self.domain_text.append(data)


def _intro(html_text, layer_id):
    """Raw HTML between a layer's bold definition and its Open all button, or None."""
    m = re.search(r'<section\b[^>]*\bid="' + re.escape(layer_id) + r'"[^>]*>(.*?)</section>', html_text, re.DOTALL)
    m = m and re.search(r'govuk-!-font-weight-bold">.*?</p>(.*?)<button\b', m.group(1), re.DOTALL)
    intro = m.group(1).strip() if m else ""
    return intro or None


def seed_from_html(html_text):
    parser = _SeedParser()
    parser.feed(html_text)
    parser.close()
    layers = []
    for layer in parser.layers:
        out = {k: layer[k] for k in ("id", "label", "colour", "definition")}
        intro = _intro(html_text, layer["id"])
        if intro:
            out["intro"] = intro
        for key in ("domains", "sublayers"):
            if key in layer:
                out[key] = layer[key]
        layers.append(out)
    data = {"schema": SCHEMA, "version": SEED_VERSION, "layers": layers}
    validate(data)
    return data


def main(argv):
    path = os.path.join(GDS_LOCAL, TAXONOMY_PATH)
    if os.path.exists(path) and "--force" not in argv:
        print(f"{TAXONOMY_PATH} already exists; it is the source now. Use --force to overwrite it.")
        return 1
    with open(os.path.join(GDS_LOCAL, "index.html"), encoding="utf-8") as f:
        data = seed_from_html(f.read())
    with open(path, "w", encoding="utf-8") as f:
        f.write(dump_taxonomy(data))
    print(f"Wrote {TAXONOMY_PATH} ({data['version']})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
