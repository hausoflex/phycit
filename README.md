![Phycit](docs/phycit-banner.gif)

# Phycit

Cite any web page, book, or document in seconds. Phycit creates APA 7 and MLA 9 citations from a link, an ISBN, or a PDF, DOCX, or XLSX file.

## Download

Get the Windows app from the [latest release](https://github.com/hausoflex/phycit/releases/latest).

1. Download `Phycit-0.1.0-windows.zip`.
2. Extract the whole folder.
3. Run `Phycit.exe`. No Python install is needed.

Keep the folder together, since the app needs the files beside it.

## Using the desktop app

Paste a link or ISBN, or upload a file, choose APA or MLA, and click **Generate**. Then click **Copy**.

To cite several files at once, click **Upload multiple files** under the upload box. You can cite up to 10 files at a time.

## Command line

For developers and scripting, Phycit also has a command-line tool.

```console
phycit "https://www.python.org"
phycit 9780393979503 --style mla
```

Warnings about missing details go to stderr, so the citation itself is easy to copy.

Run `phycit --help` for all options.

## Installation (from source)

Requires Python 3.10 or newer.

```console
git clone https://github.com/hausoflex/phycit.git
cd phycit
python -m venv .venv
.venv\Scripts\activate        # Windows (Mac/Linux: source .venv/bin/activate)
pip install -e .
```

## Supported sources

| Input | Source |
| --- | --- |
| `https://...` | Citation details from the page's `<meta>` tags |
| Link to a PDF, DOCX, or XLSX | Title, author, and date from the file's own properties |
| ISBN-10 or ISBN-13 | Book record from the [Open Library](https://openlibrary.org) API |
| PDF, DOCX, or XLSX file (desktop app) | Title, author, and date from the file's own properties |

## Development

```console
pip install -e ".[dev]"
pytest
ruff check .
```

Tests run offline. Web extraction is tested against saved HTML fixtures.

## Building the Windows app

```console
pip install -e ".[dev]"
scripts\build_windows.bat
```

The result is the `dist\Phycit` folder. Run `Phycit.exe` inside it. To share the app, zip the whole folder.

## Project layout

```
src/phycit/
├── cli.py            argument parsing and output only
├── app.py            desktop window and bridge to the page
├── web/              the desktop app's interface (HTML, CSS, JS)
├── detect.py         identifies the input type
├── models.py         the Source data type
├── extractors/       one module per input type (web, isbn, documents)
└── formatters/       one module per citation style (apa, mla)
```

Extractors produce a `Source`. Formatters turn a `Source` into text. Neither knows about the other, so adding a style or an input type does not touch the rest of the code.

## Roadmap

- Italic titles in the result
- Chicago and Harvard styles

## Contributing

Bug reports, new citation styles, and input types are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).

## Privacy

Phycit runs on your computer. Links and ISBNs are sent to the website or to [Open Library](https://openlibrary.org) to look up the source. Uploaded and linked PDF, DOCX, and XLSX files are read on your computer, and uploaded files are never sent anywhere.

## Trademark

The code is licensed under MIT. The name "Phycit" and the Phycit logo are not covered by that license. You may use the code freely, but you may not use the name or logo for a derived product without permission.
