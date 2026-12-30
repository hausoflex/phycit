![Phycit](docs/phycit-banner.gif)

Phycit creates APA 7 and MLA 9 citations for web pages, books, and documents.

This repository holds two implementations of Phycit:

| Implementation | Folder | Status |
| --- | --- | --- |
| Phycit for Chrome | [`apps/chrome-extension/`](apps/chrome-extension/) | **Primary.** Actively developed. New features go here first. |
| Phycit for Windows | [`apps/windows/`](apps/windows/) | **Legacy.** The original desktop app and command-line tool. Kept for reference. |

The two implementations do not have the same features, and the Windows app is not kept in step with the extension. Do not expect a feature in one to appear in the other.

## Phycit for Chrome (primary)

Cite the page you are on in one click, or look up a book by ISBN. The extension is plain JavaScript with no build step, and runs on Chrome 114 or newer.

**Install (developer mode)**

1. Clone the repo, or download the `apps/chrome-extension` folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `apps/chrome-extension` folder.
4. Pin Phycit from the puzzle icon, then open a web page and click it.

**Test**

```console
cd apps/chrome-extension
npm install
npx playwright install chromium
npm test
```

Full details are in [`apps/chrome-extension/README.md`](apps/chrome-extension/README.md).

## Phycit for Windows (legacy)

The original desktop app and `phycit` command-line tool, written in Python 3.10 or newer. It is kept for reference and is not the primary Phycit app.

**Install from source**

```console
git clone https://github.com/hausoflex/phycit.git
cd phycit/apps/windows
python -m venv .venv
.venv\Scripts\activate
pip install -e .
```

Run the desktop app with `phycit-gui`, or the command-line tool with `phycit "https://www.python.org"`.

**Test and build**

```console
pip install -e ".[dev]"
pytest
ruff check .
scripts\build_windows.bat
```

The build writes `dist\Phycit\Phycit.exe`. Full details are in [`apps/windows/README.md`](apps/windows/README.md).

## Repository layout

```
phycit/
├── apps/
│   ├── chrome-extension/     Chrome extension (primary)
│   └── windows/              Python desktop app and command-line tool (legacy)
├── docs/                     Shared images used by the READMEs
├── .github/workflows/        CI: runs the tests for both apps
├── .gitignore
├── LICENSE
└── README.md
```

## Privacy

Each implementation handles data differently. Details for each are below, and each app's README has more.

- **Chrome extension.** It reads the title, authors, date, site name, and URL of the page you are on, and only when you click Phycit. ISBN lookups are sent to [Open Library](https://openlibrary.org) and Google Books. The extension does not save data in browser storage.
- **Windows app.** Links you enter are fetched from their websites. ISBNs are looked up on [Open Library](https://openlibrary.org). Linked PDF, DOCX, and XLSX files are downloaded from the link you give and read on your computer. Uploaded files are read on your computer and are not sent anywhere.

## Contributing

Bug reports, new citation styles, and input types are welcome. Contributions to the extension are the priority. For the Windows app, see [`apps/windows/CONTRIBUTING.md`](apps/windows/CONTRIBUTING.md). Run the tests for the app you change before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).
