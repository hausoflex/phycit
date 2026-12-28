# Phycit

Generate APA 7 and MLA 9 citations from a web link or an ISBN, straight from your terminal.

```console
$ phycit "https://example.org/article"
Cruz, A. (2023). Teaching With Primary Sources. Learning Journal. https://example.org/article

$ phycit 978-0-393-97950-3 --style mla
Starnes, Daren S. The Practice of Statistics. W. H. Freeman, 2021.
```

Warnings about missing fields go to stderr, so you can still copy the citation cleanly.

## Desktop app

Download the app zip from the [Releases](https://github.com/hauseoflex/phycit/releases) page, extract it, and double-click `Phycit.exe`. No Python install is needed.

Paste a link or ISBN, choose APA or MLA, and click **Cite**. Then click **Copy**.

## Command line

For developers and scripting, Phycit also has a command-line interface.

## Installation

Requires Python 3.10 or newer.

```console
git clone https://github.com/hauseoflex/phycit.git
cd phycit
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e .
```

## Usage

```console
phycit <link-or-isbn> [--style apa|mla]
```

| Input | Source |
| --- | --- |
| `https://...` | Citation metadata from the page's `<meta>` tags |
| ISBN-10 or ISBN-13 | Book record from the [Open Library](https://openlibrary.org) API |
| PDF, DOCX, or XLSX file | Title, author, and date from the file's own properties (desktop app) |

Run `phycit --help` for all options.

## Development

```console
pip install -e ".[dev]"
pytest
ruff check .
```

Tests run offline. Web extraction is tested against saved HTML fixtures.

## Project layout

```
src/phycit/
├── cli.py            argument parsing and output only
├── detect.py         identifies the input type
├── models.py         the Source data type
├── extractors/       one module per input type (web, isbn)
└── formatters/       one module per citation style (apa, mla)
```

Extractors produce a `Source`. Formatters turn a `Source` into text. Neither knows about the other, so adding a style or an input type does not touch the rest of the code.

## Building the Windows app

Requires Python 3.10 or newer.

```console
pip install -e ".[dev]"
scripts\build_windows.bat
```

The result is the `dist\Phycit` folder. Run `Phycit.exe` inside it. To share the app, zip the whole folder.

## Roadmap

- Italic output for titles in a rich-text mode
- Chicago and Harvard styles

## Contributing

Bug reports, new citation styles, and input types are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).

## Privacy

Phycit runs on your computer. Links and ISBNs are sent to the website or to [Open Library](https://openlibrary.org) to look up the source. Uploaded and linked PDF, DOCX, and XLSX files are read on your computer, and uploaded files are never sent anywhere.

## Trademark

The code is licensed under MIT. The name "Phycit" and the Phycit logo are not covered by that license. You may use the code freely, but you may not use the name or logo for a derived product without permission.
