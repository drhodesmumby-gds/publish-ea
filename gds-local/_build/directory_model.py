"""Content tree model for the preview directory (layer > domain > family > page)."""
import datetime
import posixpath
import re
from dataclasses import dataclass, field

from lgam_home import LAYERS, domain_definition, normalise_label

SITE_COLOUR = "#0b0c0c"
STATUSES = ("published", "modified", "draft")

_PREFIX_VERSION = re.compile(r"^v\d+-(.+\.html)$")
_SUFFIX_VERSION = re.compile(r"^(.+)-v\d+(\.html)$")
_SENTENCE = re.compile(r"^(.*?[.!?])(?:\s|$)", re.DOTALL)
_SCRIPT_SRC = re.compile(r"<script\b[^>]*\bsrc\s*=\s*[\"']([^\"']*)[\"']", re.IGNORECASE)


@dataclass
class PageRecord:
    source: str
    title: str
    status: str
    description: str
    caption: str
    preview_href: str
    live_href: "str | None"
    features: list
    last_modified: "int | None"
    created: "int | None"
    last_published: "int | None"
    discrepancy: "str | None" = None
    variant: str = ""           # front matter `variant`, e.g. "Technology and architecture view"
    versions: list = field(default_factory=list)


@dataclass
class Node:
    key: str
    label: str
    kind: str  # all | site | layer | domain | family | direct
    colour: str
    definition: "str | None" = None
    definition_href: "str | None" = None
    children: list = field(default_factory=list)
    pages: list = field(default_factory=list)

    def is_leaf(self):
        return not self.children

    def all_pages(self):
        out = []
        for page in self.pages:
            out.append(page)
            out.extend(page.versions)
        for child in self.children:
            out.extend(child.all_pages())
        return out

    def status_counts(self):
        counts = {s: 0 for s in STATUSES}
        for page in self.all_pages():
            counts[page.status] = counts.get(page.status, 0) + 1
        return counts

    def _values(self, attr):
        return [v for v in (getattr(p, attr) for p in self.all_pages()) if v is not None]

    def last_modified(self):
        vals = self._values("last_modified")
        return max(vals) if vals else None

    def last_published(self):
        vals = self._values("last_published")
        return max(vals) if vals else None

    def created(self):
        vals = self._values("created")
        return min(vals) if vals else None

    def description(self):
        if self.kind in ("layer", "domain"):
            return self.definition or ""
        if self.kind == "family" and self.pages:
            by_name = {posixpath.basename(p.source): p for p in self.pages}
            entry = by_name.get("index.html") or by_name.get("hub.html")
            if entry is None:
                entry = by_name[sorted(by_name)[0]]
            return first_sentence(entry.description or "")
        return ""


def page_created(fm, git_created, label):
    """Created timestamp for a page: front matter `created` (YYYY-MM-DD) wins over git.

    The front matter date keeps a page's creation date true when history is
    rewritten (for example squashed). Returns (timestamp or None, warning or None).
    """
    raw = str(fm.get("created", "") or "").strip()
    if not raw:
        return git_created, None
    try:
        day = datetime.date.fromisoformat(raw)
    except ValueError:
        return git_created, f"{label}: invalid 'created' date '{raw}'; using the git date"
    return int(datetime.datetime(day.year, day.month, day.day, tzinfo=datetime.timezone.utc).timestamp()), None


def place(source):
    """Return (layer folder, domain folder, family folder) for a source path."""
    parts = source.split("/")
    folders = parts[:-1]
    if not folders:
        return (None, None, None)
    layer = folders[0]
    domain = folders[1] if len(folders) > 1 else None
    family = folders[2] if len(folders) > 2 else None
    return (layer, domain, family)


def _version_base(source):
    """Return the base source a version file belongs to, or None."""
    folder, name = posixpath.split(source)
    m = _PREFIX_VERSION.match(name)
    if m:
        base = m.group(1)
    else:
        m = _SUFFIX_VERSION.match(name)
        if not m:
            return None
        base = m.group(1) + m.group(2)
    return posixpath.join(folder, base) if folder else base


def nest_versions(pages):
    """Nest version files under their base page when it exists in the same folder."""
    by_source = {p.source: p for p in pages}
    out = []
    for page in sorted(pages, key=lambda p: p.source):
        base = _version_base(page.source)
        if base and base in by_source:
            by_source[base].versions.append(page)
        else:
            out.append(page)
    return out


def first_sentence(text):
    text = (text or "").strip()
    m = _SENTENCE.match(text)
    return m.group(1) if m else text


def detect_features(blocks, html_out):
    modules = (blocks.get("page_modules") or "").split(",")
    features = [m.strip() for m in modules if m.strip()]
    srcs = _SCRIPT_SRC.findall(html_out or "")
    if any("mermaid" in s for s in srcs):
        features.append("mermaid")
    if any("diagram-renderer.js" in s for s in srcs):
        features.append("diagram explorer")
    return list(dict.fromkeys(features))


# Words kept lower case inside a proper-cased label (GOV.UK style title case)
_SMALL_WORDS = {"a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into",
                "nor", "of", "on", "or", "per", "the", "to", "via", "vs", "with"}


def proper_case(text):
    """Title-case a group label: capitalise each word except small joining words
    (after the first), and leave words that already contain a capital (GOV.UK, API)."""
    words = text.split(" ")
    out = []
    for i, word in enumerate(words):
        if any(ch.isupper() for ch in word):
            out.append(word)
        elif i > 0 and word in _SMALL_WORDS:
            out.append(word)
        else:
            out.append(word[:1].upper() + word[1:])
    return " ".join(out)


def _folder_label(folder):
    return proper_case(folder.replace("-", " ").capitalize())


def _sorted_pages(pages):
    # A page's variants (same title, `variant` set) follow the base page
    return sorted(pages, key=lambda p: (p.title, bool(p.variant), p.variant, p.source))


def _add_direct(parent, pages):
    """Attach pages to a branch: as a trailing 'direct' group if it has children, else on the node."""
    pages = _sorted_pages(nest_versions(pages))
    if not pages:
        return
    if parent.children:
        parent.children.append(Node(f"{parent.key}/_direct", f"Pages Directly in {parent.label}",
                                    "direct", parent.colour, pages=pages))
    else:
        parent.pages = pages


def build_content_tree(records, site_pages, home):
    warnings = []
    layer_names = {layer.folder for layer in LAYERS}
    grouped = {}  # layer -> domain -> family -> [pages]
    for rec in records:
        layer, domain, family = place(rec.source)
        if layer is None:
            warnings.append(f"{rec.source} has no layer folder; not shown in the directory")
            continue
        if layer not in layer_names:
            warnings.append(f"{rec.source} is in unknown layer folder '{layer}'; not shown in the directory")
            continue
        grouped.setdefault(layer, {}).setdefault(domain, {}).setdefault(family, []).append(rec)

    root = Node("all", "All content", "all", SITE_COLOUR)
    root.children.append(Node("site", "Site", "site", SITE_COLOUR, pages=list(site_pages)))

    for layer in LAYERS:
        lnode = Node(layer.folder, layer.label, "layer", layer.colour)
        if layer.anchor:
            lnode.definition = home.layer_definitions.get(layer.anchor)
            lnode.definition_href = f"../index.html#{layer.anchor}"
        root.children.append(lnode)
        domains = grouped.get(layer.folder, {})
        for dfolder in sorted((d for d in domains if d), key=lambda d: _domain_label(home, layer, d)):
            dlabel = _domain_label(home, layer, dfolder)
            dnode = Node(f"{layer.folder}/{dfolder}", dlabel, "domain", layer.colour)
            if layer.anchor:
                dom = domain_definition(home, layer.anchor, dfolder)
                sub = normalise_label(dfolder) in home.sublayers.get(layer.anchor, [])
                if sub:
                    warnings.append(f"'{layer.folder}/{dfolder}' matches a sublayer name; "
                                    "sublayer folders are not supported yet")
                elif dom is None:
                    warnings.append(f"no home page definition for domain '{dfolder}' in {layer.folder}")
                if dom:
                    dnode.definition = dom.definition
                    dnode.definition_href = f"../index.html#{layer.anchor}"
            families = domains[dfolder]
            for ffolder in sorted((f for f in families if f), key=_folder_label):
                fnode = Node(f"{dnode.key}/{ffolder}", _folder_label(ffolder), "family", layer.colour)
                fnode.pages = _sorted_pages(nest_versions(families[ffolder]))
                dnode.children.append(fnode)
            _add_direct(dnode, families.get(None, []))
            lnode.children.append(dnode)
        _add_direct(lnode, domains.get(None, {}).get(None, []))
    return root, warnings


def _domain_label(home, layer, dfolder):
    dom = domain_definition(home, layer.anchor, dfolder) if layer.anchor else None
    return proper_case(dom.label) if dom else _folder_label(dfolder)
