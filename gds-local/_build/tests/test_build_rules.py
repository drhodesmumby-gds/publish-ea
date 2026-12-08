import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GDS_LOCAL = os.path.dirname(BUILD_DIR)
sys.path.insert(0, BUILD_DIR)

import build  # noqa: E402
import check_artefacts  # noqa: E402

SIDECAR = "preview/directory-local.js"


def _git(repo, *args):
    subprocess.run(["git", *args], cwd=repo, check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


class SidecarRulesTest(unittest.TestCase):
    def test_sidecar_is_ignored(self):
        r = subprocess.run(["git", "check-ignore", "-q", SIDECAR], cwd=GDS_LOCAL)
        self.assertEqual(r.returncode, 0)

    def _tmp_repo(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        repo = os.path.realpath(tmp.name)
        _git(repo, "init", "-q")
        with open(os.path.join(repo, ".gitignore"), "w", encoding="utf-8") as f:
            f.write(SIDECAR + "\n")
        os.makedirs(os.path.join(repo, "preview"))
        with open(os.path.join(repo, SIDECAR), "w", encoding="utf-8") as f:
            f.write("window.LGAM_DIRECTORY_LOCAL = {};\n")
        return repo

    def test_check_tracked_local_reports_tracked_sidecar(self):
        repo = self._tmp_repo()
        _git(repo, "add", "-f", SIDECAR)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            result = check_artefacts.check_tracked_local(repo)
        self.assertEqual(result, [SIDECAR])
        self.assertIn("git rm --cached " + SIDECAR, out.getvalue())

    def test_check_tracked_local_ignores_untracked_sidecar(self):
        repo = self._tmp_repo()
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            result = check_artefacts.check_tracked_local(repo)
        self.assertEqual(result, [])
        self.assertEqual(out.getvalue(), "")



class ExperimentSourceTest(unittest.TestCase):
    def test_is_experiment_source(self):
        self.assertTrue(build.is_experiment_source("experiments/taxonomy-workbench/index.html"))
        self.assertFalse(build.is_experiment_source("business-area/x.html"))


class TaxonomyCheckOrderTest(unittest.TestCase):
    def test_taxonomy_is_checked_before_diagrams_are_rendered(self):
        """--render-diagrams writes SVGs, so the taxonomy check must come first in main()."""
        import inspect
        src = inspect.getsource(build.main)
        self.assertIn("load_and_check(", src)
        self.assertLess(src.index("load_and_check("), src.index("render_diagrams.py"))


if __name__ == "__main__":
    unittest.main()
