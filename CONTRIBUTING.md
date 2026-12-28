# Contributing to Phycit

Thanks for your interest. Small, focused changes are easiest to review.

## Getting set up

```console
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

## Before opening a pull request

```console
ruff check .
pytest
```

Both must pass. CI runs the same commands on Python 3.10 and 3.12.

## Good first contributions

- Add a citation style (Chicago, Harvard) as a new module in `src/phycit/formatters/`, with tests in `tests/`.
- Improve author-name parsing for hyphenated or multi-part family names.
- Report a page or ISBN that gives wrong output, with the input and the expected citation.

## Guidelines

- Keep extraction and formatting separate. Extractors return a `Source`; formatters only read it.
- Tests must not touch the network. Save a fixture under `tests/fixtures/` instead.
- Match the output to the official style guide, and name the guide section in your test when you can.

## Contact

Questions or security reports: masterofestates@gmail.com
