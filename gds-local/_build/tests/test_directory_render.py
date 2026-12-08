import datetime
import json
import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from directory_model import Node, PageRecord  # noqa: E402
from directory_render import render_directory, render_sidecar  # noqa: E402
from experiments import Experiment  # noqa: E402

DEC_07 = int(datetime.datetime(2026, 12, 7, 12, tzinfo=datetime.timezone.utc).timestamp())
PD = "business-area/planning-and-development/"


def rec(source, **kw):
    base = dict(title=source, status="draft", description="", caption="", preview_href=source,
                live_href=None, features=[], last_modified=None, created=None, last_published=None)
    base.update(kw)
    return PageRecord(source=source, **base)


def rec_with_source(source):
    return rec(source)


def exp(name, listed=True, status="active"):
    return Experiment(name=name, title=name.title(), status=status,
                      started=datetime.date(2026, 8, 20), updated=datetime.date(2026, 8, 21),
                      summary=f"Summary of {name}.", open="index.html", listed=listed,
                      contents=["page"], entry_href=f"../experiments/{name}/index.html",
                      readme_href=f"https://github.com/gds-dtx/publish-ea/blob/main/gds-local/experiments/{name}/README.md",
                      local_entry_href=f"../experiments/{name}/index.html",
                      local_readme_href=f"../experiments/{name}/README.md")


class FakeGit:
    def __init__(self, unstaged, mtime):
        self.unstaged = set(unstaged)
        self._mtime = mtime

    def mtime(self, path):
        return self._mtime


def fake_git(unstaged, mtime):
    return FakeGit(unstaged, mtime)


def make_tree():
    """A small hand-built tree: fresh records every call."""
    hub = Node(PD + "hub-lite", "Hub Lite", "family", "#0000FF", pages=[
        rec(PD + "hub-lite/index.html", title="Hub index", status="published",
            live_href="../business-area/planning-and-development/index.html", features=["tenders"],
            last_modified=DEC_07, created=DEC_07 - 86400 * 30, last_published=DEC_07,
            discrepancy="older-than-live", description="Lightweight hub. More detail."),
        rec(PD + "hub-lite/a.html", title="A & <B>", last_modified=DEC_07 - 86400),
        rec(PD + "hub-lite/b.html", title="B page"),
        rec(PD + "hub-lite/c.html", title="C page", caption="A caption"),
    ])
    direct = Node(PD + "_direct", "Pages Directly in Planning and Development", "direct", "#0000FF",
                  pages=[rec(PD + "component-mockups.html", title="Component mockups")])
    domain = Node(PD.rstrip("/"), "Planning and Development", "domain", "#0000FF",
                  definition="Planning things.", definition_href="../index.html#business-areas",
                  children=[hub, direct])
    layer = Node("business-area", "Business Areas", "layer", "#0000FF",
                 definition="Service domains.", definition_href="../index.html#business-areas",
                 children=[domain])
    empty = Node("security", "Security", "layer", "#CC0000")
    site = Node("site", "Site", "site", "#0b0c0c",
                pages=[rec("index.html", title="Home", status="published", live_href="../index.html")])
    return Node("all", "All content", "all", "#0b0c0c", children=[site, layer, empty])


EXPERIMENTS = [exp("a"), exp("parked-one", status="parked"), exp("old", status="archived")]


class DirectoryRenderTests(unittest.TestCase):
    def setUp(self):
        self.html = render_directory(make_tree(), list(EXPERIMENTS))

    def test_every_node_has_a_panel_and_anchor(self):
        for key in ("all", "site", "business-area", "business-area--planning-and-development",
                    "business-area--planning-and-development--hub-lite",
                    "business-area--planning-and-development--_direct", "security"):
            self.assertIn(f'id="node-{key}"', self.html)
            self.assertIn(f'href="#node-{key}"', self.html)

    def test_direct_pages_tree_label_is_short(self):
        tree = self.html.split('aria-label="Content tree"', 1)[1].split("</nav>", 1)[0]
        self.assertIn('Other Pages<span class="govuk-visually-hidden"> in Planning and Development</span>', tree)
        self.assertNotIn("Pages Directly in", tree)
        # the panel heading keeps the full label
        self.assertIn("Pages Directly in Planning and Development", self.html)

    def test_branch_columns(self):
        html = self.html
        self.assertIn("<th", html)
        for h in ("Group", "Pages", "Status", "Last modified", "Last published", "Created"):
            self.assertIn(f">{h}</th>", html)
        self.assertNotIn(">Status mix<", html)
        self.assertNotIn(">Uncommitted</th>", html)

    def test_leaf_columns(self):
        for h in ("Page", "Description"):
            self.assertIn(f">{h}</th>", self.html)

    def test_status_lines(self):
        self.assertIn("1 published", self.html)
        self.assertIn("3 draft", self.html)
        self.assertNotIn("0 modified", self.html)

    def test_leaf_row(self):
        html = self.html
        self.assertIn('data-source="business-area/planning-and-development/hub-lite/index.html"', html)
        self.assertIn("live ↗", html)
        self.assertIn(">tenders<", html)
        self.assertIn("07 Dec 2026", html)
        self.assertIn('href="../business-area/planning-and-development/index.html"', html)
        self.assertIn(">hub-lite/index.html<", html)  # path relative to the domain

    def test_variant_is_shown_on_the_row(self):
        from directory_model import PageRecord
        page = PageRecord(source=PD + "hub-testing/hub-tech.html", title="Planning and Development",
                          status="draft", description="", caption="", preview_href="x.html",
                          live_href=None, features=[], last_modified=None, created=None,
                          last_published=None, variant="Technology and architecture view")
        from directory_render import _page_row

        class C:
            def next(self):
                return 1
        row = _page_row(page, C())
        self.assertIn('<span class="lgam-dir-variant"><strong class="lgam-dir-tag lgam-dir-tag--variant">'
                      'Variant</strong> Technology and architecture view</span>', row)

    def test_variant_row_attaches_to_its_base(self):
        from directory_model import Node, PageRecord
        from directory_render import _leaf

        def rec(source, variant=""):
            return PageRecord(source=PD + "hub-testing/" + source, title="Development Management",
                              status="draft", description="", caption="", preview_href=source,
                              live_href=None, features=[], last_modified=None, created=None,
                              last_published=None, variant=variant)

        class C:
            def next(self):
                return 1
        leaf = Node(PD + "hub-testing", "Hub Testing", "family", "#0000FF",
                    pages=[rec("dm.html"), rec("dm-tech.html", "Tech view")])
        html = _leaf(leaf, C())
        self.assertEqual(html.count("lgam-dir-row--variant"), 1)
        self.assertIn('lgam-dir-row--variant" data-status="draft" data-source="' + PD + 'hub-testing/dm-tech.html"', html)
        # a variant with no base page in the folder stays an ordinary row
        lone = Node(PD + "x", "X", "family", "#0000FF", pages=[rec("only-tech.html", "Tech view")])
        self.assertNotIn("lgam-dir-row--variant", _leaf(lone, C()))
        # when every page of a title is a named variant, the first one leads and the rest attach to it
        both = Node(PD + "hub-testing", "Hub Testing", "family", "#0000FF",
                    pages=[rec("dm.html", "Full domain context"), rec("dm-tech.html", "Tech view")])
        html = _leaf(both, C())
        self.assertEqual(html.count("lgam-dir-row--variant"), 1)
        self.assertIn('lgam-dir-row--variant" data-status="draft" data-source="' + PD + 'hub-testing/dm-tech.html"', html)
        self.assertIn("Full domain context", html)

    def test_missing_dates(self):
        self.assertIn("Not yet committed", self.html)
        self.assertIn("—", self.html)

    def test_discrepancy_markup(self):
        self.assertIn("Live page changed after this working copy.", self.html)
        self.assertIn('aria-expanded="false"', self.html)
        self.assertIn('aria-controls="why-1"', self.html)
        self.assertIn('id="why-1"', self.html)

    def test_concept_panel(self):
        self.assertIn("Service domains.", self.html)
        self.assertIn('href="../index.html#business-areas"', self.html)
        self.assertIn("No definition on the LGAM home page yet.", self.html)  # security layer

    def test_tree(self):
        html = self.html
        self.assertIn('<nav class="lgam-dir-tree" aria-label="Content tree">', html)
        self.assertIn('style="--lgam-dir-colour: #0000FF"', html)
        self.assertIn("lgam-dir-tree__item--empty", html)  # security has no pages
        self.assertIn('data-node="business-area--planning-and-development--hub-lite"', html)

    def test_breadcrumb(self):
        self.assertIn("2 groups", self.html)
        self.assertIn("5 pages", self.html)

    def test_unlisted_not_in_committed(self):
        html = render_directory(make_tree(), [exp("a", listed=True), exp("secret", listed=False)])
        self.assertIn("experiments/a/", html)
        self.assertNotIn("secret", html)

    def test_archived_collapsed(self):
        self.assertRegex(self.html, r"<details[^>]*>\s*<summary[^>]*>[^<]*1 archived")
        self.assertNotRegex(self.html, r"<details[^>]*\bopen\b")

    def test_no_local_state(self):
        self.assertEqual(self.html.lower().count("uncommitted"), 0)

    def test_page_shell(self):
        html = self.html
        self.assertIn("<title>LGAM preview directory</title>", html)
        self.assertIn('<link rel="stylesheet" href="../css/application.css">', html)
        self.assertIn('href="#content"', html)
        self.assertIn('href="#experiments"', html)
        self.assertIn("All pages, whatever their status, and experiments. Each page opens as its preview copy; "
                      "published and modified pages also link to their live version. Preview copies and "
                      "experiments are not linked from the live site, but anyone with the address can open them.",
                      html)
        self.assertLess(html.index('src="directory.js"'), html.index('src="directory-local.js"'))
        self.assertLess(html.index("initAll()"), html.index('src="directory.js"'))

    def test_deterministic(self):
        self.assertEqual(self.html, render_directory(make_tree(), list(EXPERIMENTS)))

    def test_sidecar(self):
        js = render_sidecar([rec_with_source("x.html"), rec_with_source("y.html")],
                            [exp("secret", listed=False)],
                            fake_git(unstaged={"_build/_pages/x.html"}, mtime=500), 900)
        self.assertTrue(js.startswith("window.LGAM_DIRECTORY_LOCAL = "))
        data = json.loads(js.split("=", 1)[1].rstrip().rstrip(";"))
        self.assertEqual(data["generated"], 900)
        self.assertEqual(data["uncommitted"], {"x.html": 500})
        self.assertEqual(data["unlisted"][0]["name"], "secret")
        self.assertEqual(data["unlisted"][0]["started"], "2026-08-20")
        self.assertEqual(data["unlisted"][0]["readme_href"], "../experiments/secret/README.md")
        self.assertEqual(data["links"]["secret"], {"entry": "../experiments/secret/index.html",
                                                    "readme": "../experiments/secret/README.md"})

    def test_committed_readme_links_are_github(self):
        gh = "https://github.com/gds-dtx/publish-ea/blob/main/gds-local/experiments/"
        self.assertIn(f'href="{gh}', self.html)
        self.assertNotIn("README.html", self.html)
        self.assertNotIn('href="../experiments/a/README.md"', self.html)
        self.assertIn('data-experiment="', self.html)

    def test_html_escaping(self):
        self.assertIn("A &amp; &lt;B&gt;", self.html)
        self.assertNotIn("A & <B>", self.html)


if __name__ == "__main__":
    unittest.main()
