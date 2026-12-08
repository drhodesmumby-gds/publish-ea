"""Test helper: the reader-visible copy of an HTML fragment, for "copy identical" checks.

extract_copy() returns, in document order, every element id, every link href and
the visible text (whitespace collapsed). Comments are ignored. Two fragments with
equal extract_copy() say the same thing to a reader, whatever their markup.
"""
import re
from html.parser import HTMLParser

from taxonomy_render import END_MARKER, START_MARKER

_SPACE = re.compile(r"[ \t\r\n\f]+")  # ASCII whitespace only: a no-break space is copy
# A "View X detail" link paragraph, as both the old update_index_links and taxonomy_render write it
_DETAIL_LINK_P = re.compile(r'<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">'
                            r'<a href="[^"]*" class="govuk-link">View [^<]* detail&nbsp;&rarr;</a></p>')


class _CopyParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.items = []
        self.text = []

    def _flush(self):
        text = _SPACE.sub(" ", "".join(self.text)).strip()
        if text:
            self.items.append(("text", text))
        self.text = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a or tag == "a":
            self._flush()
        if "id" in a:
            self.items.append(("id", a["id"]))
        if tag == "a":
            self.items.append(("href", a.get("href") or ""))

    def handle_data(self, data):
        self.text.append(data)


def extract_copy(html_text):
    parser = _CopyParser()
    parser.feed(html_text)
    parser.close()
    parser._flush()
    return parser.items


def without_detail_links(html_text):
    """The fragment with its "View X detail" link paragraphs removed: they follow pages, not the taxonomy."""
    return _DETAIL_LINK_P.sub("", html_text)


def old_section(html_text):
    """The pre-marker taxonomy section: from '<!-- LAYER 1' to the end of the data-information layer."""
    start = html_text.index("<!-- LAYER 1")
    end = html_text.index("</section>", html_text.index('id="data-information"')) + len("</section>")
    return html_text[start:end]


def marked_section(html_text):
    start = html_text.index(START_MARKER) + len(START_MARKER)
    return html_text[start:html_text.index(END_MARKER)]


def first_difference(a, b):
    """Index and items where two copy lists first differ, for readable failures."""
    for i, (x, y) in enumerate(zip(a, b)):
        if x != y:
            return i, x, y
    if len(a) != len(b):
        n = min(len(a), len(b))
        return n, a[n] if n < len(a) else None, b[n] if n < len(b) else None
    return None
