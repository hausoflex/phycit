"""Command-line interface. Parses arguments and prints results; no business logic."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Callable, Sequence

from phycit import __version__
from phycit.detect import InputKind, detect
from phycit.errors import PhycitError, UnsupportedInputError
from phycit.extractors.isbn import fetch_isbn_source
from phycit.extractors.web import fetch_web_source
from phycit.formatters.apa import format_apa
from phycit.formatters.mla import format_mla
from phycit.models import Source

STYLES: dict[str, Callable[[Source], str]] = {
    "apa": format_apa,
    "mla": format_mla,
}

FETCHERS: dict[InputKind, Callable[[str], Source]] = {
    InputKind.URL: fetch_web_source,
    InputKind.ISBN: fetch_isbn_source,
}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="phycit",
        description="Generate a citation from a web link or an ISBN.",
    )
    parser.add_argument("source", help="a web address (https://...) or an ISBN")
    parser.add_argument(
        "-s",
        "--style",
        choices=sorted(STYLES),
        default="apa",
        help="citation style (default: apa)",
    )
    parser.add_argument(
        "--version", action="version", version=f"%(prog)s {__version__}"
    )
    return parser


def run(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    kind = detect(args.source)
    if kind is None:
        raise UnsupportedInputError(
            "Input not recognised. Give a link starting with http(s):// or an ISBN."
        )

    source = FETCHERS[kind](args.source)
    for warning in source.warnings:
        print(f"warning: {warning}", file=sys.stderr)

    print(STYLES[args.style](source))
    return 0


def main(argv: Sequence[str] | None = None) -> int:
    try:
        return run(argv)
    except PhycitError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130
