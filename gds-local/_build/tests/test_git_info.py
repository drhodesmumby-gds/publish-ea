import os
import subprocess
import sys
import tempfile
import unittest

BUILD_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BUILD_DIR)

from git_info import GitInfo  # noqa: E402

BUILD_TIME = 9999


class GitFixture(unittest.TestCase):
    sub = ""

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.repo = os.path.realpath(self._tmp.name)
        self.work = os.path.join(self.repo, self.sub) if self.sub else self.repo
        os.makedirs(self.work, exist_ok=True)
        self.git("init", "-q")
        self.git("config", "user.email", "t@example.com")
        self.git("config", "user.name", "T")
        self.git("config", "commit.gpgsign", "false")
        self.git("config", "core.hooksPath", os.devnull)

    def git(self, *args, ts=None):
        env = dict(os.environ)
        if ts is not None:
            env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = f"@{ts} +0000"
        subprocess.run(["git", *args], cwd=self.repo, env=env, check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def write(self, rel, text):
        path = os.path.join(self.work, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    def prefix(self, rel):
        return f"{self.sub}/{rel}" if self.sub else rel

    def stage(self, *rels):
        self.git("add", *[self.prefix(r) for r in rels])

    def commit(self, msg, ts):
        self.git("commit", "-q", "-m", msg, ts=ts)

    def mv(self, old, new):
        os.makedirs(os.path.dirname(os.path.join(self.work, new)) or self.work, exist_ok=True)
        self.git("mv", self.prefix(old), self.prefix(new))

    def load(self):
        return GitInfo.load(self.work, build_time=BUILD_TIME)

    def basic(self):
        self.write("a.html", "one")
        self.stage("a.html")
        self.commit("add", 1000)
        self.write("a.html", "two")
        self.stage("a.html")
        self.commit("change", 2000)


class GitInfoTests(GitFixture):
    def test_last_commit_and_created(self):
        self.basic()
        g = self.load()
        self.assertEqual(g.last_commit("a.html"), 2000)
        self.assertEqual(g.created("a.html"), 1000)
        self.assertTrue(g.is_tracked_or_staged("a.html"))

    def test_created_follows_rename(self):
        self.write("old/p.html", "page content that is long enough to detect")
        self.stage("old/p.html")
        self.commit("add", 1000)
        self.mv("old/p.html", "new/p.html")
        self.commit("move", 3000)
        g = self.load()
        self.assertEqual(g.created("new/p.html"), 1000)
        self.assertEqual(g.last_commit("new/p.html"), 3000)

    def test_staged_rename_keeps_created(self):
        self.write("old/q.html", "page content that is long enough to detect")
        self.stage("old/q.html")
        self.commit("add", 1000)
        self.mv("old/q.html", "new/q.html")
        g = self.load()
        self.assertEqual(g.created("new/q.html"), 1000)
        self.assertEqual(g.last_commit("new/q.html"), BUILD_TIME)

    def test_staged_new_file_created_is_build_time(self):
        self.basic()
        self.write("n.html", "n")
        self.stage("n.html")
        g = self.load()
        self.assertEqual(g.created("n.html"), BUILD_TIME)
        self.assertEqual(g.last_commit("n.html"), BUILD_TIME)
        self.assertTrue(g.is_tracked_or_staged("n.html"))

    def test_staged_counts_as_committed(self):
        self.basic()
        self.write("a.html", "three")
        self.stage("a.html")
        g = self.load()
        self.assertEqual(g.last_commit("a.html"), BUILD_TIME)
        self.assertNotIn("a.html", g.unstaged)

    def test_unstaged_edit_keeps_commit_date(self):
        self.basic()
        self.write("a.html", "three")
        g = self.load()
        self.assertEqual(g.last_commit("a.html"), 2000)
        self.assertIn("a.html", g.unstaged)

    def test_untracked_file(self):
        self.basic()
        self.write("new.html", "x")
        g = self.load()
        self.assertIsNone(g.last_commit("new.html"))
        self.assertIsNone(g.created("new.html"))
        self.assertFalse(g.is_tracked_or_staged("new.html"))
        self.assertIn("new.html", g.unstaged)

    def test_last_published_requires_both(self):
        self.write("src.html", "s1")
        self.write("live.html", "l1")
        self.stage("src.html", "live.html")
        self.commit("both", 1000)
        self.write("live.html", "l2")
        self.stage("live.html")
        self.commit("sweep", 2000)
        g = self.load()
        self.assertEqual(g.last_published("src.html", "live.html"), 1000)

    def test_last_published_staged_pair(self):
        self.write("src.html", "s1")
        self.write("live.html", "l1")
        self.stage("src.html", "live.html")
        self.commit("both", 1000)
        self.write("src.html", "s2")
        self.write("live.html", "l2")
        self.stage("src.html", "live.html")
        g = self.load()
        self.assertEqual(g.last_published("src.html", "live.html"), BUILD_TIME)

    def test_last_published_only_one_staged(self):
        self.write("src.html", "s1")
        self.write("live.html", "l1")
        self.stage("src.html", "live.html")
        self.commit("both", 1000)
        self.write("src.html", "s2")
        self.stage("src.html")
        g = self.load()
        self.assertEqual(g.last_published("src.html", "live.html"), 1000)

    def _published_then_moved(self, old, new):
        self.write(old, "source content that is long enough to detect")
        self.write("live.html", "l1")
        self.stage(old, "live.html")
        self.commit("publish", 1000)
        self.mv(old, new)

    def test_last_published_follows_committed_source_rename(self):
        self._published_then_moved("old/src.html", "new/src.html")
        self.commit("move source only", 2000)
        g = self.load()
        self.assertEqual(g.last_published("new/src.html", "live.html"), 1000)

    def test_last_published_follows_staged_source_rename(self):
        self._published_then_moved("old/src.html", "new/src.html")
        g = self.load()
        self.assertEqual(g.last_published("new/src.html", "live.html"), 1000)

    def test_last_published_follows_target_rename(self):
        self.write("src.html", "s1")
        self.write("old/live.html", "live content that is long enough to detect")
        self.stage("src.html", "old/live.html")
        self.commit("publish", 1000)
        self.mv("old/live.html", "new/live.html")
        self.commit("move live only", 2000)
        g = self.load()
        self.assertEqual(g.last_published("src.html", "new/live.html"), 1000)

    def test_last_published_old_name_does_not_count_after_rename(self):
        self._published_then_moved("old/src.html", "new/src.html")
        self.commit("move source only", 2000)
        self.write("old/src.html", "a different file reusing the old name")
        self.write("live.html", "l2")
        self.stage("old/src.html", "live.html")
        self.commit("unrelated pair", 3000)
        g = self.load()
        self.assertEqual(g.last_published("new/src.html", "live.html"), 1000)

    def test_mtime(self):
        self.basic()
        os.utime(os.path.join(self.work, "a.html"), (5555, 5555))
        self.assertEqual(self.load().mtime("a.html"), 5555)

    def test_no_git(self):
        with tempfile.TemporaryDirectory() as plain:
            g = GitInfo.load(plain, 9999)
            self.assertIsNone(g.last_commit("x"))
            self.assertIsNone(g.created("x"))
            self.assertIsNone(g.last_published("x", "y"))
            self.assertFalse(g.is_tracked_or_staged("x"))
            self.assertEqual(g.unstaged, set())


class GitInfoSubdirTests(GitFixture):
    sub = "sub"

    def test_paths_relative_to_subdirectory(self):
        self.basic()
        self.write("old/q.html", "page content that is long enough to detect")
        self.stage("old/q.html")
        self.commit("add q", 1500)
        self.mv("old/q.html", "new/q.html")
        self.write("u.html", "untracked")
        self.write("a.html", "three")
        g = self.load()
        self.assertEqual(g.last_commit("a.html"), 2000)
        self.assertEqual(g.created("a.html"), 1000)
        self.assertEqual(g.created("new/q.html"), 1500)
        self.assertTrue(g.is_tracked_or_staged("new/q.html"))
        self.assertIn("a.html", g.unstaged)
        self.assertIn("u.html", g.unstaged)


if __name__ == "__main__":
    unittest.main()
