import datetime
import os
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from experiments import STATUSES, load_experiments, parse_front_matter  # noqa: E402


def readme(**kw):
    fields = {"title": "T", "status": "active", "started": "2026-01-02",
              "updated": "2026-03-04", "summary": "S"}
    fields.update(kw)
    lines = [f"{k}: {v}" for k, v in fields.items() if v is not None]
    return "---\n" + "\n".join(lines) + "\n---\n\nBody: ignored\n"


class ExperimentsTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = os.path.join(self._tmp.name, "experiments")
        os.makedirs(self.root)

    def make(self, name, text=None):
        d = os.path.join(self.root, name)
        os.makedirs(d, exist_ok=True)
        if text is not None:
            with open(os.path.join(d, "README.md"), "w", encoding="utf-8") as f:
                f.write(text)

    def test_statuses(self):
        self.assertEqual(STATUSES, ("active", "parked", "archived"))

    def test_parse_front_matter(self):
        fm = parse_front_matter("title: T\nstatus: active   # c\nlisted: false\ncontents: [page, taxonomy JSON]\n")
        self.assertEqual(fm, {"title": "T", "status": "active", "listed": False,
                              "contents": ["page", "taxonomy JSON"]})

    def test_parse_delimited_and_quotes(self):
        fm = parse_front_matter('---\ntitle: "A # B"\nlisted: true\n---\nbody: x\n')
        self.assertEqual(fm, {"title": "A # B", "listed": True})

    def test_load_defaults(self):
        self.make("foo", readme())
        exps, warns = load_experiments(self.root)
        e = exps[0]
        self.assertEqual((e.open, e.listed, e.contents), ("index.html", True, []))
        self.assertEqual(e.entry_href, "../experiments/foo/index.html")
        self.assertEqual(e.readme_href, "https://github.com/gds-dtx/publish-ea/blob/main/gds-local/experiments/foo/README.md")
        self.assertEqual(e.local_entry_href, "../experiments/foo/index.html")
        self.assertEqual(e.local_readme_href, "../experiments/foo/README.md")
        self.assertEqual(e.started, datetime.date(2026, 1, 2))
        self.assertEqual(warns, [])

    def test_readme_only(self):
        self.make("bar", readme(open="README.md"))
        exps, _ = load_experiments(self.root)
        self.assertEqual(exps[0].entry_href, "https://github.com/gds-dtx/publish-ea/blob/main/gds-local/experiments/bar/README.md")
        self.assertEqual(exps[0].local_entry_href, "../experiments/bar/README.md")

    def test_other_open_as_is(self):
        self.make("baz", readme(open="demo/page.html"))
        exps, _ = load_experiments(self.root)
        self.assertEqual(exps[0].entry_href, "../experiments/baz/demo/page.html")

    def test_warnings(self):
        self.make("nope")
        self.make("bad", readme(status="dormant"))
        exps, warns = load_experiments(self.root)
        self.assertTrue(any("nope" in w for w in warns))
        self.assertTrue(any("bad" in w for w in warns))
        self.assertNotIn("bad", [e.name for e in exps])
        self.assertNotIn("nope", [e.name for e in exps])

    def test_missing_status_skipped(self):
        self.make("nostat", readme(status=None))
        exps, warns = load_experiments(self.root)
        self.assertEqual(exps, [])
        self.assertEqual(len(warns), 1)

    def test_missing_title_summary_and_dates(self):
        self.make("fallback", readme(title=None, summary=None, started=None, updated="31/12/2026"))
        exps, warns = load_experiments(self.root)
        e = exps[0]
        self.assertEqual((e.title, e.summary, e.started, e.updated), ("fallback", "", None, None))
        self.assertEqual(len(warns), 4)
        self.assertTrue(all("fallback" in w for w in warns))

    def test_no_front_matter(self):
        self.make("plain", "# Just prose\n\ntitle: not front matter\n")
        exps, warns = load_experiments(self.root)
        self.assertEqual(exps, [])
        self.assertTrue(any("plain" in w for w in warns))

    def test_sort_and_ignores(self):
        self.make("a", readme(title="zeta", status="archived"))
        self.make("b", readme(title="Beta", status="active"))
        self.make("c", readme(title="alpha", status="active"))
        self.make("d", readme(title="Mid", status="parked"))
        self.make(".hidden", readme())
        with open(os.path.join(self.root, "file.txt"), "w") as f:
            f.write("x")
        exps, warns = load_experiments(self.root)
        self.assertEqual([e.title for e in exps], ["alpha", "Beta", "Mid", "zeta"])
        self.assertEqual(warns, [])

    def test_listed_malformed_fails_safe(self):
        for bad in ("no", "FALSE", "yes"):
            with self.subTest(bad=bad):
                self.make("odd", readme(listed=bad))
                exps, warns = load_experiments(self.root)
                self.assertFalse(exps[0].listed)
                self.assertEqual(warns, ["experiments/odd: listed must be true or false; treating as unlisted"])

    def test_listed_false_and_contents(self):
        self.make("q", readme(listed="false", contents="[a, b]"))
        exps, warns = load_experiments(self.root)
        self.assertFalse(exps[0].listed)
        self.assertEqual(exps[0].contents, ["a", "b"])
        self.assertEqual(warns, [])

    def test_missing_dir(self):
        self.assertEqual(load_experiments(os.path.join(self._tmp.name, "absent")), ([], []))


if __name__ == "__main__":
    unittest.main()
