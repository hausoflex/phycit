import pytest

from phycit.errors import ExtractionError
from phycit.extractors.isbn import parse_book
from phycit.models import SourceKind


def test_parses_open_library_record():
    record = {
        "title": "The Practice of Statistics",
        "authors": [{"name": "Daren S. Starnes"}],
        "publishers": [{"name": "W. H. Freeman"}],
        "publish_date": "2021",
    }
    source = parse_book(record)

    assert source.kind is SourceKind.BOOK
    assert source.title == "The Practice of Statistics"
    assert source.authors[0].family == "Starnes"
    assert source.authors[0].given == "Daren S."
    assert source.publisher == "W. H. Freeman"
    assert source.year == 2021


def test_missing_author_adds_warning():
    source = parse_book({"title": "Anonymous Guide", "publish_date": "1999"})
    assert source.authors == ()
    assert any("No author" in w for w in source.warnings)


def test_record_without_title_raises():
    with pytest.raises(ExtractionError):
        parse_book({"publish_date": "2020"})
