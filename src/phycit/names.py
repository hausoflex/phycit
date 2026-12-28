"""Author name parsing shared by the extractors."""

from __future__ import annotations

from phycit.models import Person


def parse_author(raw: str) -> Person:
    """Accept 'Family, Given' or 'Given Family'."""
    if "," in raw:
        family, _, given = raw.partition(",")
        return Person(given=given.strip(), family=family.strip())
    parts = raw.split()
    if len(parts) == 1:
        return Person(family=parts[0])
    return Person(given=" ".join(parts[:-1]), family=parts[-1])
