"""One shared HTTP client, so connections are reused between lookups."""

from __future__ import annotations

import atexit

import httpx

from phycit import __version__

TIMEOUT_SECONDS = 5.0
_client: httpx.Client | None = None


def get_client() -> httpx.Client:
    """Return the shared client, creating it on first use."""
    global _client
    if _client is None:
        _client = httpx.Client(
            headers={"User-Agent": f"Phycit/{__version__}"},
            timeout=TIMEOUT_SECONDS,
            follow_redirects=True,
        )
        atexit.register(_client.close)
    return _client
