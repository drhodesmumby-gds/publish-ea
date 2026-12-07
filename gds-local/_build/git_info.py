"""Batched git date queries for the preview directory.

All paths in and out are relative to ``repo_dir`` (normally ``gds-local/``)
with ``/`` separators. If git is unavailable, every query returns
None/False/empty. Nothing here reads the wall clock: ``build_time`` is passed
in and stands for "staged, so it will be in the commit being made".
"""
import os
import subprocess


def _git(repo_dir, *args):
    try:
        result = subprocess.run(["git", *args], cwd=repo_dir, capture_output=True,
                                text=True, encoding="utf-8", check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return result.stdout


def _parse_name_status(lines):
    """Yield (status_letter, old_path_or_None, path) from --name-status lines."""
    for line in lines:
        parts = line.split("\t")
        if len(parts) < 2 or not parts[0]:
            continue
        status = parts[0][0]
        if status in "RC" and len(parts) >= 3:
            yield status, parts[1], parts[2]
        else:
            yield status, None, parts[1]


class GitInfo:
    def __init__(self, repo_dir, build_time):
        self.repo_dir = repo_dir
        self.build_time = build_time
        self.unstaged = set()
        self._tracked = set()
        self._staged = set()
        self._commits = []      # (seq, ts, frozenset of paths), newest first; seq 0 = oldest
        self._names = {}        # path -> [(historical name, seq bound or None)]; see _matches
        self._last = {}         # path -> ts of latest commit touching it
        self._created = {}      # path -> ts of creation, following renames

    @classmethod
    def load(cls, repo_dir, build_time):
        info = cls(repo_dir, build_time)
        log = _git(repo_dir, "log", "--relative", "-M", "--format=%x00%ct",
                   "--name-status", "--", ".")
        if log is None:
            return info
        staged = _git(repo_dir, "diff", "--cached", "--relative", "-M",
                      "--name-status", "--", ".") or ""
        dirty = _git(repo_dir, "ls-files", "--modified", "--others",
                     "--exclude-standard") or ""
        tracked = _git(repo_dir, "ls-files") or ""

        entries = []  # (ts, [(status, old, path)]) newest first
        for chunk in log.split("\x00"):
            if not chunk.strip():
                continue
            head, _, body = chunk.partition("\n")
            changes = list(_parse_name_status(body.splitlines()))
            entries.append((int(head), changes))
        for i, (ts, changes) in enumerate(entries):
            paths = frozenset(p for _, _, p in changes)
            info._commits.append((len(entries) - 1 - i, ts, paths))
            for p in paths:
                info._last.setdefault(p, ts)
        for seq, (ts, changes) in enumerate(reversed(entries)):  # oldest first
            for status, old, path in changes:
                if status == "A":
                    info._created[path] = ts
                    info._names[path] = [(path, None)]
                elif status in "RC":
                    info._created[path] = info._created.get(old, ts)
                    info._names[path] = info._renamed(old, path, seq)

        for status, old, path in _parse_name_status(staged.splitlines()):
            if status == "D":
                continue
            info._staged.add(path)
            if status in "RC":
                info._created[path] = info._created.get(old, build_time)
                info._names[path] = info._renamed(old, path, len(entries))
            elif path not in info._created:
                info._created[path] = build_time

        info._tracked = {p for p in tracked.splitlines() if p}
        info.unstaged = {p for p in dirty.splitlines()
                         if p and os.path.exists(os.path.join(repo_dir, p))}
        return info

    def _renamed(self, old, new, seq):
        """Name history for ``new`` after a rename from ``old`` at commit ``seq``.

        ``old`` (and its own earlier names) only count for commits before the
        rename, so a later, unrelated file at the old path is not mixed in.
        """
        earlier = self._names.get(old, [(old, None)])
        return [(new, None)] + [(name, seq if bound is None else bound) for name, bound in earlier]

    def _matches(self, path, seq, paths):
        """Whether commit ``seq`` touched ``path`` under any name it had at the time."""
        return any(name in paths and (bound is None or seq < bound)
                   for name, bound in self._names.get(path, [(path, None)]))

    def last_commit(self, path):
        if path in self._staged:
            return self.build_time
        return self._last.get(path)

    def created(self, path):
        return self._created.get(path)

    def last_published(self, source, target):
        if source in self._staged and target in self._staged:
            return self.build_time
        for seq, ts, paths in self._commits:
            if self._matches(source, seq, paths) and self._matches(target, seq, paths):
                return ts
        return None

    def is_tracked_or_staged(self, path):
        return path in self._tracked or path in self._staged

    def mtime(self, path):
        return int(os.path.getmtime(os.path.join(self.repo_dir, path)))
