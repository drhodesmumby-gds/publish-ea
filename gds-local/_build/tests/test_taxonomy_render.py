import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from taxonomy import TaxonomyError  # noqa: E402
from taxonomy_render import (END_MARKER, START_MARKER, detail_links, load_and_check,  # noqa: E402
                             render_section, replace_section)
from tests.test_taxonomy import minimal  # noqa: E402


class RenderSectionTests(unittest.TestCase):
    def setUp(self):
        self.html = render_section(minimal())

    def test_layer_shell(self):
        h = self.html
        self.assertIn('<section class="lgam-layer" id="l1" style="--lgam-colour: #CC00CC;">', h)
        self.assertIn('<h3 class="lgam-badge">Layer one</h3>', h)
        self.assertIn('<p class="govuk-body govuk-!-font-weight-bold">First layer.</p>', h)
        self.assertIn('Open all <span class="govuk-visually-hidden">sections in Layer one</span>', h)
        self.assertIn('<ul class="lgam-grid">', h)
        self.assertIn('<li class="lgam-item">', h)

    def test_intro_is_raw_html(self):
        d = minimal()
        intro = '<p>See <a class="govuk-link" href="x">x</a></p>'
        d["layers"][0]["intro"] = intro
        h = render_section(d)
        self.assertIn(intro, h)
        self.assertLess(h.index("First layer.</p>"), h.index(intro))
        self.assertLess(h.index(intro), h.index('lgam-show-all-button" data-module'))

    def test_sublayered_layer(self):
        h = self.html
        self.assertIn('id="ftOpenAllSubdomains"', h)
        self.assertIn('sub-domains in Layer two</span>', h)
        self.assertIn('<details class="lgam-subdomain" id="s1" data-module="govuk-details" '
                      'style="--lgam-colour: #006400;">', h)
        self.assertIn('<span class="lgam-subdomain__arrow"></span><strong class="lgam-badge">S label</strong>'
                      '<span class="lgam-subdomain__title">S label</span>', h)
        self.assertIn('<p class="govuk-body">A sublayer.</p>', h)
        self.assertIn('lgam-subdomain__open-all', h)
        self.assertIn('sections in S label</span>', h)
        self.assertIn('<ul class="lgam-subdomain__grid">', h)
        self.assertIn('<li class="lgam-subdomain__card">', h)
        self.assertEqual(h.count('id="ftOpenAllSubdomains"'), 1)

    def test_domain_body(self):
        self.assertRegex(self.html, r'<span class="govuk-details__summary-text">Email</span></summary>\s*'
                                    r'<div class="govuk-details__text">\s*'
                                    r'<p class="govuk-body govuk-!-margin-bottom-0">Messages\.</p>\s*</div>')

    def test_detail_link(self):
        h = render_section(minimal(), {"l1/email": [("business-area/x/index.html", "Planning Hub")]})
        self.assertRegex(h, r'Messages\.</p>\s*<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">'
                            r'<a href="business-area/x/index\.html" class="govuk-link">'
                            r'View Planning Hub detail&nbsp;&rarr;</a></p>')
        # the link is scoped to l1/email, not the other "email"
        self.assertEqual(h.count("View Planning Hub detail"), 1)
        self.assertLess(h.index("View Planning Hub detail"), h.index('id="l2"'))

    def test_escaping(self):
        d = minimal()
        d["layers"][0]["domains"][0]["definition"] = "A & <B> ’"
        d["layers"][0]["domains"][0]["label"] = "Mail & post"
        h = render_section(d, {"l1/email": [('a"b.html', "T & <x>")]})
        self.assertIn("A &amp; &lt;B&gt; ’", h)
        self.assertIn(">Mail &amp; post<", h)
        self.assertIn('href="a&quot;b.html"', h)
        self.assertIn("View T &amp; &lt;x&gt; detail", h)

    def test_no_comments(self):
        self.assertNotIn("<!--", self.html)

    def test_framing(self):
        self.assertTrue(self.html.startswith("\n"))
        self.assertTrue(self.html.endswith("\n" + " " * 10))

    def test_deterministic(self):
        self.assertEqual(self.html, render_section(minimal()))


class ReplaceSectionTests(unittest.TestCase):
    PAGE = f"<p>before</p>\n          {START_MARKER}old stuff{END_MARKER}\n<p>after</p>"

    def test_replaces_between_markers(self):
        out = replace_section(self.PAGE, "NEW")
        self.assertEqual(out, f"<p>before</p>\n          {START_MARKER}NEW{END_MARKER}\n<p>after</p>")

    def test_replace_is_idempotent(self):
        once = replace_section(self.PAGE, "NEW")
        self.assertEqual(replace_section(once, "NEW"), once)

    def test_bad_markers(self):
        for page in ("no markers",
                     f"{START_MARKER} only start",
                     f"only end {END_MARKER}",
                     f"{START_MARKER}a{END_MARKER}{START_MARKER}b{END_MARKER}",
                     f"{END_MARKER} reversed {START_MARKER}"):
            with self.assertRaises(TaxonomyError):
                replace_section(page, "NEW")


def taxonomy_with_layers():
    """Two real layer anchors that share a domain label, so layer scoping matters."""
    d = minimal()
    d["layers"][0]["id"] = "public-channels"
    d["layers"][1] = {"id": "capabilities", "label": "Capabilities", "colour": "#000080",
                      "definition": "Capabilities.",
                      "domains": [{"id": "email", "label": "Email", "definition": "Sending."}]}
    return d


class DetailLinkTests(unittest.TestCase):
    def test_detail_link_is_layer_scoped(self):
        pages = [("capabilities/email.html", {"title": "Email", "status": "published"})]
        links, warnings = detail_links(pages, taxonomy_with_layers())
        self.assertEqual(links, {"capabilities/email": [("capabilities/email.html", "Email")]})
        self.assertEqual(warnings, [])

    def test_detail_link_statuses(self):
        pages = [("capabilities/a.html", {"title": "Email", "status": "draft"})]
        self.assertEqual(detail_links(pages, taxonomy_with_layers())[0], {})
        pages = [("capabilities/a.html", {"title": "Email cap", "index_title": "email",
                                          "status": "modified", "target": "capabilities/email.html"})]
        self.assertEqual(detail_links(pages, taxonomy_with_layers())[0],
                         {"capabilities/email": [("capabilities/email.html", "Email cap")]})

    def test_links_sorted_by_href(self):
        pages = [("capabilities/z.html", {"title": "Email", "status": "published"}),
                 ("capabilities/a.html", {"title": "Email", "status": "published"})]
        links = detail_links(pages, taxonomy_with_layers())[0]
        self.assertEqual([h for h, _ in links["capabilities/email"]], ["capabilities/a.html", "capabilities/z.html"])

    def test_unmatched_index_title_warns(self):
        pages = [("capabilities/x.html", {"title": "X", "index_title": "Nothing here", "status": "published"}),
                 ("capabilities/y.html", {"title": "Y only", "status": "published"}),
                 ("topics/z.html", {"title": "Email", "status": "published"})]
        links, warnings = detail_links(pages, taxonomy_with_layers())
        self.assertEqual(links, {})
        self.assertEqual(warnings, ["capabilities/x.html: index_title 'Nothing here' matches no domain in capabilities"])


class LoadAndCheckTests(unittest.TestCase):
    """The build's first step: everything it needs from the taxonomy, checked before anything is written."""

    def make_site(self, tmp, index=f"<p>a</p>{START_MARKER}x{END_MARKER}", taxonomy=None):
        import json
        os.makedirs(os.path.join(tmp, "resources"))
        if taxonomy is not False:
            with open(os.path.join(tmp, "resources", "lgam-taxonomy.json"), "w", encoding="utf-8") as f:
                json.dump(taxonomy or minimal(), f)
        if index is not None:
            with open(os.path.join(tmp, "index.html"), "w", encoding="utf-8") as f:
                f.write(index)

    def test_valid_site(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            self.make_site(tmp)
            self.assertEqual(load_and_check(tmp), minimal())

    def test_missing_index_is_a_named_error(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            self.make_site(tmp, index=None)
            with self.assertRaisesRegex(TaxonomyError, "index.html"):
                load_and_check(tmp)

    def test_broken_markers(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            self.make_site(tmp, index="<p>no markers</p>")
            with self.assertRaisesRegex(TaxonomyError, "lgam-taxonomy:start"):
                load_and_check(tmp)

    def test_missing_or_invalid_json(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            self.make_site(tmp, taxonomy=False)
            with self.assertRaisesRegex(TaxonomyError, "lgam-taxonomy.json"):
                load_and_check(tmp)
        with tempfile.TemporaryDirectory() as tmp:
            bad = minimal()
            bad["schema"] = "nope"
            self.make_site(tmp, taxonomy=bad)
            with self.assertRaisesRegex(TaxonomyError, "schema"):
                load_and_check(tmp)


if __name__ == "__main__":
    unittest.main()
