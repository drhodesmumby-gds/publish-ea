import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from lgam_home import (LAYERS, domain_definition, home_defs_from_taxonomy, normalise_label,  # noqa: E402
                       parse_home)

INDEX = os.path.join(os.path.dirname(BUILD_DIR), "index.html")


class LgamHomeTests(unittest.TestCase):
    def test_normalise_label(self):
        self.assertEqual(normalise_label("Childrens’ social care"), "childrens social care")
        self.assertEqual(normalise_label("planning-and-development"), "planning and development")
        self.assertEqual(normalise_label("Infrastructure & Hosting"), "infrastructure and hosting")

    def test_layers_order_and_anchors(self):
        self.assertEqual([l.anchor for l in LAYERS[:9]], [
            "public-channels", "council-interfaces", "capabilities", "business-areas",
            "corporate-areas", "foundational-technology", "integration", "security", "data-information"])
        self.assertEqual(LAYERS[3].folder, "business-area")
        self.assertEqual(LAYERS[8].folder, "data-and-information")
        self.assertEqual(LAYERS[9].label, "Topics")

    def test_parse_real_home_page(self):
        with open(INDEX, encoding="utf-8") as f:
            d = parse_home(f.read())
        self.assertEqual(d.layer_definitions["public-channels"],
                         "Public channels are how service users interact with councils.")
        self.assertTrue(d.layer_definitions["business-areas"].startswith(
            "Business areas cover the specific functions"))
        self.assertEqual(domain_definition(d, "business-areas", "adult-social-care").definition,
                         "The provision of support services for adults with physical or mental health needs, and their carers.")
        self.assertIsNotNone(domain_definition(d, "business-areas", "childrens-social-care"))
        self.assertIsNotNone(domain_definition(d, "business-areas", "planning-and-development"))
        self.assertIn("artificial intelligence", d.sublayers["foundational-technology"])
        self.assertIsNone(domain_definition(d, "business-areas", "no-such-domain"))

    def test_sublayers_are_not_domains(self):
        with open(INDEX, encoding="utf-8") as f:
            d = parse_home(f.read())
        self.assertNotIn("artificial intelligence", d.domains["foundational-technology"])
        self.assertTrue(d.domains["foundational-technology"])

    def test_build_detail_link_is_not_part_of_definition(self):
        # the generated taxonomy section appends "View X detail →" to published domains
        with open(INDEX, encoding="utf-8") as f:
            d = parse_home(f.read())
        self.assertEqual(domain_definition(d, "business-areas", "planning-and-development").definition,
                         "The processing of planning applications, building control, and local spatial planning.")

    def test_ordinary_links_stay_in_definition(self):
        html = ('<section id="capabilities"><h3 class="lgam-badge">C</h3><p>Layer.</p>'
                '<details class="govuk-details"><summary><span class="govuk-details__summary-text">Forms</span></summary>'
                '<div class="govuk-details__text">Uses <a href="x.html" class="govuk-link">GOV.UK Forms</a> today.'
                '<p class="govuk-body"><a href="f.html" class="govuk-link">View Forms detail&nbsp;&rarr;</a></p>'
                '</div></details></section>')
        d = parse_home(html)
        self.assertEqual(d.domains["capabilities"]["forms"].definition, "Uses GOV.UK Forms today.")

    def test_parse_tolerates_missing_section(self):
        d = parse_home("<html><body><p>nothing</p></body></html>")
        self.assertEqual(d.layer_definitions, {})


class LayersMatchTaxonomyTests(unittest.TestCase):
    def test_layer_labels_and_colours_match_the_taxonomy(self):
        """LAYERS keeps the folder mapping; its labels and colours must not drift from the JSON."""
        from taxonomy import TAXONOMY_PATH, load_taxonomy
        data = load_taxonomy(os.path.join(os.path.dirname(BUILD_DIR), TAXONOMY_PATH))
        by_id = {layer["id"]: layer for layer in data["layers"]}
        self.assertEqual([l.anchor for l in LAYERS if l.anchor], list(by_id))
        for layer in LAYERS:
            if layer.anchor:
                self.assertEqual((layer.label, layer.colour.upper()),
                                 (by_id[layer.anchor]["label"], by_id[layer.anchor]["colour"].upper()),
                                 f"LAYERS entry for {layer.anchor} differs from lgam-taxonomy.json")


class HomeDefsFromTaxonomyTests(unittest.TestCase):
    def test_home_defs_match_parse_home(self):
        from seed_taxonomy import seed_from_html
        from tests.test_seed_taxonomy import baseline_html
        baseline = baseline_html()
        if baseline is None:
            self.skipTest("git baseline not available")
        self.assertEqual(home_defs_from_taxonomy(seed_from_html(baseline)), parse_home(baseline))


if __name__ == "__main__":
    unittest.main()
