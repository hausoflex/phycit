import pytest

from phycit.detect import InputKind, detect, normalise_isbn


@pytest.mark.parametrize(
    "value",
    ["https://example.org/a", "HTTP://example.org", "  https://x.io  "],
)
def test_detects_urls(value):
    assert detect(value) is InputKind.URL


@pytest.mark.parametrize(
    "value",
    ["9780393979503", "978-0-393-97950-3", "0-306-40615-2", "030640615X"],
)
def test_detects_isbns(value):
    assert detect(value) is InputKind.ISBN


@pytest.mark.parametrize("value", ["", "hello world", "C:\\report.pdf", "12345"])
def test_rejects_unknown_input(value):
    assert detect(value) is None


def test_normalise_isbn_strips_separators():
    assert normalise_isbn("978-0-393-97950-3") == "9780393979503"
    assert normalise_isbn("030640615x") == "030640615X"
