import json
import os
import subprocess
import sys
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GDS_LOCAL = os.path.dirname(BUILD_DIR)
sys.path.insert(0, BUILD_DIR)

from seed_taxonomy import seed_from_html  # noqa: E402
from taxonomy import TAXONOMY_PATH, validate  # noqa: E402
from taxonomy_render import render_section  # noqa: E402
from tests.html_copy import (extract_copy, first_difference, marked_section, old_section,  # noqa: E402
                             without_detail_links)

# The last commit before the taxonomy JSON: its index.html is the copy baseline
BASELINE_COMMIT = "af4bccc"
# The "View X detail" links on the baseline home page
BASELINE_LINKS = {"business-areas/planning-and-development":
                  [("business-area/planning-and-development/index.html", "Planning Hub")]}


def baseline_html():
    try:
        out = subprocess.run(["git", "show", f"{BASELINE_COMMIT}:./index.html"], cwd=GDS_LOCAL,
                             capture_output=True, text=True, encoding="utf-8", check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return out.stdout


class BaselineTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.baseline = baseline_html()
        if cls.baseline is None:
            raise unittest.SkipTest(f"git or commit {BASELINE_COMMIT} not available")
        cls.seed = seed_from_html(cls.baseline)

    def assertSameCopy(self, expected, actual):
        diff = first_difference(expected, actual)
        if diff:
            self.fail(f"copy differs at item {diff[0]}: expected {diff[1]!r}, got {diff[2]!r}")


class SeedTests(BaselineTestCase):
    def test_seed_is_valid(self):
        validate(self.seed)
        self.assertEqual(self.seed["version"], "1.0.0")

    def test_seed_counts(self):
        layers = self.seed["layers"]
        self.assertEqual([l["id"] for l in layers], [
            "public-channels", "council-interfaces", "capabilities", "business-areas", "corporate-areas",
            "foundational-technology", "integration", "security", "data-information"])
        ft = layers[5]
        self.assertEqual([s["id"] for s in ft["sublayers"]],
                         ["artificial-intelligence", "devops", "enduser", "servicemanagement", "infra-hosting"])
        counts = [len(l["domains"]) if "domains" in l else sum(len(s["domains"]) for s in l["sublayers"])
                  for l in layers]
        self.assertEqual(counts, [10, 6, 9, 12, 10, 17, 7, 7, 8])
        self.assertEqual(sum(counts), 86)

    def test_seed_values(self):
        layers = {l["id"]: l for l in self.seed["layers"]}
        self.assertEqual([l["colour"] for l in self.seed["layers"]], [
            "#CC00CC", "#800080", "#000080", "#0000FF", "#696969", "#008080", "#6B6B00", "#CC0000", "#800000"])
        self.assertEqual([s["colour"] for s in layers["foundational-technology"]["sublayers"]],
                         ["#006400", "#008000", "#228B22", "#2E8B57", "#556B2F"])
        self.assertTrue(layers["public-channels"]["intro"].startswith(
            '<p>The Service Manual provides more information in <a class="govuk-link"'))
        self.assertEqual([l["id"] for l in self.seed["layers"] if "intro" in l], ["public-channels"])
        ba = {d["id"]: d for d in layers["business-areas"]["domains"]}
        self.assertEqual(ba["childrens-social-care"]["label"], "Childrens’ social care")
        self.assertNotIn("View", ba["planning-and-development"]["definition"])
        self.assertIn("email", {d["id"] for d in layers["public-channels"]["domains"]})
        self.assertIn("email", {d["id"] for d in layers["capabilities"]["domains"]})

    def test_round_trip_copy_identical(self):
        self.assertSameCopy(extract_copy(old_section(self.baseline)),
                            extract_copy(render_section(self.seed, BASELINE_LINKS)))

    def test_committed_json_matches_seed(self):
        path = os.path.join(GDS_LOCAL, TAXONOMY_PATH)
        with open(path, encoding="utf-8") as f:
            live = json.load(f)
        if live.get("version") != "1.0.0":
            self.skipTest("taxonomy has moved on from the seeded 1.0.0")
        self.assertEqual(live, self.seed)


class LiveIndexTests(BaselineTestCase):
    def test_live_index_matches_baseline(self):
        with open(os.path.join(GDS_LOCAL, TAXONOMY_PATH), encoding="utf-8") as f:
            if json.load(f).get("version") != "1.0.0":
                self.skipTest("taxonomy has moved on from the seeded 1.0.0")
        with open(os.path.join(GDS_LOCAL, "index.html"), encoding="utf-8") as f:
            live = f.read()
        # "View X detail" links follow page front matter, not the taxonomy, so they are left out
        self.assertSameCopy(extract_copy(without_detail_links(old_section(self.baseline))),
                            extract_copy(without_detail_links(marked_section(live))))

    def test_publishing_a_page_does_not_break_the_live_comparison(self):
        link = ('<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">'
                '<a href="capabilities/payments.html" class="govuk-link">View Payments detail&nbsp;&rarr;</a></p>')
        with_link = render_section(self.seed, {**BASELINE_LINKS, "capabilities/payments": [("capabilities/payments.html", "Payments")]})
        self.assertIn(link, with_link)
        self.assertSameCopy(extract_copy(without_detail_links(old_section(self.baseline))),
                            extract_copy(without_detail_links(with_link)))


if __name__ == "__main__":
    unittest.main()
