import pytest

from phycit import service
from phycit.detect import InputKind
from phycit.errors import UnsupportedInputError
from phycit.models import Person, Source, SourceKind


@pytest.fixture(autouse=True)
def fresh_cache():
    service.clear_cache()
    yield
    service.clear_cache()


def test_unrecognised_input_raises():
    with pytest.raises(UnsupportedInputError):
        service.cite("not a link", "APA 7")


def test_url_is_routed_to_web_fetcher(monkeypatch):
    fake = Source(
        title="Fake Page",
        kind=SourceKind.WEBPAGE,
        authors=(Person("Ana", "Cruz"),),
        year=2024,
        url="https://example.org",
    )
    monkeypatch.setitem(service.FETCHERS, InputKind.URL, lambda _v: fake)

    result = service.cite("https://example.org", "APA 7")

    assert result.citation.startswith("Cruz, A. (2024).")
    assert result.warnings == ()


def test_warnings_are_passed_through(monkeypatch):
    fake = Source(title="No Author", warnings=("No author found.",))
    monkeypatch.setitem(service.FETCHERS, InputKind.ISBN, lambda _v: fake)

    result = service.cite("9780393979503", "MLA 9")

    assert result.warnings == ("No author found.",)
    assert "No Author" in result.citation


def test_repeat_lookup_uses_cache(monkeypatch):
    calls = []

    def fake_fetch(value):
        calls.append(value)
        return Source(title="Cached Page")

    monkeypatch.setitem(service.FETCHERS, InputKind.URL, fake_fetch)

    service.cite("https://example.org/a", "APA 7")
    service.cite("https://example.org/a", "MLA 9")

    assert len(calls) == 1


def test_isbn_cache_key_ignores_hyphens(monkeypatch):
    calls = []

    def fake_fetch(value):
        calls.append(value)
        return Source(title="Book")

    monkeypatch.setitem(service.FETCHERS, InputKind.ISBN, fake_fetch)

    service.cite("978-0-393-97950-3", "APA 7")
    service.cite("9780393979503", "APA 7")

    assert calls == ["9780393979503"]
