"""Look up book metadata by ISBN using the Open Library API."""

from __future__ import annotations

import re

import httpx

from phycit.detect import normalise_isbn
from phycit.errors import ContentNotFoundError, ExtractionError
from phycit.http import get_client
from phycit.models import Person, Source, SourceKind

OPEN_LIBRARY_URL = "https://openlibrary.org/api/books"
_YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")


def parse_book(record: dict) -> Source:
    """Convert one Open Library record into a Source. Pure, so it is testable."""
    title = (record.get("title") or "").strip()
    if not title:
        raise ContentNotFoundError()

    authors = []
    for entry in record.get("authors", []):
        name = (entry.get("name") or "").strip()
        if name:
            parts = name.split()
            authors.append(Person(given=" ".join(parts[:-1]), family=parts[-1]))

    publishers = record.get("publishers") or []
    publisher = publishers[0].get("name") if publishers else None

    year_match = _YEAR_RE.search(str(record.get("publish_date", "")))
    year = int(year_match.group(0)) if year_match else None

    warnings: list[str] = []
    if not authors:
        warnings.append("No author listed in the catalog record.")
    if year is None:
        warnings.append("No publication year listed; (n.d.) is used.")

    return Source(
        title=title,
        kind=SourceKind.BOOK,
        authors=tuple(authors),
        year=year,
        publisher=publisher,
        warnings=tuple(warnings),
    )


def fetch_isbn_source(isbn: str) -> Source:
    """Look up a book by ISBN-10 or ISBN-13."""
    clean = normalise_isbn(isbn)
    key = f"ISBN:{clean}"
    try:
        response = get_client().get(
            OPEN_LIBRARY_URL,
            params={"bibkeys": key, "format": "json", "jscmd": "data"},
        )
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise ExtractionError(f"ISBN lookup failed for {isbn}: {exc}") from exc

    record = payload.get(key)
    if not record:
        raise ContentNotFoundError()
    return parse_book(record)
