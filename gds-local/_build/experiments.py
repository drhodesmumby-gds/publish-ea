"""Read experiment READMEs for the preview directory."""
import datetime
import os
import re
from dataclasses import dataclass, field

GITHUB_BLOB_BASE = "https://github.com/gds-dtx/publish-ea/blob/main/gds-local/experiments/"
STATUSES = ("active", "parked", "archived")
_KEY = re.compile(r"^([A-Za-z_][\w-]*)\s*:\s*(.*)$")


@dataclass
class Experiment:
    name: str
    title: str
    status: str
    started: "datetime.date | None"
    updated: "datetime.date | None"
    summary: str
    open: str
    listed: bool
    contents: list = field(default_factory=list)
    entry_href: str = ""
    readme_href: str = ""
    local_entry_href: str = ""
    local_readme_href: str = ""


def _strip_comment(value):
    quote = None
    for i, ch in enumerate(value):
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
        elif ch == "#" and (i == 0 or value[i - 1].isspace()):
            return value[:i]
    return value


def _unquote(value):
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        return value[1:-1]
    return value


def _parse_value(raw):
    value = _strip_comment(raw).strip()
    if value.startswith("[") and value.endswith("]"):
        return [_unquote(p.strip()) for p in value[1:-1].split(",") if p.strip()]
    if value == "true":
        return True
    if value == "false":
        return False
    return _unquote(value)


def parse_front_matter(text):
    """Return the front matter dict. Accepts README text with `---` delimiters
    (body ignored) or a bare block of `key: value` lines."""
    lines = text.splitlines()
    if lines and lines[0].strip() == "---":
        block = []
        for line in lines[1:]:
            if line.strip() == "---":
                break
            block.append(line)
        else:
            return {}
    else:
        block = lines
    result = {}
    for line in block:
        m = _KEY.match(line)
        if m:
            result[m.group(1)] = _parse_value(m.group(2))
    return result


def _date(fm, key, label, warnings):
    raw = fm.get(key)
    if not raw:
        warnings.append(f"{label}: missing '{key}' date")
        return None
    try:
        return datetime.date.fromisoformat(str(raw))
    except ValueError:
        warnings.append(f"{label}: invalid '{key}' date '{raw}'")
        return None


def load_experiments(experiments_dir):
    if not os.path.isdir(experiments_dir):
        return [], []
    experiments, warnings = [], []
    for name in sorted(os.listdir(experiments_dir)):
        path = os.path.join(experiments_dir, name)
        if name.startswith(".") or not os.path.isdir(path):
            continue
        label = f"experiments/{name}"
        readme = os.path.join(path, "README.md")
        if not os.path.isfile(readme):
            warnings.append(f"{label}: no README.md")
            continue
        with open(readme, encoding="utf-8") as f:
            text = f.read()
        fm = parse_front_matter(text) if text.startswith("---") else {}
        status = fm.get("status")
        if not status:
            warnings.append(f"{label}: missing status")
            continue
        if status not in STATUSES:
            warnings.append(f"{label}: unknown status '{status}'")
            continue
        title = fm.get("title")
        if not title:
            warnings.append(f"{label}: missing title")
            title = name
        summary = fm.get("summary")
        if not summary:
            warnings.append(f"{label}: missing summary")
            summary = ""
        started = _date(fm, "started", label, warnings)
        updated = _date(fm, "updated", label, warnings)
        open_ = fm.get("open") or "index.html"
        github_readme = f"{GITHUB_BLOB_BASE}{name}/README.md"
        entry_href = github_readme if open_ == "README.md" else f"../experiments/{name}/{open_}"
        listed = fm.get("listed", True)
        if not isinstance(listed, bool):
            warnings.append(f"{label}: listed must be true or false; treating as unlisted")
            listed = False
        contents = fm.get("contents", [])
        experiments.append(Experiment(
            name=name, title=str(title), status=status, started=started,
            updated=updated, summary=str(summary), open=open_,
            listed=listed,
            contents=contents if isinstance(contents, list) else [str(contents)],
            entry_href=entry_href, readme_href=github_readme,
            local_entry_href=f"../experiments/{name}/{open_}",
            local_readme_href=f"../experiments/{name}/README.md"))
    experiments.sort(key=lambda e: (STATUSES.index(e.status), e.title.lower()))
    return experiments, warnings
