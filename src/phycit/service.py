"""Turn user input into a citation. No UI code here, so it is testable headless."""

from __future__ import annotations

from dataclasses import dataclass

from phycit.cache import TTLCache
from phycit.detect import InputKind, detect, normalise_isbn
from phycit.errors import UnsupportedInputError
from phycit.extractors.documents import read_document
from phycit.extractors.isbn import fetch_isbn_source
from phycit.extractors.web import fetch_web_source
from phycit.formatters.apa import format_apa
from phycit.formatters.mla import format_mla
from phycit.models import Source

STYLES = {
    "APA 7": format_apa,
    "MLA 9": format_mla,
}

FETCHERS = {
    InputKind.URL: fetch_web_source,
    InputKind.ISBN: fetch_isbn_source,
}

_cache = TTLCache(maxsize=64, ttl=24 * 60 * 60)


@dataclass(frozen=True, slots=True)
class CitationResult:
    citation: str
    warnings: tuple[str, ...]


def clear_cache() -> None:
    _cache.clear()


def lookup(kind: InputKind, value: str) -> Source:
    """Fetch a source, reusing a recent result when there is one."""
    if kind is InputKind.ISBN:
        value = normalise_isbn(value)
    key = (kind, value)
    source = _cache.get(key)
    if source is None:
        source = FETCHERS[kind](value)
        _cache.set(key, source)
    return source


def _check_style(style: str) -> None:
    if style not in STYLES:
        raise UnsupportedInputError("Unknown citation style.")


def cite_document(filename: str, data_base64: str, style: str) -> CitationResult:
    """Read an uploaded PDF, DOCX, or XLSX and format its citation."""
    _check_style(style)
    source = read_document(filename, data_base64)
    return CitationResult(citation=STYLES[style](source), warnings=source.warnings)


def cite(value: str, style: str) -> CitationResult:
    """Fetch metadata for a link or ISBN and format it in the chosen style.

    Raises PhycitError subclasses for input or lookup problems.
    """
    _check_style(style)
    kind = detect(value)
    if kind is None:
        raise UnsupportedInputError(
            "Input not recognised. Enter a link starting with http(s):// or an ISBN."
        )
    source = lookup(kind, value.strip())
    citation = STYLES[style](source)
    return CitationResult(citation=citation, warnings=source.warnings)
