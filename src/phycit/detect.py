"""Decide what kind of input the user gave us."""

from __future__ import annotations

import re
from enum import Enum


class InputKind(str, Enum):
    URL = "url"
    ISBN = "isbn"


_ISBN_RE = re.compile(r"^(?:97[89][-\s]?)?\d[-\s]?(?:\d[-\s]?){8}[\dXx]$")


def detect(value: str) -> InputKind | None:
    """Return the input kind, or None if it is not recognised."""
    text = value.strip()
    if text.lower().startswith(("http://", "https://")):
        return InputKind.URL
    if _ISBN_RE.match(text):
        return InputKind.ISBN
    return None


def normalise_isbn(value: str) -> str:
    """Strip hyphens and spaces so the ISBN can be used in a lookup."""
    return re.sub(r"[-\s]", "", value).upper()
