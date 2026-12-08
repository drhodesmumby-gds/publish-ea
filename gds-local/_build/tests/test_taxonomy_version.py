import os
import shutil
import subprocess
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from taxonomy_version import check_version, committed_taxonomy  # noqa: E402
from tests.test_taxonomy import minimal  # noqa: E402

LOG_100 = "# Change log\n\n## 1.0.0 — 2026-12-08\n\n- First.\n"


class CheckVersionTests(unittest.TestCase):
    def test_unchanged_no_warnings(self):
        self.assertEqual(check_version(minimal(), minimal(), LOG_100), [])

    def test_content_changed_same_version(self):
        current = minimal()
        current["layers"][0]["domains"][0]["definition"] = "Reworded."
        warnings = check_version(current, minimal(), LOG_100)
        self.assertEqual(len(warnings), 1)
        self.assertIn("version", warnings[0])
        self.assertIn("unchanged", warnings[0])

    def test_version_bumped_with_changelog_is_clean(self):
        current = minimal()
        current["version"] = "1.0.1"
        current["layers"][0]["domains"][0]["definition"] = "Reworded."
        self.assertEqual(check_version(current, minimal(), LOG_100 + "\n## 1.0.1 — 2026-12-09\n- Reworded.\n"), [])

    def test_removed_id_needs_major(self):
        current = minimal()
        del current["layers"][0]["domains"][1]  # l1/phone
        current["version"] = "1.1.0"
        log = LOG_100 + "\n## 1.1.0 — 2026-12-09\n## 2.0.0 — 2026-12-09\n"
        warnings = check_version(current, minimal(), log)
        self.assertEqual(len(warnings), 1)
        self.assertIn("l1/phone", warnings[0])
        self.assertIn("major", warnings[0])
        current["version"] = "2.0.0"
        self.assertEqual(check_version(current, minimal(), log), [])

    def test_version_went_down(self):
        committed = minimal()
        committed["version"] = "1.2.0"
        warnings = check_version(minimal(), committed, LOG_100)
        self.assertTrue(any("lower" in w for w in warnings))

    def test_missing_changelog_heading(self):
        current = minimal()
        current["version"] = "1.0.1"
        current["layers"][0]["domains"][0]["definition"] = "Reworded."
        warnings = check_version(current, minimal(), LOG_100)
        self.assertEqual(len(warnings), 1)
        self.assertIn("1.0.1", warnings[0])
        self.assertIn("change log", warnings[0])
        # a heading that only starts with the version text does not count
        self.assertEqual(len(check_version(current, minimal(), LOG_100 + "## 1.0.10 — x\n")), 1)

    def test_no_committed_copy(self):
        self.assertEqual(check_version(minimal(), None, LOG_100), [])
        self.assertEqual(len(check_version(minimal(), None, "# empty\n")), 1)

    def test_malformed_committed_copy_is_ignored(self):
        for committed in ({"version": "x"}, ["not", "a", "dict"], {"layers": "nope", "version": "1.0.0"}):
            self.assertEqual(check_version(minimal(), committed, LOG_100), [])

    def test_moved_between_sublayers_is_not_removal(self):
        committed = minimal()
        committed["layers"][1]["sublayers"].append(
            {"id": "s2", "label": "S two", "colour": "#008000", "definition": "Another.", "domains": [
                {"id": "web", "label": "Web", "definition": "Web."}]})
        current = minimal()
        current["layers"][1]["sublayers"].append(
            {"id": "s2", "label": "S two", "colour": "#008000", "definition": "Another.", "domains": [
                {"id": "other", "label": "Other", "definition": "Other."}]})
        current["layers"][1]["sublayers"][0]["domains"].append({"id": "web", "label": "Web", "definition": "Web."})
        committed["layers"][1]["sublayers"][1]["domains"].append(
            {"id": "other", "label": "Other", "definition": "Other."})
        current["version"] = "1.1.0"
        self.assertEqual(check_version(current, committed, LOG_100 + "## 1.1.0 — 2026-12-09\n"), [])


class CommittedTaxonomyTests(unittest.TestCase):
    def test_none_outside_a_repo(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertIsNone(committed_taxonomy(tmp))

    @unittest.skipIf(shutil.which("git") is None, "git not installed")
    def test_none_when_not_committed(self):
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["git", "init", "-q", tmp], check=True)
            self.assertIsNone(committed_taxonomy(tmp))

    @unittest.skipIf(shutil.which("git") is None, "git not installed")
    def test_reads_head_copy(self):
        here = os.path.dirname(BUILD_DIR)
        data = committed_taxonomy(here)
        self.assertIsNotNone(data)
        self.assertEqual(data["schema"], "lgam-taxonomy/0.1")


if __name__ == "__main__":
    unittest.main()
