import httpx
import pytest

from phycit.errors import NOT_FOUND_MESSAGE, ContentNotFoundError, ExtractionError
from phycit.extractors import isbn, web
from phycit.extractors.web import parse_html
from phycit.urls import clean_url


class FakeResponse:
    def __init__(
        self,
        text="",
        status=200,
        ctype="text/html",
        url="https://example.org/a",
        content=b"",
    ):
        self.content = content
        self.text = text
        self.status_code = status
        self.headers = {"content-type": ctype}
        self.url = url

    def raise_for_status(self):
        if self.status_code >= 400:
            raise httpx.HTTPStatusError("error", request=None, response=None)

    def json(self):
        return {}


class FakeClient:
    def __init__(self, response):
        self._response = response

    def get(self, url, **kwargs):
        return self._response


def page(title):
    return f"<html><head><title>{title}</title></head><body></body></html>"


def fetch_with(monkeypatch, response):
    monkeypatch.setattr(web, "get_client", lambda: FakeClient(response))
    return web.fetch_web_source("https://example.org/a")


def test_clean_url_removes_tracking_and_fragment():
    dirty = "https://site.org/post?id=7&utm_source=x&gclid=abc&is_sa=1#top"
    assert clean_url(dirty) == "https://site.org/post?id=7"


def test_clean_url_keeps_plain_urls_unchanged():
    assert clean_url("https://www.python.org/downloads/") == "https://www.python.org/downloads/"


def test_no_title_is_no_such_content():
    with pytest.raises(ContentNotFoundError) as info:
        parse_html("<html><head></head></html>", "https://example.org")
    assert str(info.value) == NOT_FOUND_MESSAGE


def test_url_used_as_title_is_no_such_content():
    url = "https://gemini.google.com/app/9843a4f9c3e2978d"
    with pytest.raises(ContentNotFoundError):
        parse_html(page(url), url)


def test_bare_host_as_title_is_no_such_content():
    with pytest.raises(ContentNotFoundError):
        parse_html(page("gemini.google.com"), "https://gemini.google.com/app/1")


@pytest.mark.parametrize(
    "title", ["404 Not Found", "Access Denied", "Just a moment..."]
)
def test_error_page_titles_are_no_such_content(title):
    with pytest.raises(ContentNotFoundError):
        parse_html(page(title), "https://example.org/x")


def test_real_title_still_passes():
    source = parse_html(page("Teaching With Primary Sources"), "https://example.org/x")
    assert source.title == "Teaching With Primary Sources"


def test_404_status_is_no_such_content(monkeypatch):
    with pytest.raises(ContentNotFoundError):
        fetch_with(monkeypatch, FakeResponse(status=404))


def test_server_error_is_extraction_error_not_no_content(monkeypatch):
    with pytest.raises(ExtractionError) as info:
        fetch_with(monkeypatch, FakeResponse(status=500))
    assert not isinstance(info.value, ContentNotFoundError)


def test_non_html_content_is_no_such_content(monkeypatch):
    with pytest.raises(ContentNotFoundError):
        fetch_with(monkeypatch, FakeResponse(ctype="image/png", text="binary"))


def test_fetched_page_url_is_cleaned(monkeypatch):
    response = FakeResponse(
        text=page("Real Article"),
        url="https://example.org/a?id=3&utm_medium=email",
    )
    source = fetch_with(monkeypatch, response)
    assert source.url == "https://example.org/a?id=3"


def test_unknown_isbn_is_no_such_content(monkeypatch):
    monkeypatch.setattr(isbn, "get_client", lambda: FakeClient(FakeResponse()))
    with pytest.raises(ContentNotFoundError) as info:
        isbn.fetch_isbn_source("9780000000002")
    assert str(info.value) == NOT_FOUND_MESSAGE


def test_pdf_link_is_cited_as_document(monkeypatch):
    import io

    from pypdf import PdfWriter

    from phycit.models import SourceKind

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)

    url = (
        "https://dtiwebfiles.s3.ap-southeast-1.amazonaws.com/"
        "e-Presyo/Noche%20Buena/NB%20CCG%202026.pdf"
    )
    response = FakeResponse(ctype="application/pdf", url=url, content=buf.getvalue())
    source = fetch_with(monkeypatch, response)

    assert source.kind is SourceKind.DOCUMENT
    assert source.title == "NB CCG 2026"
    assert source.descriptor == "PDF file"
    assert source.url == url
