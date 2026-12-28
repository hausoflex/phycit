"""APA 7th edition reference formatting."""

from __future__ import annotations

from phycit.formatters.common import display_title, ensure_period, join_parts
from phycit.models import Person, Source, SourceKind


def _initials(given: str) -> str:
    return " ".join(f"{part[0]}." for part in given.split() if part)


def _author(person: Person) -> str:
    initials = _initials(person.given)
    return f"{person.family}, {initials}" if initials else person.family


def _author_list(people: tuple[Person, ...]) -> str:
    names = [_author(p) for p in people]
    if not names:
        return ""
    if len(names) == 1:
        return names[0]
    # APA 7 uses a serial comma even with two authors
    return ", ".join(names[:-1]) + f", & {names[-1]}"


def _date(year: int | None) -> str:
    return f"({year})." if year else "(n.d.)."


def format_apa(source: Source) -> str:
    authors = _author_list(source.authors)
    title = ensure_period(display_title(source))
    date = _date(source.year)

    if source.kind is SourceKind.WEBPAGE:
        # Author. (Year). Title. Site. URL
        # With no author, the title moves into the author position.
        if authors:
            head = join_parts(ensure_period(authors), date)
            body = join_parts(title, ensure_period(source.site_name or ""))
        else:
            head = join_parts(title, date)
            body = ensure_period(source.site_name or "")
        return join_parts(head, body, source.url or "")

    # Book: Author. (Year). Title. Publisher.
    if authors:
        head = join_parts(ensure_period(authors), date)
        body = join_parts(title, ensure_period(source.publisher or ""))
    else:
        head = join_parts(title, date)
        body = ensure_period(source.publisher or "")
    return join_parts(head, body, source.url or "")
