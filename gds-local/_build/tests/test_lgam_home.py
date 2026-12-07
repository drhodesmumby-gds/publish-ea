import os
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from lgam_home import LAYERS, domain_definition, normalise_label, parse_home  # noqa: E402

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

    def test_parse_tolerates_missing_section(self):
        d = parse_home("<html><body><p>nothing</p></body></html>")
        self.assertEqual(d.layer_definitions, {})


if __name__ == "__main__":
    unittest.main()
