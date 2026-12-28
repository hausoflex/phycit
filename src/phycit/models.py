"""Domain types shared by extractors and formatters."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


class SourceKind(str, Enum):
    BOOK = "book"
    WEBPAGE = "webpage"
    DOCUMENT = "document"


@dataclass(frozen=True, slots=True)
class Person:
    given: str = ""
    family: str = ""

    @property
    def full_name(self) -> str:
        return f"{self.given} {self.family}".strip()


@dataclass(frozen=True, slots=True)
class Source:
    title: str
    kind: SourceKind = SourceKind.BOOK
    authors: tuple[Person, ...] = ()
    year: int | None = None
    publisher: str | None = None
    site_name: str | None = None
    url: str | None = None
    descriptor: str | None = None
    warnings: tuple[str, ...] = field(default=())
