import phycit.service as service
from phycit import app
from phycit.app import Api
from phycit.errors import ExtractionError


def test_payload_on_success(monkeypatch):
    monkeypatch.setattr(
        service,
        "cite",
        lambda v, s: service.CitationResult(
            citation="Cruz, A. (2024).", warnings=("No date found.",)
        ),
    )
    assert Api().cite("https://example.org", "APA 7") == {
        "ok": True,
        "citation": "Cruz, A. (2024).",
        "warnings": ["No date found."],
    }


def test_error_is_returned_not_raised(monkeypatch):
    def boom(v, s):
        raise ExtractionError("Could not fetch")

    monkeypatch.setattr(service, "cite", boom)
    assert Api().cite("https://x.io", "APA 7") == {
        "ok": False,
        "error": "Could not fetch",
    }


def test_unexpected_error_gets_generic_message(monkeypatch):
    def boom(v, s):
        raise RuntimeError("internal detail")

    monkeypatch.setattr(service, "cite", boom)
    reply = Api().cite("https://x.io", "APA 7")
    assert reply["ok"] is False
    assert "internal detail" not in reply["error"]


def test_cite_file_routes_to_document_service(monkeypatch):
    monkeypatch.setattr(
        service,
        "cite_document",
        lambda name, data, style: service.CitationResult(
            citation=f"{name}:{style}", warnings=()
        ),
    )
    assert Api().cite_file("paper.pdf", "AAAA", "MLA 9") == {
        "ok": True,
        "citation": "paper.pdf:MLA 9",
        "warnings": [],
    }



class FakeWindow:
    def __init__(self):
        self.calls = []

    def minimize(self):
        self.calls.append("minimize")

    def resize(self, width, height):
        self.calls.append(("resize", width, height))

    def move(self, left, top):
        self.calls.append(("move", left, top))

    def destroy(self):
        self.calls.append("destroy")


def test_window_controls_call_the_window(monkeypatch):
    monkeypatch.setattr(app, "_work_area", lambda: (0, 0, 1920, 1040))
    api = Api()
    window = FakeWindow()
    api._window = window

    api.minimize()
    api.toggle_maximize()  # fills the work area, leaving the taskbar visible
    api.toggle_maximize()  # back to the normal size
    api.close_window()

    assert window.calls == [
        "minimize",
        ("resize", 1920, 1040),
        ("move", 0, 0),
        ("resize", 760, 680),
        "destroy",
    ]
