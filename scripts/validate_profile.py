#!/usr/bin/env python3
"""Validate local image references and SVG assets used by the GitHub profile README."""

from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
README = ROOT / "README.md"
IMAGE_RE = re.compile(r"""<img\b[^>]*?\bsrc=["']([^"']+)["']""", re.IGNORECASE)


def main() -> int:
    if not README.exists():
        print("ERROR: README.md is missing")
        return 1

    markdown = README.read_text(encoding="utf-8")
    errors: list[str] = []
    local_assets: set[Path] = set()

    for source in IMAGE_RE.findall(markdown):
        if source.startswith(("https://", "http://", "data:")):
            continue
        candidate = (ROOT / source.split("#", 1)[0]).resolve()
        if not candidate.is_relative_to(ROOT):
            errors.append(f"Image path escapes repository: {source}")
        elif not candidate.is_file():
            errors.append(f"Missing local image: {source}")
        else:
            local_assets.add(candidate)

    for asset in sorted(local_assets):
        if asset.suffix.lower() == ".svg":
            try:
                ET.parse(asset)
            except ET.ParseError as exc:
                errors.append(f"Invalid SVG {asset.relative_to(ROOT)}: {exc}")

    if errors:
        print("\n".join(f"ERROR: {item}" for item in errors))
        return 1

    print(f"Profile validation passed: {len(local_assets)} local image assets checked.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
