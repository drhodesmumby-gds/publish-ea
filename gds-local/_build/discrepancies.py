"""Discrepancy checks between page sources and the live (root) site."""
import os
import re

from lgam_home import LAYERS

MESSAGES = {
    "modified-identical": "Marked modified, but matches the live page.",
    "published-not-live": "Marked published, but the live file isn't committed.",
    "live-no-source": "Live page with no source file.",
    "older-than-live": "Live page changed after this working copy.",
}

_ATTR = re.compile(r"""\b(href|src)=(["'])(.*?)\2""", re.DOTALL)
_ABSOLUTE = re.compile(r"^(/|#|[a-zA-Z][a-zA-Z0-9+.-]*:)")
_PREFIX = re.compile(r"^(?:\.\.?/)+")


def _rewrite(match):
    attr, quote, value = match.groups()
    if not _ABSOLUTE.match(value):
        value = _PREFIX.sub("", value)
    return "%s=%s%s%s" % (attr, quote, value, quote)


def normalise_for_compare(html_text):
    """Strip leading ../ and ./ from relative href/src values and collapse whitespace."""
    return re.sub(r"\s+", " ", _ATTR.sub(_rewrite, html_text)).strip()


def classify(status, source, target, preview_html, live_html, git):
    """Return a MESSAGES key if the page has a discrepancy, else None."""
    if status == "published":
        if live_html is None or not git.is_tracked_or_staged(target):
            return "published-not-live"
        return None
    if status == "modified":
        if live_html is not None and normalise_for_compare(preview_html) == normalise_for_compare(live_html):
            return "modified-identical"
        live_commit = git.last_commit(target)
        source_commit = git.last_commit(source)
        if live_commit is not None and source_commit is not None and live_commit > source_commit:
            return "older-than-live"
    return None


def find_orphans(gds_local_dir, targets, hand_files):
    """Live .html files in the layer/topic folders that no source targets and are not hand files."""
    found = []
    for layer in LAYERS:
        root = os.path.join(gds_local_dir, layer.folder)
        for dirpath, _dirs, files in os.walk(root):
            for name in files:
                if name.endswith(".html"):
                    rel = os.path.relpath(os.path.join(dirpath, name), gds_local_dir)
                    found.append(rel.replace(os.sep, "/"))
    hand = set(hand_files)
    return sorted(p for p in found if p not in targets and p not in hand)
