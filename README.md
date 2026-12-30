<div align="center">
  <img src="docs/phycit-banner.gif" alt="Phycit" width="100%">

  # Phycit

  **A citation generator for APA 7 and MLA 9.**

  Phycit generates formatted citations for web pages, books, and documents.

  [![License](https://img.shields.io/github/license/hausoflex/phycit)](LICENSE)
  [![Last Commit](https://img.shields.io/github/last-commit/hausoflex/phycit)](https://github.com/hausoflex/phycit/commits/main)
</div>

---

## Applications

This repository contains two independent implementations of Phycit.

| Application | Status | Description |
|---|---|---|
| [Chrome Extension](apps/chrome-extension/) | Primary | Actively developed browser extension. |
| [Windows Application](apps/windows/) | Legacy | Original desktop application and CLI. |

Both implementations are maintained independently. Their features and development status may differ.

---

## Phycit for Chrome

The primary implementation of Phycit, designed to generate citations directly from the browser.

### Features

- APA 7 and MLA 9 citation formatting.
- Automatic webpage metadata extraction.
- ISBN lookup through Google Books and Open Library.
- Editable citation fields.
- Citation review notes.
- Formatted copying with italics preserved.
- URL cleaning.

**Requirements:** Google Chrome 114 or newer.

### Installation

1. Clone the repository or download the ZIP archive.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `apps/chrome-extension/` directory.

### Development

```bash
cd apps/chrome-extension
npm install
npx playwright install chromium
npm test
```

See the [Chrome Extension README](apps/chrome-extension/README.md) for implementation details.

---

## Phycit for Windows

The original Python implementation, providing a desktop interface and command-line citation generator.

### Requirements

- Windows
- Python 3.10 or newer

### Installation

```powershell
git clone https://github.com/hausoflex/phycit.git
cd phycit/apps/windows

python -m venv .venv
.venv\Scripts\activate

pip install -e .
```

### Usage

Launch the desktop application:

```bash
phycit-gui
```

Generate a citation through the command line:

```bash
phycit "https://www.python.org"
```

### Testing and Building

```bash
pip install -e ".[dev]"
pytest
ruff check .
scripts\build_windows.bat
```

The Windows build generates `dist/Phycit/Phycit.exe`.

See the [Windows Application README](apps/windows/README.md) for implementation details.

---

## Privacy

Each implementation handles data differently.

### Chrome Extension

- Reads webpage metadata and its URL when the popup is opened.
- Uses Google Books and Open Library for ISBN lookups.
- Does not save browsing data in browser storage.

### Windows Application

- Fetches webpages from user-provided URLs.
- Uses Open Library for ISBN lookups.
- Downloads linked PDF, DOCX, and XLSX files for local processing.
- Processes uploaded documents locally.

Refer to the individual application documentation for additional details.

---

## Repository Structure

```text
phycit/
├── .github/
│   └── workflows/
│       └── ci.yml
├── apps/
│   ├── chrome-extension/
│   └── windows/
├── docs/
│   └── phycit-banner.gif
├── .gitignore
├── LICENSE
└── README.md
```

## Contributing

Contributions are welcome. Bug reports, citation accuracy improvements, and feature enhancements are encouraged.

Development is focused on the Chrome extension. The Windows application remains a separate legacy implementation.

Please run the relevant tests before submitting a pull request.

## License

Phycit is released under the [MIT License](LICENSE).

You are free to use, modify, distribute, and sell the software, including modified versions.

If you redistribute Phycit or substantial portions of its source code, you must retain the original copyright notice and permission notice.

**Copyright (c) 2026 Lex Cruz.**

<!-- Trigger GitHub language statistics refresh -->
