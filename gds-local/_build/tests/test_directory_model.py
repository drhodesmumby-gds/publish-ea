import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from directory_model import (PageRecord, build_content_tree, detect_features,  # noqa: E402
                             first_sentence, nest_versions, page_created, place, proper_case)
from lgam_home import Domain, HomeDefs  # noqa: E402


def rec(source, **kw):
    base = dict(title=source, status="draft", description="", caption="", preview_href=source,
                live_href=None, features=[], last_modified=None, created=None, last_published=None)
    base.update(kw)
    return PageRecord(source=source, **base)


def site_rec(name):
    return rec(name, status="published", live_href=f"../{name}")


def node(root, key):
    stack = [root]
    while stack:
        n = stack.pop()
        if n.key == key:
            return n
        stack.extend(n.children)
    raise KeyError(key)


HOME = HomeDefs(
    layer_definitions={"business-areas": "Service domains."},
    domains={"business-areas": {"planning and development": Domain("Planning and development", "Planning.")}},
    sublayers={"foundational-technology": ["artificial intelligence"]},
)

PD = "business-area/planning-and-development/"
SAMPLE_RECORDS = [
    rec(PD + "hub-lite/index.html", description="Lightweight hub. More detail.", status="published",
        last_modified=100, created=50, last_published=300),
    rec(PD + "hub-lite/building-control.html", status="draft", last_modified=90, created=20),
    rec(PD + "component-mockups.html"),
    rec("integration/topic.html"),
]


class DirectoryModelTests(unittest.TestCase):
    def setUp(self):
        self.root, self.warnings = build_content_tree(SAMPLE_RECORDS, [site_rec("index.html")], HOME)

    def test_place(self):
        self.assertEqual(place("business-area/planning-and-development/hub-lite/index.html"),
                         ("business-area", "planning-and-development", "hub-lite"))
        self.assertEqual(place("business-area/planning-and-development/component-mockups.html"),
                         ("business-area", "planning-and-development", None))
        self.assertEqual(place("integration/topic.html"), ("integration", None, None))
        self.assertEqual(place("payments.html"), (None, None, None))

    def test_nest_versions(self):
        out = nest_versions([rec("cm/index.html"), rec("cm/v1-index.html"), rec("cm/architect.html"),
                             rec("lt/index-v2.html")])
        self.assertEqual([r.source for r in out], ["cm/architect.html", "cm/index.html", "lt/index-v2.html"])
        self.assertEqual([v.source for v in out[1].versions], ["cm/v1-index.html"])

    def test_first_sentence(self):
        self.assertEqual(first_sentence("Maps planning functions. Conceptually dense."), "Maps planning functions.")
        self.assertEqual(first_sentence("No full stop"), "No full stop")

    def test_features(self):
        self.assertEqual(
            detect_features({"page_modules": "tenders"},
                            '<script src="../js/diagram-renderer.js"></script>'
                            '<script src="https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.min.js">'),
            ["tenders", "mermaid", "diagram explorer"])
        self.assertEqual(
            detect_features({"page_modules": "mermaid"},
                            '<script src="https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.min.js">'),
            ["mermaid"])
        self.assertEqual(detect_features({"page_modules": " "}, "<p>mermaid</p>"), [])

    def test_tree_shape(self):
        root = self.root
        self.assertEqual([c.label for c in root.children][:2], ["Site", "Public Channels"])
        self.assertEqual(len(root.children), 11)
        ba = node(root, "business-area")
        pd = node(root, "business-area/planning-and-development")
        self.assertEqual(ba.definition, HOME.layer_definitions["business-areas"])
        self.assertEqual(pd.definition, "Planning.")
        self.assertEqual(pd.children[-1].kind, "direct")
        self.assertEqual(pd.children[-1].key, "business-area/planning-and-development/_direct")
        self.assertTrue(node(root, "integration").is_leaf())
        self.assertEqual(node(root, "public-channels").all_pages(), [])
        self.assertTrue(node(root, "site").is_leaf())

    def test_aggregates(self):
        fam = node(self.root, "business-area/planning-and-development/hub-lite")
        self.assertEqual(fam.status_counts(), {"published": 1, "modified": 0, "draft": 1})
        self.assertEqual(fam.last_modified(), 100)
        self.assertEqual(fam.last_published(), 300)
        self.assertEqual(fam.created(), 20)
        self.assertEqual(fam.description(), "Lightweight hub.")

    def test_unmatched_domain_warns(self):
        root, warnings = build_content_tree([rec("business-area/made-up/x.html")], [], HOME)
        self.assertIsNone(node(root, "business-area/made-up").definition)
        self.assertTrue(any("made-up" in w for w in warnings))

    def test_sublayer_folder_warns(self):
        root, warnings = build_content_tree(
            [rec("foundational-technology/artificial-intelligence/x/y.html")], [], HOME)
        self.assertTrue(any("sublayer" in w for w in warnings))

    def test_root_source_warns(self):
        root, warnings = build_content_tree([rec("payments.html")], [], HOME)
        self.assertTrue(any("payments.html" in w for w in warnings))


class VariantTests(unittest.TestCase):
    def test_base_page_sorts_before_its_variant(self):
        hub = "business-area/planning-and-development/hub-testing/"
        recs = [rec(hub + "development-management-tech.html", title="Development Management",
                    variant="Technology and architecture view"),
                rec(hub + "development-management.html", title="Development Management")]
        root, _ = build_content_tree(recs, [], HOME)
        pages = node(root, PD + "hub-testing").pages
        self.assertEqual([p.variant for p in pages], ["", "Technology and architecture view"])


class ProperCaseTests(unittest.TestCase):
    def test_proper_case(self):
        self.assertEqual(proper_case("Planning and development"), "Planning and Development")
        self.assertEqual(proper_case("Adult social care"), "Adult Social Care")
        self.assertEqual(proper_case("Standard profile e"), "Standard Profile E")
        self.assertEqual(proper_case("Pages directly in Planning and Development"),
                         "Pages Directly in Planning and Development")
        self.assertEqual(proper_case("and then"), "And Then")
        self.assertEqual(proper_case("GOV.UK forms via API"), "GOV.UK Forms via API")
        self.assertEqual(proper_case("Children's social care"), "Children's Social Care")

    def test_tree_group_labels_are_proper_case(self):
        root, _ = build_content_tree(SAMPLE_RECORDS, [], HOME)
        pd = node(root, PD.rstrip("/"))
        self.assertEqual(pd.label, "Planning and Development")
        self.assertEqual([c.label for c in pd.children],
                         ["Hub Lite", "Pages Directly in Planning and Development"])


class CreatedDateTests(unittest.TestCase):
    OCT_01 = 1790812800  # 2026-10-01T00:00:00Z

    def test_front_matter_date_overrides_git(self):
        self.assertEqual(page_created({"created": "2026-10-01"}, 1796000000, "x.html"), (self.OCT_01, None))

    def test_git_date_when_no_front_matter(self):
        self.assertEqual(page_created({}, 1796000000, "x.html"), (1796000000, None))
        self.assertEqual(page_created({"created": ""}, None, "x.html"), (None, None))

    def test_invalid_front_matter_date_warns_and_falls_back(self):
        ts, warning = page_created({"created": "1 October"}, 1796000000, "x.html")
        self.assertEqual(ts, 1796000000)
        self.assertEqual(warning, "x.html: invalid 'created' date '1 October'; using the git date")


if __name__ == "__main__":
    unittest.main()
