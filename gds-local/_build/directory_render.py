"""Render the preview directory page and its local-only sidecar script.

The committed page (preview/directory.html) holds commit data only. Local state
(working-copy changes, unlisted experiments) goes in the git-ignored sidecar,
and directory.js adds it to the page when the sidecar loads.
"""
import dataclasses
import datetime
import html
import json

from directory_model import STATUSES
from discrepancies import MESSAGES
from experiments import STATUSES as EXPERIMENT_STATUSES

EXPERIMENT_LABELS = {"active": "Active", "parked": "Parked", "archived": "Archived"}
NOT_COMMITTED = "Not yet committed"
NONE = "—"

INTRO = ("All pages, whatever their status, and experiments. Each page opens as its preview copy; "
         "published and modified pages also link to their live version. Preview copies and experiments "
         "are not linked from the live site, but anyone with the address can open them.")


def _e(value):
    return html.escape("" if value is None else str(value), quote=True)


def _node_id(key):
    return "node-" + key.replace("/", "--")


def _date(ts):
    return datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%d %b %Y")


def _day(value):
    return value.strftime("%d %b %Y")


def _plural(n, word):
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def _walk(node, ancestors=()):
    yield node, ancestors
    for child in node.children:
        yield from _walk(child, ancestors + (node,))


def _colour_style(colour):
    return f' style="--lgam-dir-colour: {_e(colour)}"'


# ---------------------------------------------------------------- tree

def _tree_label(node, parent):
    """Tree label. "Pages Directly in X" is shortened to "Other Pages" under X,
    with the parent named for screen readers (the panel heading keeps the full label)."""
    if node.kind == "direct" and parent is not None:
        return (f'Other Pages<span class="govuk-visually-hidden"> in {_e(parent.label)}</span>')
    return _e(node.label)


def _tree_item(node, parent=None):
    count = len(node.all_pages())
    classes = ["lgam-dir-tree__item", f"lgam-dir-tree__item--{node.kind}"]
    style = ""
    if node.kind in ("site", "layer"):
        style = _colour_style(node.colour)
        if count == 0:
            classes.append("lgam-dir-tree__item--empty")
    anchor = _node_id(node.key)
    out = [f'<li class="{" ".join(classes)}"{style}>',
           f'<a class="lgam-dir-tree__link" href="#{anchor}" data-node="{anchor[5:]}">'
           f'<span class="lgam-dir-tree__label">{_tree_label(node, parent)}</span> '
           f'<span class="lgam-dir-tree__count">{count}'
           f'<span class="govuk-visually-hidden"> {"page" if count == 1 else "pages"}</span></span></a>']
    if node.children:
        out.append('<ul class="lgam-dir-tree__list">')
        out.extend(_tree_item(child, node) for child in node.children)
        out.append("</ul>")
    out.append("</li>")
    return "\n".join(out)


def _render_tree(root):
    return ('<nav class="lgam-dir-tree" aria-label="Content tree">\n'
            '<ul class="lgam-dir-tree__list lgam-dir-tree__list--root">\n'
            f"{_tree_item(root)}\n</ul>\n</nav>")


# ---------------------------------------------------------------- panels

def _breadcrumb(node, ancestors):
    parts = []
    if node.kind == "all":
        parts.append("Content")
    else:
        parts.append(f'<a class="govuk-link" href="#{_node_id("all")}">Content</a>')
        for anc in ancestors[1:]:
            parts.append(f'<a class="govuk-link" href="#{_node_id(anc.key)}">{_e(anc.label)}</a>')
    pages = len(node.all_pages())
    meta = [_plural(len(node.children), "group")] if node.children else []
    meta.append(_plural(pages, "page"))
    trail = " › ".join(parts)
    return (f'<div class="lgam-dir-crumb">{trail} › '
            f'<h2 class="lgam-dir-crumb__current">{_e(node.label)}</h2> '
            f'<span class="lgam-dir-crumb__meta">· {" · ".join(meta)}</span></div>')


def _concept(node):
    if node.definition:
        body = f'<p class="lgam-dir-concept__text">{_e(node.definition)}</p>'
        if node.definition_href:
            body += (f'\n<p class="lgam-dir-concept__source">Source: '
                     f'<a class="govuk-link" href="{_e(node.definition_href)}">LGAM home page</a></p>')
    else:
        body = '<p class="lgam-dir-concept__text lgam-dir-muted">No definition on the LGAM home page yet.</p>'
    return f'<div class="lgam-dir-concept"{_colour_style(node.colour)}>\n{body}\n</div>'


def _th(text, extra=""):
    return f'<th scope="col" class="govuk-table__header{extra}">{text}</th>'


def _status_cell(node):
    counts = node.status_counts()
    nonzero = [(s, counts.get(s, 0)) for s in STATUSES if counts.get(s, 0)]
    if not nonzero:
        return '<td class="govuk-table__cell lgam-dir-muted">No pages</td>'
    segments = "".join(
        f'<span class="lgam-dir-bar__segment lgam-dir-bar__segment--{s}" style="flex: {counts.get(s, 0)}"></span>'
        for s in STATUSES)
    summary = ", ".join(f"{n} {s}" for s, n in nonzero)
    lines = "".join(f'<li><span class="lgam-dir-swatch lgam-dir-swatch--{s}"></span>{n} {s}</li>'
                    for s, n in nonzero)
    return ('<td class="govuk-table__cell">'
            f'<div class="lgam-dir-bar"><span class="lgam-dir-bar__track" aria-hidden="true">{segments}</span>'
            f'<span class="govuk-visually-hidden">Status bar: {summary}</span></div>'
            f'<ul class="lgam-dir-counts">{lines}</ul></td>')


def _group_dates(node):
    if not node.all_pages():
        return [NONE, NONE, NONE]
    lm, lp, cr = node.last_modified(), node.last_published(), node.created()
    return [_date(lm) if lm is not None else NOT_COMMITTED,
            _date(lp) if lp is not None else NONE,
            _date(cr) if cr is not None else NOT_COMMITTED]


def _branch_table(node):
    head = "".join(_th(h) for h in ("Group", "Pages", "Status", "Last modified", "Last published", "Created"))
    rows = []
    for child in node.children:
        desc = child.description()
        desc_html = f'<p class="lgam-dir-desc">{_e(desc)}</p>' if desc else ""
        dates = "".join(f'<td class="govuk-table__cell lgam-dir-date">{_e(d)}</td>' for d in _group_dates(child))
        rows.append(
            f'<tr class="govuk-table__row" data-group="{_node_id(child.key)[5:]}">'
            f'<td class="govuk-table__cell"><a class="govuk-link" href="#{_node_id(child.key)}">{_e(child.label)}</a>'
            f"{desc_html}</td>"
            f'<td class="govuk-table__cell govuk-table__cell--numeric">{len(child.all_pages())}</td>'
            f"{_status_cell(child)}{dates}</tr>")
    return ('<div class="lgam-dir-table-wrap">\n<table class="govuk-table lgam-dir-table lgam-dir-table--branch">\n'
            f'<thead class="govuk-table__head"><tr class="govuk-table__row">{head}</tr></thead>\n'
            '<tbody class="govuk-table__body">\n' + "\n".join(rows) + "\n</tbody>\n</table>\n</div>")


def _relative_path(source):
    parts = source.split("/")
    return "/".join(parts[min(2, len(parts) - 1):])


class _Counter:
    def __init__(self):
        self.n = 0

    def next(self):
        self.n += 1
        return self.n


def _page_row(page, counter, version=False, variant_of_base=False):
    status = page.status if page.status in STATUSES else "draft"
    features = "".join(f'<span class="lgam-dir-feature">{_e(f)}</span>' for f in page.features)
    features_html = f'<div class="lgam-dir-features">{features}</div>' if features else ""
    status_html = f'<strong class="lgam-dir-tag lgam-dir-tag--{status}">{_e(page.status)}</strong>'
    if page.status in ("published", "modified") and page.live_href:
        status_html += (f'<br><a class="govuk-link lgam-dir-live" href="{_e(page.live_href)}">live ↗'
                        f'<span class="govuk-visually-hidden">: {_e(page.title)} on the live site</span></a>')
    if page.discrepancy:
        n = counter.next()
        status_html += (
            '<div class="lgam-dir-discrepancy">'
            '<strong class="lgam-dir-tag lgam-dir-tag--discrepancy">discrepancy</strong> '
            f'<button type="button" class="lgam-dir-why" aria-expanded="false" aria-controls="why-{n}" hidden>?'
            '<span class="govuk-visually-hidden"> Why is this a discrepancy?</span></button>'
            f'<span class="lgam-dir-why__text" id="why-{n}">{_e(MESSAGES.get(page.discrepancy, ""))}</span>'
            "</div>")
    if page.description:
        desc = _e(page.description)
    elif page.caption:
        desc = f'<span class="lgam-dir-muted">{_e(page.caption)}</span>'
    else:
        desc = ""
    lm = _date(page.last_modified) if page.last_modified is not None else NOT_COMMITTED
    lp = _date(page.last_published) if page.last_published is not None else NONE
    cr = _date(page.created) if page.created is not None else NOT_COMMITTED
    row_class = "govuk-table__row"
    if version:
        row_class += " lgam-dir-row--version"
    elif variant_of_base:
        row_class += " lgam-dir-row--variant"
    variant_html = ('<span class="lgam-dir-variant"><strong class="lgam-dir-tag lgam-dir-tag--variant">'
                    f'Variant</strong> {_e(page.variant)}</span>' if page.variant else "")
    return (f'<tr class="{row_class}" data-status="{_e(page.status)}" data-source="{_e(page.source)}">'
            f'<td class="govuk-table__cell lgam-dir-page">'
            f'<a class="govuk-link" href="{_e(page.preview_href)}">{_e(page.title)}</a>'
            f'{variant_html}<span class="lgam-dir-path">{_e(_relative_path(page.source))}</span>{features_html}</td>'
            f'<td class="govuk-table__cell">{status_html}</td>'
            f'<td class="govuk-table__cell lgam-dir-date lgam-dir-date--modified">{_e(lm)}</td>'
            f'<td class="govuk-table__cell lgam-dir-date">{_e(lp)}</td>'
            f'<td class="govuk-table__cell lgam-dir-date lgam-dir-date--created">{_e(cr)}</td>'
            f'<td class="govuk-table__cell lgam-dir-desc-cell">{desc}</td></tr>')


def _filters(node):
    nid = _node_id(node.key)
    counts = node.status_counts()
    total = len(node.all_pages())
    chips = [f'<button type="button" class="lgam-dir-chip" data-filter="all" aria-pressed="true">'
             f'All <span class="lgam-dir-chip__count">{total}</span></button>']
    for s in ("draft", "modified", "published"):
        chips.append(f'<button type="button" class="lgam-dir-chip" data-filter="{s}" aria-pressed="false">'
                     f'{s.capitalize()} <span class="lgam-dir-chip__count">{counts.get(s, 0)}</span></button>')
    return (f'<div class="lgam-dir-filters" data-leaf="{nid[5:]}" hidden>'
            f'<label class="govuk-label lgam-dir-filters__label" for="filter-{nid}">Filter pages</label>'
            f'<input class="govuk-input lgam-dir-filters__input" id="filter-{nid}" type="search" '
            f'autocomplete="off" spellcheck="false">'
            f'<div class="lgam-dir-chips" role="group" aria-label="Status">{"".join(chips)}</div></div>')


def _leaf(node, counter):
    if not node.pages:
        return '<p class="govuk-body lgam-dir-muted">No pages here yet.</p>'
    head = "".join(_th(h) for h in ("Page", "Status", "Last modified", "Last published", "Created", "Description"))
    rows = []
    # Pages arrive sorted so same-titled pages sit together: the first leads, later variants attach to it
    seen = set()
    for page in node.pages:
        rows.append(_page_row(page, counter, variant_of_base=bool(page.variant) and page.title in seen))
        seen.add(page.title)
        rows.extend(_page_row(v, counter, version=True) for v in page.versions)
    return (_filters(node) + "\n"
            '<div class="lgam-dir-table-wrap">\n<table class="govuk-table lgam-dir-table lgam-dir-table--leaf">\n'
            f'<thead class="govuk-table__head"><tr class="govuk-table__row">{head}</tr></thead>\n'
            '<tbody class="govuk-table__body">\n' + "\n".join(rows) + "\n</tbody>\n</table>\n</div>")


def _panel(node, ancestors, counter):
    parts = [f'<section class="lgam-dir-panel" id="{_node_id(node.key)}">', _breadcrumb(node, ancestors)]
    if node.kind in ("layer", "domain"):
        parts.append(_concept(node))
    parts.append(_branch_table(node) if node.children else _leaf(node, counter))
    parts.append("</section>")
    return "\n".join(parts)


# ---------------------------------------------------------------- experiments

EXPERIMENT_TAG = {"active": "published", "parked": "modified", "archived": "draft"}


_EXT = '<span class="lgam-dir-ext" aria-hidden="true"> ↗</span>'


def _experiment_row(exp, row_id=None):
    status = exp.status if exp.status in EXPERIMENT_TAG else "archived"
    id_attr = f' id="{row_id}"' if row_id else ""
    dates = []
    if exp.started:
        dates.append(f"started {_day(exp.started)}")
    if exp.updated:
        dates.append(f"updated {_day(exp.updated)}")
    labels = "".join(f'<span class="lgam-dir-feature">{_e(c)}</span>' for c in exp.contents)
    labels_html = f'<div class="lgam-dir-features">{labels}</div>' if labels else ""
    entry_ext = _EXT if exp.entry_href.startswith("https://") else ""
    return (f'<tr class="govuk-table__row" data-status="{_e(exp.status)}" data-experiment="{_e(exp.name)}"{id_attr}>'
            f'<td class="govuk-table__cell"><a class="govuk-link" href="{_e(exp.entry_href)}">{_e(exp.title)}{entry_ext}</a>'
            f'<span class="lgam-dir-path">experiments/{_e(exp.name)}/</span></td>'
            f'<td class="govuk-table__cell"><strong class="lgam-dir-tag lgam-dir-tag--{EXPERIMENT_TAG[status]}">'
            f"{_e(exp.status)}</strong></td>"
            f'<td class="govuk-table__cell lgam-dir-date">{"<br>".join(_e(d) for d in dates)}</td>'
            f'<td class="govuk-table__cell">{_e(exp.summary)}{labels_html}'
            f'<a class="govuk-link lgam-dir-readme" href="{_e(exp.readme_href)}">README{_EXT}'
            f'<span class="govuk-visually-hidden"> for {_e(exp.title)}</span></a></td></tr>')


def _experiment_table(rows, tbody_attr):
    head = "".join(_th(h) for h in ("Experiment", "Status", "Dates", "Purpose"))
    return ('<div class="lgam-dir-table-wrap">\n<table class="govuk-table lgam-dir-table lgam-dir-table--experiments">\n'
            f'<thead class="govuk-table__head"><tr class="govuk-table__row">{head}</tr></thead>\n'
            f'<tbody class="govuk-table__body" {tbody_attr}>\n' + "\n".join(rows) + "\n</tbody>\n</table>\n</div>")


def _render_experiments(experiments):
    order = {s: i for i, s in enumerate(EXPERIMENT_STATUSES)}
    listed = sorted((e for e in experiments if e.listed),
                    key=lambda e: (order.get(e.status, len(order)), e.title.lower(), e.name))
    counts = {s: sum(1 for e in listed if e.status == s) for s in EXPERIMENT_STATUSES}
    current = [e for e in listed if e.status != "archived"]
    archived = [e for e in listed if e.status == "archived"]

    seen, rows = set(), []
    for e in current:
        row_id = None
        if e.status not in seen:
            seen.add(e.status)
            row_id = f"exp-{e.status}"
        rows.append(_experiment_row(e, row_id))

    def target(status):
        if status == "archived":
            return "exp-archived" if archived else "exp-all"
        return f"exp-{status}" if status in seen else "exp-all"

    items = [f'<li class="lgam-dir-tree__item lgam-dir-tree__item--status">'
             f'<a class="lgam-dir-tree__link" href="#{target(s)}" data-exp-filter="{s}">'
             f'<span class="lgam-dir-tree__label">{EXPERIMENT_LABELS[s]}</span> '
             f'<span class="lgam-dir-tree__count" data-exp-count="{s}">{counts[s]}</span></a></li>'
             for s in EXPERIMENT_STATUSES]
    tree = ('<nav class="lgam-dir-tree" aria-label="Experiments tree">\n'
            '<ul class="lgam-dir-tree__list lgam-dir-tree__list--root">\n'
            '<li class="lgam-dir-tree__item lgam-dir-tree__item--all">'
            '<a class="lgam-dir-tree__link" href="#exp-all" data-exp-filter="all">'
            '<span class="lgam-dir-tree__label">All experiments</span> '
            f'<span class="lgam-dir-tree__count" data-exp-count="all">{len(listed)}</span></a>\n'
            '<ul class="lgam-dir-tree__list">\n' + "\n".join(items) + "\n</ul>\n</li>\n</ul>\n</nav>")

    main = ['<section class="lgam-dir-experiments" id="exp-all">',
            '<h2 class="govuk-heading-m">Experiments</h2>',
            _experiment_table(rows, "data-experiments")]
    if archived:
        titles = ", ".join(e.title for e in archived)
        main.append(f'<details class="lgam-dir-archived" id="exp-archived">\n'
                    f'<summary class="lgam-dir-archived__summary">{len(archived)} archived — {_e(titles)}</summary>\n'
                    + _experiment_table([_experiment_row(e) for e in archived], "data-experiments-archived")
                    + "\n</details>")
    main.append("</section>")
    return (len(listed),
            f'<div class="lgam-dir">\n{tree}\n<div class="lgam-dir-main">\n' + "\n".join(main) + "\n</div>\n</div>")


# ---------------------------------------------------------------- page

def render_directory(content, experiments, live_base="../"):
    """Return the full preview directory page. Only listed experiments are included."""
    counter = _Counter()
    panels = "\n".join(_panel(node, anc, counter) for node, anc in _walk(content))
    exp_count, exp_html = _render_experiments(experiments)
    total = len(content.all_pages())
    return f"""<!DOCTYPE html>
<html lang="en" class="govuk-template govuk-template--rebranded">
<head>
<meta charset="utf-8">
<title>LGAM preview directory</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<link rel="stylesheet" href="../css/application.css">
</head>
<body class="govuk-template__body">
<script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>
<a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>
<div class="govuk-width-container lgam-dir-container">
<main class="govuk-main-wrapper" id="main-content">
<h1 class="govuk-heading-l">LGAM preview directory</h1>
<p class="govuk-body">{_e(INTRO)}</p>
<div class="govuk-tabs" data-module="govuk-tabs">
<h2 class="govuk-tabs__title">Contents</h2>
<ul class="govuk-tabs__list">
<li class="govuk-tabs__list-item govuk-tabs__list-item--selected"><a class="govuk-tabs__tab" href="#content">Content <span class="lgam-dir-tab-count">{total}</span></a></li>
<li class="govuk-tabs__list-item"><a class="govuk-tabs__tab" href="#experiments">Experiments <span class="lgam-dir-tab-count" data-exp-count="tab">{exp_count}</span></a></li>
</ul>
<div class="govuk-tabs__panel" id="content">
<div class="lgam-dir">
{_render_tree(content)}
<div class="lgam-dir-main">
{panels}
</div>
</div>
</div>
<div class="govuk-tabs__panel govuk-tabs__panel--hidden" id="experiments">
{exp_html}
</div>
</div>
</main>
</div>
<script src="../js/govuk-frontend.min.js"></script>
<script>window.GOVUKFrontend.initAll();</script>
<script src="directory.js"></script>
<script src="directory-local.js"></script>
</body>
</html>
"""


# ---------------------------------------------------------------- sidecar

def _iter_records(records):
    for rec in records:
        yield rec
        yield from _iter_records(rec.versions)


def _experiment_dict(exp):
    data = dataclasses.asdict(exp)
    for key, value in data.items():
        if isinstance(value, datetime.date):
            data[key] = value.isoformat()
    return data


def _local_experiment_dict(exp):
    data = _experiment_dict(exp)
    data["entry_href"] = exp.local_entry_href or exp.entry_href
    data["readme_href"] = exp.local_readme_href or exp.readme_href
    return data


def render_sidecar(records, experiments, git, generated):
    """Return the local-only sidecar script (preview/directory-local.js; git-ignored).

    `links` carries working-copy hrefs for every experiment, so local README links open
    the files on disk; the committed directory links to GitHub instead."""
    uncommitted = {}
    for rec in _iter_records(records):
        if rec.source and "_build/_pages/" + rec.source in git.unstaged:
            uncommitted[rec.source] = git.mtime("_build/_pages/" + rec.source)
    data = {
        "generated": generated,
        "uncommitted": uncommitted,
        "unlisted": [_local_experiment_dict(e) for e in experiments if not e.listed],
        "links": {e.name: {"entry": e.local_entry_href or e.entry_href,
                           "readme": e.local_readme_href or e.readme_href} for e in experiments},
    }
    return "window.LGAM_DIRECTORY_LOCAL = " + json.dumps(data, sort_keys=True, indent=1) + ";\n"
