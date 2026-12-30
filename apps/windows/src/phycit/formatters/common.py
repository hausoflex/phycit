"""Small text helpers shared by citation styles."""

from __future__ import annotations

from phycit.models import Source

_TERMINAL = (".", "?", "!")


def ensure_period(text: str) -> str:
    """End a segment with a period unless it already ends in terminal punctuation."""
    text = text.strip()
    if not text:
        return ""
    return text if text.endswith(_TERMINAL) else f"{text}."


def strip_terminal(text: str) -> str:
    return text.strip().rstrip("".join(_TERMINAL))


def join_parts(*parts: str) -> str:
    return " ".join(p for p in parts if p)


def display_title(source: Source) -> str:
    """Title with its format in brackets, e.g. 'Report [PDF file]'."""
    if source.descriptor:
        return f"{source.title} [{source.descriptor}]"
    return source.title
