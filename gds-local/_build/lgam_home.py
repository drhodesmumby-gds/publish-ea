"""LGAM layers and the layer and domain definitions the preview directory shows.

The definitions come from resources/lgam-taxonomy.json (home_defs_from_taxonomy).
parse_home, which reads them from a hand-authored home page, is no longer
used by the build. It is kept for the tests that prove home_defs_from_taxonomy
gives the same definitions as the old home page did; seed_taxonomy.py has its
own parser.
"""
import re
from collections import namedtuple
from dataclasses import dataclass, field
from html.parser import HTMLParser

Layer = namedtuple("Layer", "folder anchor label colour")

LAYERS = [
    Layer("public-channels", "public-channels", "Public Channels", "#CC00CC"),
    Layer("council-interfaces", "council-interfaces", "Council Interfaces", "#800080"),
    Layer("capabilities", "capabilities", "Capabilities", "#000080"),
    Layer("business-area", "business-areas", "Business Areas", "#0000FF"),
    Layer("corporate-areas", "corporate-areas", "Corporate Areas", "#696969"),
    Layer("foundational-technology", "foundational-technology", "Foundational Technology", "#008080"),
    Layer("integration", "integration", "Integration", "#6B6B00"),
    Layer("security", "security", "Security", "#CC0000"),
    Layer("data-and-information", "data-information", "Data and Information", "#800000"),
    Layer("topics", None, "Topics", "#626a6e"),
]

_ANCHORS = {layer.anchor for layer in LAYERS if layer.anchor}


def normalise_label(text):
    """Lowercase and strip punctuation differences so labels and folder names compare equal."""
    text = text.lower()
    text = re.sub("[’‘']", "", text)
    text = re.sub("[“”]", '"', text)
    text = text.replace("&", " and ")
    text = re.sub(r"[-_]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def _collapse(text):
    return re.sub(r"\s+", " ", text).strip()


# The "View X detail →" link that the generated taxonomy section adds to published domains
_DETAIL_LINK = re.compile(r"^View .+ detail\s*\u2192?$")


@dataclass
class Domain:
    label: str
    definition: str


@dataclass
class HomeDefs:
    layer_definitions: dict = field(default_factory=dict)
    domains: dict = field(default_factory=dict)
    sublayers: dict = field(default_factory=dict)


class _HomeParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.defs = HomeDefs()
        self.anchor = None          # current layer anchor
        self.section_depth = 0      # nesting of <section> inside the layer section
        self.seen_badge = False     # h3.lgam-badge seen in this layer
        self.capture = None         # (kind, [text chunks]) currently collecting
        self.details_stack = []     # "domain" | "sublayer" | "other"
        self.domain_label = None
        self.domain_text = None     # list of chunks while inside .govuk-details__text
        self.text_div_depth = 0
        self.link_text = None       # chunks of an <a> inside the domain text

    @staticmethod
    def _classes(attrs):
        return (dict(attrs).get("class") or "").split()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = self._classes(attrs)
        if tag == "section":
            if self.anchor is None:
                if a.get("id") in _ANCHORS:
                    self.anchor = a["id"]
                    self.section_depth = 1
                    self.seen_badge = False
                    self.defs.domains.setdefault(self.anchor, {})
            else:
                self.section_depth += 1
            return
        if self.anchor is None:
            return
        if tag == "h3" and "lgam-badge" in classes:
            self.seen_badge = True
        elif tag == "p" and self.seen_badge and self.domain_text is None \
                and self.anchor not in self.defs.layer_definitions and self.capture is None:
            self.capture = ("layer", [])
        elif tag == "details":
            if "govuk-details" in classes:
                self.details_stack.append("domain")
            elif "lgam-subdomain" in classes:
                self.details_stack.append("sublayer")
            else:
                self.details_stack.append("other")
        elif tag == "span" and "govuk-details__summary-text" in classes:
            self.capture = ("label", [])
        elif tag == "strong" and "lgam-badge" in classes and self.details_stack \
                and self.details_stack[-1] == "sublayer":
            self.capture = ("sublayer", [])
        elif tag == "a" and self.domain_text is not None:
            self.link_text = []
        elif tag == "div":
            if self.domain_text is not None:
                self.text_div_depth += 1
            elif "govuk-details__text" in classes:
                self.domain_text = []
                self.text_div_depth = 1

    def handle_endtag(self, tag):
        if self.anchor is None:
            return
        if tag == "section":
            self.section_depth -= 1
            if self.section_depth == 0:
                self.anchor = None
        elif tag == "p" and self.capture and self.capture[0] == "layer":
            self.defs.layer_definitions[self.anchor] = _collapse("".join(self.capture[1]))
            self.capture = None
        elif tag == "span" and self.capture and self.capture[0] == "label":
            self.domain_label = _collapse("".join(self.capture[1]))
            self.capture = None
        elif tag == "strong" and self.capture and self.capture[0] == "sublayer":
            self.defs.sublayers.setdefault(self.anchor, []).append(
                normalise_label(_collapse("".join(self.capture[1]))))
            self.capture = None
        elif tag == "a" and self.link_text is not None:
            text = "".join(self.link_text)
            if not _DETAIL_LINK.match(_collapse(text)):
                self.domain_text.append(text)
            self.link_text = None
        elif tag == "div" and self.domain_text is not None:
            self.text_div_depth -= 1
            if self.text_div_depth == 0:
                if self.domain_label:
                    self.defs.domains[self.anchor][normalise_label(self.domain_label)] = Domain(
                        self.domain_label, _collapse("".join(self.domain_text)))
                self.domain_text = None
        elif tag == "details" and self.details_stack:
            if self.details_stack.pop() == "domain":
                self.domain_label = None

    def handle_data(self, data):
        if self.capture:
            self.capture[1].append(data)
        elif self.link_text is not None:
            self.link_text.append(data)
        elif self.domain_text is not None:
            self.domain_text.append(data)


def parse_home(html_text):
    parser = _HomeParser()
    parser.feed(html_text)
    parser.close()
    return parser.defs


def home_defs_from_taxonomy(data):
    """HomeDefs from the taxonomy JSON; sublayer domains are listed under their layer."""
    defs = HomeDefs()
    for layer in data["layers"]:
        defs.layer_definitions[layer["id"]] = layer["definition"]
        domains = defs.domains.setdefault(layer["id"], {})
        for dom in layer.get("domains", []):
            domains[normalise_label(dom["label"])] = Domain(dom["label"], dom["definition"])
        for sub in layer.get("sublayers", []):
            defs.sublayers.setdefault(layer["id"], []).append(normalise_label(sub["label"]))
            for dom in sub["domains"]:
                domains[normalise_label(dom["label"])] = Domain(dom["label"], dom["definition"])
    return defs


def domain_definition(defs, anchor, folder):
    """Return the Domain whose label matches the folder name, or None."""
    return defs.domains.get(anchor, {}).get(normalise_label(folder))
