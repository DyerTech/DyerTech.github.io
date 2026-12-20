#!/usr/bin/env python3
"""Dependency-free static validation for the Dyer-Tech public website."""
from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
REQUIRED_PAGES = [
    "index.html",
    "pages/portfolio.html",
    "pages/engineering.html",
    "pages/company.html",
    "pages/commercial.html",
    "pages/contact.html",
    "pages/ecosystem.html",
    "pages/innovation.html",
    "pages/trust.html",
    "pages/releases.html",
    "pages/asset-register.html",
]
SYSTEMS = [
    "dyergov", "dyerland", "dyervault", "dybridge", "sovereign-guardian",
    "dyergate", "dyerbrain", "dyerprotect", "dyfy", "dyeraxiom",
    "dyerac", "dyerllm",
]
REQUIRED_PAGES.extend(f"pages/systems/{name}.html" for name in SYSTEMS)


class DocumentAudit(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.links: list[str] = []
        self.assets: list[str] = []
        self.h1_count = 0
        self.has_main = False
        self.has_nav = False
        self.has_skip = False
        self.has_title = False
        self.has_description = False
        self.has_language = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = dict(attrs)
        if data.get("id"):
            self.ids.add(str(data["id"]))
        if tag == "h1":
            self.h1_count += 1
        if tag == "main":
            self.has_main = True
        if tag == "nav":
            self.has_nav = True
        if tag == "title":
            self.has_title = True
        if tag == "html" and data.get("lang"):
            self.has_language = True
        if tag == "meta" and data.get("name") == "description" and data.get("content"):
            self.has_description = True
        if tag == "a":
            href = data.get("href")
            if href:
                self.links.append(str(href))
            if data.get("class") == "skip":
                self.has_skip = True
        if tag == "link" and data.get("href"):
            self.assets.append(str(data["href"]))
        if tag == "script" and data.get("src"):
            self.assets.append(str(data["src"]))


def fail(message: str) -> None:
    ERRORS.append(message)


def resolve_local(page: Path, raw_url: str) -> tuple[Path | None, str]:
    parsed = urlsplit(raw_url)
    if parsed.scheme or parsed.netloc or raw_url.startswith("//"):
        return None, ""
    if not parsed.path:
        return page, unquote(parsed.fragment)
    target = (page.parent / unquote(parsed.path)).resolve()
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        return None, "path escapes repository root"
    return target, unquote(parsed.fragment)


ERRORS: list[str] = []
for relative in REQUIRED_PAGES:
    file_path = ROOT / relative
    if not file_path.is_file():
        fail(f"Missing required page: {relative}")

html_files = sorted(ROOT.rglob("*.html"))
for file_path in html_files:
    relative = file_path.relative_to(ROOT).as_posix()
    source = file_path.read_text(encoding="utf-8")
    audit = DocumentAudit()
    try:
        audit.feed(source)
        audit.close()
    except Exception as exc:  # malformed markup should fail validation
        fail(f"{relative}: HTML parser error: {exc}")
        continue

    for condition, label in [
        (audit.has_language, "html lang attribute"),
        (audit.has_title, "title element"),
        (audit.has_description, "meta description"),
        (audit.has_main, "main landmark"),
        (audit.has_nav, "navigation landmark"),
        (audit.has_skip, "skip link"),
        (audit.h1_count == 1, "exactly one h1"),
    ]:
        if not condition:
            fail(f"{relative}: missing or invalid {label}")

    for raw_url in audit.links + audit.assets:
        target, fragment = resolve_local(file_path, raw_url)
        if target is None:
            if fragment == "path escapes repository root":
                fail(f"{relative}: unsafe local path {raw_url}")
            continue
        if not target.exists():
            fail(f"{relative}: broken local reference {raw_url}")
        elif fragment and target.suffix.lower() == ".html":
            target_audit = DocumentAudit()
            target_audit.feed(target.read_text(encoding="utf-8"))
            if fragment not in target_audit.ids:
                fail(f"{relative}: missing fragment #{fragment} in {raw_url}")

css_path = ROOT / "assets/css/site.css"
js_path = ROOT / "assets/js/site.js"
if not css_path.is_file():
    fail("Missing shared stylesheet: assets/css/site.css")
else:
    css = css_path.read_text(encoding="utf-8")
    if re.search(r"@import\s+url|fonts\.googleapis\.com|fonts\.gstatic\.com", css, re.I):
        fail("External CSS import or remote font reference detected")

if not js_path.is_file():
    fail("Missing shared script: assets/js/site.js")
else:
    js = js_path.read_text(encoding="utf-8")
    for marker in ["data-project-search", "data-eco-node", "data-brief-form", "data-brief-download"]:
        if marker not in js:
            fail(f"Shared script missing required feature handler: {marker}")
    if re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource", js):
        fail("Unexpected network-capable browser API found in shared script")

if ERRORS:
    print("WEBSITE VALIDATION: FAILED")
    for item in ERRORS:
        print(" - " + item)
    sys.exit(1)

print("WEBSITE VALIDATION: PASSED")
print(f"HTML documents inspected: {len(html_files)}")
print(f"Required public pages: {len(REQUIRED_PAGES)}")
print(f"Individual system profiles: {len(SYSTEMS)}")
print("Local links, assets, landmarks, page metadata, and first-party runtime checks passed.")
