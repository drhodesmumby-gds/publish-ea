"""Check responsive tables: their hand-written labels must match their headers.

A responsive table (class ``lgam-table--responsive``) stacks each row into a card on
narrow screens, labelling every value from its cell's ``data-th`` attribute. Nothing
generates those labels, so they can drift from the column headers. The check also
requires the explicit ARIA roles that keep the table's structure when the stacked
layout changes how its elements are displayed.

The contract, for every responsive table:
  - ``<table role="table">``; ``<thead>`` and ``<tbody>`` have ``role="rowgroup"``;
    every ``<tr role="row">``;
  - header-row cells are ``<th role="columnheader">``;
  - body row headers are ``<th role="rowheader">`` with no ``data-th``;
  - body cells are ``<td role="cell">`` whose ``data-th`` equals the text of the column
    header at the same position (whitespace collapsed, markup ignored);
  - no cell uses ``colspan`` or ``rowspan``.

A heatmap (class ``lgam-heatmap``) must also sit inside
``<div class="lgam-table-container">``: it stacks by the width of that container,
not the window, and has no colours without it.

Other tables are ignored. The build prints the warnings and never fails on them.
"""
import os
import re
from html.parser import HTMLParser

RESPONSIVE_CLASS = "lgam-table--responsive"
HEATMAP_CLASS = "lgam-heatmap"
CONTAINER_CLASS = "lgam-table-container"
_SPACE = re.compile(r"\s+")


def _text(parts):
    return _SPACE.sub(" ", "".join(parts)).strip()


class _Table:
    def __init__(self, number, responsive):
        self.number = number
        self.responsive = responsive
        self.section = None      # "thead" or "tbody"
        self.headers = []
        self.row = 0             # body row number, 1-based
        self.col = 0
        self.cell = None         # (tag, attrs) of the open cell
        self.cell_text = []


class _Checker(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.source = source
        self.warnings = []
        self.tables = []         # stack of open tables
        self.count = 0
        self.divs = []           # stack of open <div>s: True for a table container

    # -- helpers ---------------------------------------------------------
    def _warn(self, table, where, problem):
        self.warnings.append(f"{self.source}: table {table.number}{where}: {problem}")

    def _where(self, table):
        if table.section == "tbody":
            return f", row {table.row}, column {table.col}"
        return f", header row, column {table.col}"

    def _need_role(self, table, attrs, role, where, element):
        if attrs.get("role") != role:
            self._warn(table, where, f'<{element}> needs role="{role}"')

    # -- parser events ---------------------------------------------------
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "div":
            self.divs.append(CONTAINER_CLASS in (attrs.get("class") or "").split())
            return
        if tag == "table":
            self.count += 1
            classes = (attrs.get("class") or "").split()
            table = _Table(self.count, RESPONSIVE_CLASS in classes)
            self.tables.append(table)
            if table.responsive:
                self._need_role(table, attrs, "table", "", "table")
            if HEATMAP_CLASS in classes and not any(self.divs):
                self._warn(table, "", f'a heatmap must sit inside <div class="{CONTAINER_CLASS}">')
            return
        if not self.tables or not self.tables[-1].responsive:
            return
        table = self.tables[-1]
        if tag in ("thead", "tbody"):
            table.section = tag
            self._need_role(table, attrs, "rowgroup", "", tag)
        elif tag == "tr":
            table.col = 0
            if table.section == "tbody":
                table.row += 1
                where = f", row {table.row}"
            else:
                where = ", header row"
            self._need_role(table, attrs, "row", where, "tr")
        elif tag in ("th", "td"):
            table.col += 1
            table.cell = (tag, attrs)
            table.cell_text = []
            for span in ("colspan", "rowspan"):
                if span in attrs:
                    self._warn(table, self._where(table), f"{span} is not supported in a responsive table")

    def handle_endtag(self, tag):
        if tag == "div":
            if self.divs:
                self.divs.pop()
            return
        if not self.tables:
            return
        table = self.tables[-1]
        if tag == "table":
            self.tables.pop()
            return
        if not table.responsive or tag not in ("th", "td") or table.cell is None:
            return
        cell_tag, attrs = table.cell
        text = _text(table.cell_text)
        table.cell = None
        where = self._where(table)
        if table.section != "tbody":
            table.headers.append(text)
            self._need_role(table, attrs, "columnheader", where, cell_tag)
            return
        if cell_tag == "th":
            self._need_role(table, attrs, "rowheader", where, "th")
            if "data-th" in attrs:
                self._warn(table, where, "a row header must not have data-th")
            return
        self._need_role(table, attrs, "cell", where, "td")
        expected = table.headers[table.col - 1] if table.col <= len(table.headers) else None
        label = attrs.get("data-th")
        if label is None:
            self._warn(table, where, f'missing data-th, expected "{expected}"')
        elif expected is None:
            self._warn(table, where, f'data-th "{label}" has no column header')
        elif _text([label]) != expected:
            self._warn(table, where, f'data-th "{label}" does not match column header "{expected}"')

    def handle_data(self, data):
        if self.tables and self.tables[-1].cell is not None:
            self.tables[-1].cell_text.append(data)


def check_html(html: str, source: str) -> list[str]:
    """Warnings for every responsive table in ``html``; ``source`` prefixes each one."""
    checker = _Checker(source)
    checker.feed(html)
    checker.close()
    return checker.warnings


def check_pages(pages_dir: str) -> list[str]:
    """Warnings for every page source under ``pages_dir``, named relative to it."""
    warnings = []
    for root, dirs, files in os.walk(pages_dir):
        dirs.sort()
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            path = os.path.join(root, name)
            with open(path, encoding="utf-8") as f:
                warnings.extend(check_html(f.read(), os.path.relpath(path, pages_dir)))
    return warnings
