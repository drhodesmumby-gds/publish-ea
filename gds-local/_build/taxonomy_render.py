"""Render the LGAM home page taxonomy section from lgam-taxonomy.json.

build.py replaces everything between START_MARKER and END_MARKER in index.html
with render_section(). The rest of index.html stays hand-authored. Colours come
from the JSON as a --lgam-colour custom property (see _index.scss).
"""
import os
from html import escape

from lgam_home import LAYERS, normalise_label
from taxonomy import TAXONOMY_PATH, TaxonomyError, iter_domains, load_taxonomy

START_MARKER = "<!-- lgam-taxonomy:start -->"
END_MARKER = "<!-- lgam-taxonomy:end -->"

# The home page script finds the sublayer open-all button by this ID
SUBLAYER_OPEN_ALL_ID = "ftOpenAllSubdomains"

_DETAIL_LINK = ('<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">'
                '<a href="{href}" class="govuk-link">View {title} detail&nbsp;&rarr;</a></p>')


def _e(text):
    return escape(text, quote=True)


def _indent(lines, spaces):
    pad = " " * spaces
    return [pad + line if line else line for line in lines]


def _domain(dom, links, card_class):
    body = [f'<p class="govuk-body govuk-!-margin-bottom-0">{_e(dom["definition"])}</p>']
    for href, title in links:
        body.append(_DETAIL_LINK.format(href=_e(href), title=_e(title)))
    return [
        f'<li class="{card_class}">',
        '  <details class="govuk-details" data-module="govuk-details">',
        '    <summary class="govuk-details__summary">'
        f'<span class="govuk-details__summary-text">{_e(dom["label"])}</span></summary>',
        '    <div class="govuk-details__text">',
        *_indent(body, 6),
        '    </div>',
        '  </details>',
        '</li>',
    ]


def _open_all(label, extra_class="", button_id="", what="sections"):
    attrs = f' id="{button_id}"' if button_id else ""
    return [
        f'<button type="button" class="govuk-button govuk-button--secondary lgam-show-all-button{extra_class}"'
        f'{attrs} data-module="govuk-button" aria-expanded="false">',
        f'  Open all <span class="govuk-visually-hidden">{what} in {_e(label)}</span>',
        '</button>',
    ]


def _grid(domains, layer_id, links, list_class, card_class):
    lines = [f'<ul class="{list_class}">']
    for dom in domains:
        lines += _indent(_domain(dom, links.get(f"{layer_id}/{dom['id']}", []), card_class), 2)
    lines.append('</ul>')
    return lines


def _sublayer(sub, layer_id, links):
    label = _e(sub["label"])
    return [
        f'<details class="lgam-subdomain" id="{sub["id"]}" data-module="govuk-details" '
        f'style="--lgam-colour: {sub["colour"]};">',
        '  <summary class="lgam-subdomain__summary"><span class="lgam-subdomain__arrow"></span>'
        f'<strong class="lgam-badge">{label}</strong><span class="lgam-subdomain__title">{label}</span></summary>',
        '  <div class="lgam-subdomain__content">',
        f'    <p class="govuk-body">{_e(sub["definition"])}</p>',
        '',
        *_indent(_open_all(sub["label"], extra_class=" lgam-subdomain__open-all"), 4),
        '',
        *_indent(_grid(sub["domains"], layer_id, links, "lgam-subdomain__grid", "lgam-subdomain__card"), 4),
        '  </div>',
        '</details>',
    ]


def _layer(layer, links):
    lines = [
        f'<section class="lgam-layer" id="{layer["id"]}" style="--lgam-colour: {layer["colour"]};">',
        f'  <h3 class="lgam-badge">{_e(layer["label"])}</h3>',
        f'  <p class="govuk-body govuk-!-font-weight-bold">{_e(layer["definition"])}</p>',
    ]
    if layer.get("intro"):
        lines.append("  " + layer["intro"].strip())  # trusted HTML, inserted as written
    lines.append("")
    if "sublayers" in layer:
        lines += _indent(_open_all(layer["label"], button_id=SUBLAYER_OPEN_ALL_ID, what="sub-domains"), 2)
        for sub in layer["sublayers"]:
            lines += [""] + _indent(_sublayer(sub, layer["id"], links), 2)
    else:
        lines += _indent(_open_all(layer["label"]), 2)
        lines += [""] + _indent(_grid(layer["domains"], layer["id"], links, "lgam-grid", "lgam-item"), 2)
    lines.append('</section>')
    return lines


def render_section(data, detail_links=None):
    """HTML for between the markers. detail_links maps "layer-id/domain-id" to [(href, title), ...]."""
    links = detail_links or {}
    blocks = ["\n".join(_indent(_layer(layer, links), 10)) for layer in data["layers"]]
    return "\n" + "\n\n".join(blocks) + "\n" + " " * 10


def detail_links(pages, data):
    """"View X detail" links for published and modified pages, as {"layer-id/domain-id": [(href, title)]}.

    A page links from the domain whose label matches its index_title (or title),
    looked up only in the layer its folder belongs to, because labels such as
    "Email" repeat across layers. Returns (links, warnings).
    """
    anchors = {layer.folder: layer.anchor for layer in LAYERS if layer.anchor}
    by_label = {}
    for layer_id, _, dom in iter_domains(data):
        by_label.setdefault(layer_id, {})[normalise_label(dom["label"])] = dom["id"]
    links, warnings = {}, []
    for filename, fm in pages:
        if fm.get("status", "draft") not in ("published", "modified"):
            continue
        title = fm.get("index_title") or fm.get("title", "")
        layer_id = anchors.get(filename.split("/", 1)[0]) if "/" in filename else None
        dom_id = by_label.get(layer_id, {}).get(normalise_label(title)) if title else None
        if dom_id is None:
            if fm.get("index_title"):
                warnings.append(f"{filename}: index_title '{fm['index_title']}' matches no domain in "
                                f"{layer_id or 'any layer'}")
            continue
        links.setdefault(f"{layer_id}/{dom_id}", []).append((fm.get("target", filename), fm.get("title", "")))
    for key in links:
        links[key].sort()
    return links, warnings


def replace_section(html, section):
    """Replace the content between the taxonomy markers; raise TaxonomyError if they are broken."""
    starts, ends = html.count(START_MARKER), html.count(END_MARKER)
    if starts != 1 or ends != 1:
        raise TaxonomyError(f"index.html: expected one '{START_MARKER}' and one '{END_MARKER}', "
                            f"found {starts} and {ends}")
    start = html.index(START_MARKER) + len(START_MARKER)
    end = html.index(END_MARKER)
    if end < start:
        raise TaxonomyError(f"index.html: '{END_MARKER}' comes before '{START_MARKER}'")
    return html[:start] + section + html[end:]


def load_and_check(root):
    """Load the taxonomy under `root` (gds-local/) and check index.html's markers, before the build writes anything.

    Raises TaxonomyError, naming the problem, for a missing or invalid JSON, a
    missing or unreadable index.html, or broken markers. Returns the taxonomy.
    """
    taxonomy = load_taxonomy(os.path.join(root, TAXONOMY_PATH))
    try:
        with open(os.path.join(root, "index.html"), encoding="utf-8") as f:
            html = f.read()
    except (OSError, ValueError) as exc:  # ValueError: not UTF-8
        raise TaxonomyError(f"index.html: cannot be read ({exc})") from exc
    replace_section(html, "")  # checks the markers only
    return taxonomy
