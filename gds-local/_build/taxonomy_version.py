"""Warn when lgam-taxonomy.json changes without the version bump its change says it needs.

The version is MAJOR.MINOR.PATCH, keyed to what a change does to references:
major when a reference can break (an ID is removed), minor when something is
added or moved, patch for wording. The check compares the working JSON with its
committed copy at HEAD and with the change log. It only warns: the build goes on.
"""
import json
import re
import subprocess

from taxonomy import TAXONOMY_PATH, TaxonomyError, reference_ids, validate

CHANGELOG_PATH = "resources/lgam-taxonomy-CHANGELOG.md"  # relative to gds-local/
_HEADING = re.compile(r"^## (\d+\.\d+\.\d+)(?![\d.])", re.MULTILINE)


def _parts(version):
    return tuple(int(n) for n in version.split("."))


def _without_version(data):
    return {k: v for k, v in data.items() if k != "version"}


def check_version(current, committed, changelog_text):
    """Return warnings (no prefix) about the version of `current` against `committed` (or None)."""
    warnings = []
    version = current["version"]
    if committed is not None:
        try:
            validate(committed)
        except TaxonomyError:
            committed = None  # an unreadable committed copy cannot be compared; check the change log only
    if committed is not None:
        old = committed.get("version", "0.0.0")
        new_parts, old_parts = _parts(version), _parts(old)
        if new_parts < old_parts:
            warnings.append(f"version {version} is lower than the committed {old}")
        elif _without_version(current) != _without_version(committed) and version == old:
            warnings.append(f"the taxonomy changed but its version is unchanged at {version}; "
                            "bump it (major, minor or patch) and add a change log entry")
        removed = sorted(reference_ids(committed) - reference_ids(current))
        if removed and new_parts[0] <= old_parts[0]:
            warnings.append(f"removed {', '.join(removed)}, which can break references: "
                            f"bump the major version (committed {old}, now {version})")
    if version not in _HEADING.findall(changelog_text):
        warnings.append(f"version {version} has no '## {version}' heading in the change log ({CHANGELOG_PATH})")
    return warnings


def committed_taxonomy(repo_dir):
    """The taxonomy JSON as committed at HEAD, or None (no git, no HEAD, not committed, invalid)."""
    try:
        out = subprocess.run(["git", "show", f"HEAD:./{TAXONOMY_PATH}"], cwd=repo_dir, capture_output=True,
                             text=True, encoding="utf-8", check=True)
        return json.loads(out.stdout)
    except (OSError, subprocess.CalledProcessError, ValueError):
        return None
