"""Clean URLs before they go into a citation."""

from __future__ import annotations

from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

# Tracking and advertising parameters that say nothing about the content itself.
_TRACKING_KEYS = {
    "gclid",
    "gbraid",
    "wbraid",
    "gclsrc",
    "fbclid",
    "msclkid",
    "igshid",
    "ref_src",
    "mc_cid",
    "mc_eid",
    "is_sa",
    "campaign_id",
    "pt",
    "mt",
    "ct",
}
_TRACKING_PREFIXES = ("utm_", "gad_")


def _is_tracking(key: str) -> bool:
    lowered = key.lower()
    return lowered in _TRACKING_KEYS or lowered.startswith(_TRACKING_PREFIXES)


def clean_url(url: str) -> str:
    """Drop tracking parameters and the fragment, keeping everything else."""
    parts = urlsplit(url)
    kept = [
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not _is_tracking(key)
    ]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(kept), ""))
