"""MLA 9th edition works-cited formatting."""

from __future__ import annotations

from phycit.formatters.common import (
    display_title,
    ensure_period,
    join_parts,
    strip_terminal,
)
from phycit.models import Person, Source, SourceKind


def _first_author(person: Person) -> str:
    # MLA inverts only the first author: "Family, Given"
    return f"{person.family}, {person.given}" if person.given else person.family


def _author_clause(people: tuple[Person, ...]) -> str:
    if not people:
        return ""
    if len(people) == 1:
        return ensure_period(_first_author(people[0]))
    if len(people) == 2:
        second = people[1].full_name
        return ensure_period(f"{_first_author(people[0])}, and {second}")
    return ensure_period(f"{_first_author(people[0])}, et al")


def format_mla(source: Source) -> str:
    authors = _author_clause(source.authors)

    if source.kind is SourceKind.WEBPAGE:
        # Author. "Title." Site, Day Month Year, URL.
        title = f'"{strip_terminal(source.title)}."'
        site = f"{source.site_name}," if source.site_name else ""
        date = f"{source.year}," if source.year else ""
        url = f"{source.url}." if source.url else ""
        return join_parts(authors, title, site, date, url)

    # Book: Author. Title. Publisher, Year.
    title = ensure_period(display_title(source))
    publisher = source.publisher or ""
    tail = ""
    if publisher and source.year:
        tail = f"{publisher}, {source.year}."
    elif publisher:
        tail = ensure_period(publisher)
    elif source.year:
        tail = f"{source.year}."
    link = f"{source.url}." if source.url else ""
    return join_parts(authors, title, tail, link)
