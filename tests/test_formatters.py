import pytest

from phycit.formatters.apa import format_apa
from phycit.formatters.mla import format_mla
from phycit.models import Person, Source, SourceKind


def book(**overrides) -> Source:
    data = dict(
        title="The Practice of Statistics",
        kind=SourceKind.BOOK,
        authors=(Person(given="Daren", family="Starnes"),),
        year=2021,
        publisher="W. H. Freeman",
    )
    data.update(overrides)
    return Source(**data)


def page(**overrides) -> Source:
    data = dict(
        title="Teaching With Primary Sources",
        kind=SourceKind.WEBPAGE,
        authors=(Person(given="Ana", family="Cruz"),),
        year=2023,
        site_name="Learning Journal",
        url="https://example.org/article",
    )
    data.update(overrides)
    return Source(**data)


# APA

def test_apa_book_single_author():
    assert format_apa(book()) == (
        "Starnes, D. (2021). The Practice of Statistics. W. H. Freeman."
    )


def test_apa_two_authors_use_ampersand_with_serial_comma():
    src = book(
        authors=(Person("Eric", "Freeman"), Person("Elisabeth", "Robson")),
    )
    assert format_apa(src).startswith("Freeman, E., & Robson, E. (2021).")


def test_apa_missing_year_uses_no_date_marker():
    assert "(n.d.)." in format_apa(book(year=None))


def test_apa_no_author_moves_title_forward():
    src = book(authors=(), title="Annual Report", year=2023, publisher="Gov Press")
    # APA: with no author, the title takes the author position, then the date
    assert format_apa(src) == "Annual Report. (2023). Gov Press."


def test_apa_webpage():
    assert format_apa(page()) == (
        "Cruz, A. (2023). Teaching With Primary Sources. Learning Journal. "
        "https://example.org/article"
    )


def test_apa_does_not_double_terminal_punctuation():
    out = format_apa(book(title="Why?"))
    assert "Why?." not in out
    assert "Why? " in out


# MLA

def test_mla_book_single_author():
    assert format_mla(book()) == (
        "Starnes, Daren. The Practice of Statistics. W. H. Freeman, 2021."
    )


def test_mla_two_authors_use_and():
    src = book(authors=(Person("Eric", "Freeman"), Person("Elisabeth", "Robson")))
    assert format_mla(src).startswith("Freeman, Eric, and Elisabeth Robson.")


def test_mla_three_or_more_authors_use_et_al():
    src = book(
        authors=(
            Person("Eric", "Freeman"),
            Person("Elisabeth", "Robson"),
            Person("Bert", "Bates"),
        )
    )
    assert format_mla(src).startswith("Freeman, Eric, et al.")


def test_mla_webpage_quotes_title():
    out = format_mla(page())
    assert '"Teaching With Primary Sources."' in out
    assert "Learning Journal," in out
    assert out.endswith("https://example.org/article.")


@pytest.mark.parametrize("formatter", [format_apa, format_mla])
def test_formatters_never_produce_empty_output(formatter):
    assert formatter(book(authors=(), year=None, publisher=None)).strip()
