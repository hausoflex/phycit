from pathlib import Path

import pytest

from phycit.extractors.web import parse_html
from phycit.models import SourceKind

FIXTURES = Path(__file__).parent / "fixtures"


def test_reads_citation_meta_tags():
    html = (FIXTURES / "article.html").read_text(encoding="utf-8")
    source = parse_html(html, "https://example.org/article")

    assert source.title == "Teaching With Primary Sources"
    assert source.kind is SourceKind.WEBPAGE
    assert source.authors[0].family == "Cruz"
    assert source.authors[0].given == "Ana"
    assert source.year == 2023
    assert source.site_name == "Learning Journal"
    assert source.warnings == ()


def test_falls_back_to_title_tag():
    html = "<html><head><title>Plain Page</title></head></html>"
    source = parse_html(html, "https://example.org/plain")

    assert source.title == "Plain Page"
    assert source.authors == ()
    assert source.year is None
    assert any("No author" in w for w in source.warnings)
    assert any("date" in w for w in source.warnings)


def test_author_given_family_order_is_parsed():
    html = (
        '<html><head><title>T</title>'
        '<meta name="author" content="Ana Cruz"></head></html>'
    )
    source = parse_html(html, "https://example.org")
    assert source.authors[0].family == "Cruz"
    assert source.authors[0].given == "Ana"


def test_missing_title_raises():
    from phycit.errors import ExtractionError

    with pytest.raises(ExtractionError):
        parse_html("<html><head></head><body></body></html>", "https://example.org")
