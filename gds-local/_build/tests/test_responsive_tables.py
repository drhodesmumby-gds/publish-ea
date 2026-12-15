import os
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

import responsive_tables  # noqa: E402

RESPONSIVE = "govuk-table lgam-table--responsive"


def table(head_cells, body_rows, cls=RESPONSIVE, roles=True):
    """Build a table. head_cells: header texts (HTML allowed). body_rows: lists of
    ("th", text) for a row header, or ("td", text, data_th or None[, extra_attrs])."""
    def r(role):
        return f' role="{role}"' if roles else ""

    head = "".join(f'<th scope="col"{r("columnheader")}>{h}</th>' for h in head_cells)
    rows = []
    for row in body_rows:
        cells = []
        for cell in row:
            if cell[0] == "th":
                extra = cell[2] if len(cell) > 2 else ""
                cells.append(f'<th scope="row"{r("rowheader")}{extra}>{cell[1]}</th>')
            else:
                data_th = f' data-th="{cell[2]}"' if cell[2] is not None else ""
                extra = cell[3] if len(cell) > 3 else ""
                cells.append(f'<td{r("cell")}{data_th}{extra}>{cell[1]}</td>')
        rows.append(f'<tr{r("row")}>{"".join(cells)}</tr>')
    return (f'<table class="{cls}"{r("table")}>'
            f'<thead{r("rowgroup")}><tr{r("row")}>{head}</tr></thead>'
            f'<tbody{r("rowgroup")}>{"".join(rows)}</tbody></table>')


HEAD = ["Capability", "Coverage", "Overall maturity"]
VALID = table(HEAD, [[("th", "Payments"), ("td", "High", "Coverage"), ("td", "Mature", "Overall maturity")]])
MISSING_DATA_TH = table(HEAD, [[("th", "Payments"), ("td", "High", None), ("td", "Mature", "Overall maturity")]])
MISMATCH = table(HEAD, [[("th", "Payments"), ("td", "High", "Coverage (tooling)"), ("td", "Mature", "Overall maturity")]])
ROW_HEADER_WITH_DATA_TH = table(HEAD, [[("th", "Payments", ' data-th="Capability"'),
                                        ("td", "High", "Coverage"), ("td", "Mature", "Overall maturity")]])
NO_ROLES = table(HEAD, [[("th", "Payments"), ("td", "High", "Coverage"), ("td", "Mature", "Overall maturity")]],
                 roles=False)
WITH_COLSPAN = table(HEAD, [[("th", "Payments"), ("td", "High", "Coverage", ' colspan="2"')]])
PLAIN = table(HEAD, [[("th", "Payments"), ("td", "High", None), ("td", "Mature", None)]], cls="govuk-table",
              roles=False)
NORMALISED = table(["Capability", "Coverage", "<span>Overall</span>\n   maturity"],
                   [[("th", "Payments"), ("td", "High", "Coverage"), ("td", "Mature", "Overall maturity")]])


class CheckHtmlTest(unittest.TestCase):
    def test_valid_table_has_no_warnings(self):
        self.assertEqual(responsive_tables.check_html(VALID, "p.html"), [])

    def test_missing_data_th_is_reported(self):
        w = responsive_tables.check_html(MISSING_DATA_TH, "p.html")
        self.assertEqual(len(w), 1, w)
        self.assertIn("p.html", w[0])
        self.assertIn("Coverage", w[0])

    def test_mismatched_data_th_is_reported(self):
        w = responsive_tables.check_html(MISMATCH, "p.html")
        self.assertEqual(len(w), 1, w)
        self.assertIn("Coverage (tooling)", w[0])
        self.assertIn('"Coverage"', w[0])

    def test_row_header_must_not_have_data_th(self):
        self.assertEqual(len(responsive_tables.check_html(ROW_HEADER_WITH_DATA_TH, "p.html")), 1)

    def test_missing_roles_are_reported(self):
        w = responsive_tables.check_html(NO_ROLES, "p.html")
        for role in ("table", "rowgroup", "row", "columnheader", "rowheader", "cell"):
            self.assertTrue(any(f'role="{role}"' in x for x in w), role)

    def test_colspan_is_reported(self):
        w = responsive_tables.check_html(WITH_COLSPAN, "p.html")
        self.assertTrue(any("colspan" in x for x in w), w)

    def test_non_responsive_tables_are_ignored(self):
        self.assertEqual(responsive_tables.check_html(PLAIN, "p.html"), [])

    def test_header_text_is_normalised(self):
        self.assertEqual(responsive_tables.check_html(NORMALISED, "p.html"), [])

    def test_warning_names_table_row_and_column(self):
        w = responsive_tables.check_html(PLAIN + MISMATCH, "p.html")
        self.assertEqual(len(w), 1, w)
        self.assertTrue(w[0].startswith("p.html: table 2, row 1, column 2:"), w[0])


HEATMAP = table(HEAD, [[("th", "Payments"), ("td", "High", "Coverage"), ("td", "Mature", "Overall maturity")]],
                cls=RESPONSIVE + " lgam-heatmap")


def contained(html):
    return f'<div class="lgam-table-container">{html}</div>'


class HeatmapContainerTest(unittest.TestCase):
    def test_heatmap_inside_container_has_no_warnings(self):
        self.assertEqual(responsive_tables.check_html(contained(HEATMAP), "p.html"), [])

    def test_heatmap_outside_container_is_reported(self):
        w = responsive_tables.check_html(HEATMAP, "p.html")
        self.assertEqual(len(w), 1, w)
        self.assertTrue(w[0].startswith("p.html: table 1:"), w[0])
        self.assertIn("lgam-table-container", w[0])

    def test_heatmap_after_a_closed_container_is_reported(self):
        w = responsive_tables.check_html(contained(VALID) + HEATMAP, "p.html")
        self.assertEqual(len(w), 1, w)
        self.assertTrue(w[0].startswith("p.html: table 2:"), w[0])

    def test_heatmap_in_a_nested_div_inside_the_container_is_fine(self):
        html = f'<div class="lgam-table-container"><div>{HEATMAP}</div></div>'
        self.assertEqual(responsive_tables.check_html(html, "p.html"), [])

    def test_other_responsive_tables_do_not_need_a_container(self):
        self.assertEqual(responsive_tables.check_html(VALID, "p.html"), [])


class CheckPagesTest(unittest.TestCase):
    def test_check_pages_walks_nested_folders(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.makedirs(os.path.join(tmp, "a", "b"))
            with open(os.path.join(tmp, "a", "b", "page.html"), "w", encoding="utf-8") as f:
                f.write(MISMATCH)
            with open(os.path.join(tmp, "ok.html"), "w", encoding="utf-8") as f:
                f.write(VALID)
            w = responsive_tables.check_pages(tmp)
        self.assertEqual(len(w), 1, w)
        self.assertTrue(w[0].startswith(os.path.join("a", "b", "page.html")), w[0])

    def test_real_pages_have_no_warnings(self):
        self.assertEqual(responsive_tables.check_pages(os.path.join(BUILD_DIR, "_pages")), [])


if __name__ == "__main__":
    unittest.main()
