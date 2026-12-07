#!/usr/bin/env python3
"""Guard against testing artefacts polluting the repository.

Three checks, all warning-only (they never fail the build):

1. Preview check — called by build.py with the set of files it wrote into
   preview/. Anything else in preview/ was hand-placed or is stale output
   from a removed page, and is reported.

2. Stray check — looks for artefact-type files (screenshots, logs, traces,
   heap snapshots, browser profiles) that git *could* commit, i.e. tracked or
   untracked-but-not-ignored, outside the folders where such files are
   legitimate. Git-ignored locations such as .scratch/ are never reported.

3. Tracked local check — local-only build output (the preview directory's
   sidecar, preview/directory-local.js) must stay git-ignored; it is reported
   if it has been force-added.

Run standalone for the stray check only:

    python3 _build/check_artefacts.py

See AGENTS.md, "Testing artefacts", for where these files should live.
"""

import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
GDS_LOCAL_DIR = os.path.dirname(SCRIPT_DIR)

# File types that are almost always testing artefacts.
ARTEFACT_EXTENSIONS = (
    ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".mp4", ".webm", ".mov",
    ".log", ".har", ".heapsnapshot", ".trace", ".trace.json", ".trace.json.gz",
)

# Directory names that indicate tool output, wherever they appear.
ARTEFACT_DIR_NAMES = {
    "chrome-data", ".playwright-mcp", "test-results", "playwright-report",
}

# Folders (relative to gds-local/) where images are legitimate site assets.
ALLOWED_ASSET_DIRS = ("assets/",)

IGNORED_NAMES = {".DS_Store"}

# Build output that is local to one working copy and git-ignored (relative to gds-local/).
LOCAL_ONLY_FILES = ("preview/directory-local.js",)
MAX_LISTED = 20


def _print_group(title, paths, hint):
    print(f"\n  [artefacts] {title}: {len(paths)} file(s)")
    for p in sorted(paths)[:MAX_LISTED]:
        print(f"      {p}")
    if len(paths) > MAX_LISTED:
        print(f"      … and {len(paths) - MAX_LISTED} more")
    print(f"      {hint}")


def check_preview(preview_dir, expected):
    """Report files in preview_dir that the build did not write.

    expected: iterable of paths relative to preview_dir.
    Returns the list of unexpected relative paths.
    """
    expected = {os.path.normpath(p) for p in expected}
    unexpected = []
    for root, _, files in os.walk(preview_dir):
        for name in files:
            if name in IGNORED_NAMES:
                continue
            rel = os.path.normpath(os.path.relpath(os.path.join(root, name), preview_dir))
            if rel not in expected:
                unexpected.append(rel)
    if unexpected:
        _print_group(
            "preview/ contains files build.py did not generate",
            unexpected,
            "preview/ is build output only. Move scratch work to .scratch/<date>-<topic>/, "
            "or delete stale output from removed pages.",
        )
    return unexpected


def _committable_files(base_dir):
    """Files git could commit under base_dir: tracked + untracked-not-ignored."""
    try:
        out = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
            cwd=base_dir, capture_output=True, text=True, check=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return None
    return [p for p in out.split("\0") if p and os.path.exists(os.path.join(base_dir, p))]


def check_strays(base_dir=GDS_LOCAL_DIR):
    """Report committable artefact-type files outside legitimate asset folders."""
    files = _committable_files(base_dir)
    if files is None:
        print("\n  [artefacts] Skipped stray check (git not available).")
        return []
    strays = []
    for rel in files:
        parts = rel.split("/")
        if any(part in ARTEFACT_DIR_NAMES for part in parts[:-1]):
            strays.append(rel)
            continue
        if rel.lower().endswith(ARTEFACT_EXTENSIONS) and not rel.startswith(ALLOWED_ASSET_DIRS):
            strays.append(rel)
    if strays:
        _print_group(
            "artefact-type files that git could commit",
            strays,
            "Move them to .scratch/<date>-<topic>/ (git-ignored). If one is a genuine "
            "site asset, put it under assets/.",
        )
    return strays


def check_tracked_local(gds_local_dir=GDS_LOCAL_DIR):
    """Report local-only build output that git is tracking (it must stay ignored)."""
    try:
        out = subprocess.run(
            ["git", "ls-files", "-z", "--", *LOCAL_ONLY_FILES],
            cwd=gds_local_dir, capture_output=True, text=True, check=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return []
    tracked = sorted(p for p in out.split("\0") if p)
    for path in tracked:
        print(f"\n  [artefacts] local-only file is tracked: {path}")
        print(f"      It holds this working copy's state and must not be committed. "
              f"Run: git rm --cached {path}")
    return tracked


if __name__ == "__main__":
    found = check_strays()
    if not found:
        print("No stray artefacts found.")
    sys.exit(0)
