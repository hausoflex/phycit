"""Extract citation metadata from a web page's HTML."""

from __future__ import annotations

import re
from dataclasses import replace
from html.parser import HTMLParser
from pathlib import PurePosixPath
from urllib.parse import unquote, urlsplit

import httpx

from phycit.errors import ContentNotFoundError, ExtractionError
from phycit.extractors.documents import read_document_bytes
from phycit.http import get_client
from phycit.models import Source, SourceKind
from phycit.names import parse_author
from phycit.urls import clean_url

_YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")

# Titles that error pages and bot-check pages use instead of a real title.
_GENERIC_TITLES = {
    "404 not found",
    "403 forbidden",
    "page not found",
    "not found",
    "access denied",
    "just a moment...",
    "untitled",
    "error",
}


class _MetaParser(HTMLParser):
    """Collect <meta> tags and the <title> text in one pass."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta: dict[str, list[str]] = {}
        self.title: str = ""
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            data = {k.lower(): (v or "") for k, v in attrs}
            key = (data.get("name") or data.get("property") or "").lower()
            if key and "content" in data:
                self.meta.setdefault(key, []).append(data["content"].strip())

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data


def _first(meta: dict[str, list[str]], *keys: str) -> str | None:
    for key in keys:
        values = [v for v in meta.get(key, []) if v]
        if values:
            return values[0]
    return None


def _is_unrelated(title: str, url: str) -> bool:
    """True when the 'title' is a placeholder, a bare URL, or has no words."""
    cleaned = title.strip().lower()
    if not any(ch.isalnum() for ch in cleaned):
        return True
    if cleaned in _GENERIC_TITLES or cleaned.startswith(
        ("http://", "https://", "www.")
    ):
        return True
    host = (urlsplit(url).hostname or "").lower()
    return bool(host) and cleaned in {host, host.removeprefix("www.")}


_DOCUMENT_TYPES = {
    "application/pdf": ".pdf",
    "wordprocessingml": ".docx",
    "spreadsheetml": ".xlsx",
}


def _document_name(url: str, content_type: str) -> str | None:
    """A file name if the link leads to a PDF, DOCX or XLSX, otherwise None."""
    name = unquote(PurePosixPath(urlsplit(url).path).name) or "document"
    if PurePosixPath(name).suffix.lower() in {".pdf", ".docx", ".xlsx"}:
        return name
    for marker, suffix in _DOCUMENT_TYPES.items():
        if marker in content_type:
            return PurePosixPath(name).stem + suffix
    return None


def _parse_year(raw: str | None) -> int | None:
    if not raw:
        return None
    match = _YEAR_RE.search(raw)
    return int(match.group(0)) if match else None


def parse_html(html: str, url: str) -> Source:
    """Build a Source from raw HTML. Pure function, so tests need no network."""
    parser = _MetaParser()
    parser.feed(html)
    meta = parser.meta

    title = _first(meta, "citation_title", "og:title", "twitter:title")
    if not title:
        title = parser.title.strip()
    if not title or _is_unrelated(title, url):
        raise ContentNotFoundError()

    author_raw = _first(meta, "citation_author", "author", "article:author")
    authors = (parse_author(author_raw),) if author_raw else ()

    year = _parse_year(
        _first(
            meta,
            "citation_publication_date",
            "article:published_time",
            "date",
            "dc.date",
        )
    )

    warnings: list[str] = []
    if not authors:
        warnings.append("No author found; the title is used in the author position.")
    if year is None:
        warnings.append("No publication date found; (n.d.) is used.")

    return Source(
        title=title,
        kind=SourceKind.WEBPAGE,
        authors=authors,
        year=year,
        site_name=_first(meta, "og:site_name", "citation_journal_title"),
        url=url,
        warnings=tuple(warnings),
    )


def fetch_web_source(url: str) -> Source:
    """Download a page and extract its citation metadata."""
    try:
        response = get_client().get(url)
    except httpx.HTTPError as exc:
        raise ExtractionError(f"Could not fetch {url}: {exc}") from exc

    if response.status_code in (404, 410):
        raise ContentNotFoundError()
    try:
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise ExtractionError(f"Could not fetch {url}: {exc}") from exc

    content_type = response.headers.get("content-type", "").lower()
    final_url = str(response.url)

    document_name = _document_name(final_url, content_type)
    if document_name:
        source = read_document_bytes(document_name, response.content)
        return replace(source, url=clean_url(final_url))

    if content_type and "html" not in content_type:
        raise ContentNotFoundError()

    return parse_html(response.text, clean_url(final_url))
