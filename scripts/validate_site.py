from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
HTML = SITE / "index.html"

class PortfolioParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.duplicates = set()
        self.references = []
        self.bad_external_links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                self.duplicates.add(element_id)
            self.ids.add(element_id)

        for attr in ("href", "src"):
            value = attrs.get(attr)
            if value:
                self.references.append((tag, attr, value))

        if tag == "a" and attrs.get("target") == "_blank":
            rel = set((attrs.get("rel") or "").lower().split())
            if not {"noopener", "noreferrer"}.issubset(rel):
                self.bad_external_links.append(attrs.get("href", "(missing href)"))

parser = PortfolioParser()
parser.feed(HTML.read_text(encoding="utf-8"))
parser.close()

errors = []
if parser.duplicates:
    errors.append("Duplicate HTML IDs: " + ", ".join(sorted(parser.duplicates)))

for tag, attr, value in parser.references:
    parsed = urlparse(value)
    if value.startswith("#"):
        target = value[1:]
        if target and target not in parser.ids:
            errors.append(f"Broken in-page link: {value}")
    elif not parsed.scheme and not value.startswith("//"):
        local_path = value.split("?", 1)[0].split("#", 1)[0]
        if local_path:
            resolved = (SITE / local_path).resolve()
            if not resolved.exists() or SITE.resolve() not in resolved.parents and resolved != SITE.resolve():
                errors.append(f"Missing local {attr}: {value}")

for href in parser.bad_external_links:
    errors.append(f'External link with target="_blank" needs rel="noopener noreferrer": {href}')

if errors:
    raise SystemExit("\n".join(errors))

print(f"Portfolio validation passed: {len(parser.ids)} unique IDs, {len(parser.references)} references checked.")
