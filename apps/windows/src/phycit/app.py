"""Desktop app: one window. Multiple files are handled in a panel on the same page.

Pages call methods on `Api`. Each one runs the same service code as the CLI
and always returns a plain dict, so a page never has to handle exceptions.
"""

from __future__ import annotations

import sys
from collections.abc import Callable
from pathlib import Path

import webview

import phycit
from phycit import __version__

PACKAGE_DIR = Path(phycit.__file__).parent
WEB_DIR = PACKAGE_DIR / "web"
ICON_PATH = PACKAGE_DIR / "assets" / "phycit.ico"
GENERIC_ERROR = "Something went wrong. Check your connection."
RESTORED_SIZE = (760, 680)


def _work_area() -> tuple[int, int, int, int] | None:
    """The usable screen area (left, top, width, height) on Windows.

    It excludes the taskbar, so a maximized window does not cover it.
    """
    if sys.platform != "win32":
        return None
    try:
        import ctypes
        from ctypes import wintypes

        rect = wintypes.RECT()
        spi_getworkarea = 0x0030
        ctypes.windll.user32.SystemParametersInfoW(
            spi_getworkarea, 0, ctypes.byref(rect), 0
        )
        return rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top
    except Exception:  # noqa: BLE001 - fall back to a normal-size window
        return None


def _reply(action: Callable[[], object]) -> dict:
    # Imported here so the window can appear before the lookup code loads.
    from phycit.errors import PhycitError

    try:
        result = action()
    except PhycitError as exc:
        return {"ok": False, "error": str(exc)}
    except Exception:  # noqa: BLE001 - the UI must always get a clean reply
        return {"ok": False, "error": GENERIC_ERROR}
    return {
        "ok": True,
        "citation": result.citation,
        "warnings": list(result.warnings),
    }


class Api:
    """Methods exposed to JavaScript as `window.pywebview.api.<name>`."""

    # Underscore names are not exposed to the page.
    _window = None
    _maximized = False

    def toggle_fullscreen(self) -> None:
        if self._window is not None:
            self._window.toggle_fullscreen()

    # Window controls for the custom title bar
    def minimize(self) -> None:
        if self._window is not None:
            self._window.minimize()

    def fill_work_area(self) -> None:
        """Size the window to the screen, leaving the taskbar visible."""
        area = _work_area()
        if self._window is None or area is None:
            return
        left, top, width, height = area
        self._window.resize(width, height)
        self._window.move(left, top)

    def toggle_maximize(self) -> None:
        if self._window is None:
            return
        if self._maximized:
            self._window.resize(*RESTORED_SIZE)
        else:
            self.fill_work_area()
        self._maximized = not self._maximized

    def close_window(self) -> None:
        if self._window is not None:
            self._window.destroy()

    def cite(self, value: str, style: str) -> dict:
        from phycit.service import cite

        return _reply(lambda: cite(value, style))

    def cite_file(self, name: str, data_base64: str, style: str) -> dict:
        from phycit.service import cite_document

        return _reply(lambda: cite_document(name, data_base64, style))


def main() -> int:
    api = Api()
    window = webview.create_window(
        title=f"Phycit {__version__}",
        url=str(WEB_DIR / "index.html"),
        js_api=api,
        width=760,
        height=680,
        min_size=(520, 520),
        background_color="#000000",
        frameless=True,  # the page draws its own title bar
        hidden=True,  # shown once the page is ready, so there's no white flash
    )
    api._window = window

    def reveal() -> None:
        # Show the window maximized. It keeps its title bar, minimize,
        # maximize and close buttons, and the taskbar stays visible.
        # F11 still switches to full screen.
        window.show()
        api.fill_work_area()
        api._maximized = True

    window.events.loaded += reveal
    webview.start(icon=str(ICON_PATH))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
