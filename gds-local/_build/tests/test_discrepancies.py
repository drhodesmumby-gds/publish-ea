import os
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from discrepancies import MESSAGES, classify, find_orphans, normalise_for_compare  # noqa: E402


class FakeGit:
    def __init__(self, commits=None, tracked=None):
        self.commits = commits or {}
        self.tracked = tracked or {}

    def last_commit(self, path):
        return self.commits.get(path)

    def is_tracked_or_staged(self, path):
        return self.tracked.get(path, True)


def fake(t=None, s=None, tracked=None):
    commits = {}
    if t is not None:
        commits["t.html"] = t
    if s is not None:
        commits["s.html"] = s
    return FakeGit(commits, tracked)


class ClassifyTests(unittest.TestCase):
    def test_messages(self):
        self.assertEqual(MESSAGES["modified-identical"], "Marked modified, but matches the live page.")
        self.assertEqual(MESSAGES["published-not-live"], "Marked published, but the live file isn't committed.")
        self.assertEqual(MESSAGES["live-no-source"], "Live page with no source file.")
        self.assertEqual(MESSAGES["older-than-live"], "Live page changed after this working copy.")

    def test_modified_identical(self):
        self.assertEqual(classify("modified", "s.html", "t.html", "<a href='../x'>", "<a href='../../x'>", fake(t=100, s=200)), "modified-identical")

    def test_published_not_live(self):
        self.assertEqual(classify("published", "s.html", "t.html", "a", "a", fake(tracked={"t.html": False})), "published-not-live")

    def test_published_no_live_html(self):
        self.assertEqual(classify("published", "s.html", "t.html", "a", None, fake()), "published-not-live")

    def test_published_staged_is_fine(self):
        self.assertIsNone(classify("published", "s.html", "t.html", "a", "a", fake(tracked={"t.html": True})))

    def test_older_than_live(self):
        self.assertEqual(classify("modified", "s.html", "t.html", "new", "old", fake(s=100, t=200)), "older-than-live")

    def test_modified_newer_than_live(self):
        self.assertIsNone(classify("modified", "s.html", "t.html", "new", "old", fake(s=200, t=100)))

    def test_modified_missing_commit(self):
        self.assertIsNone(classify("modified", "s.html", "t.html", "new", "old", fake(t=100)))

    def test_draft_never_flagged(self):
        self.assertIsNone(classify("draft", "s.html", "t.html", "a", None, fake()))


class NormaliseTests(unittest.TestCase):
    def test_strips_relative_prefixes(self):
        self.assertEqual(normalise_for_compare('<a href="../../x">'), normalise_for_compare('<a href="x">'))
        self.assertEqual(normalise_for_compare("<img src='./a.png'>"), "<img src='a.png'>")

    def test_keeps_absolute_and_anchors(self):
        for v in ["/x", "#top", "https://e.com/../a", "mailto:a@b", "data:x"]:
            s = '<a href="%s">' % v
            self.assertEqual(normalise_for_compare(s), s)

    def test_whitespace(self):
        self.assertEqual(normalise_for_compare("a \n  b\n"), "a b")


class OrphanTests(unittest.TestCase):
    def test_find_orphans(self):
        with tempfile.TemporaryDirectory() as tmp:
            for rel in ["business-area/x.html", "business-area/y.html", "business-area/sub/z.html", "assets/z.html"]:
                p = os.path.join(tmp, rel)
                os.makedirs(os.path.dirname(p), exist_ok=True)
                open(p, "w").close()
            self.assertEqual(find_orphans(tmp, {"business-area/y.html"}, ["index.html"]),
                             ["business-area/sub/z.html", "business-area/x.html"])

    def test_hand_files_excluded(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.makedirs(os.path.join(tmp, "business-area"))
            open(os.path.join(tmp, "business-area", "h.html"), "w").close()
            self.assertEqual(find_orphans(tmp, set(), ["business-area/h.html"]), [])


if __name__ == "__main__":
    unittest.main()
