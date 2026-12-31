# Contributing to Phycit

Contributions are welcome. You can report bugs, improve citation accuracy, suggest features, or submit changes to either implementation.

Phycit has two independent implementations. Before making changes, understand which application you're working on and follow its existing development setup.

## Project Structure

| Application | Status | Development |
| --- | --- | --- |
| Chrome Extension | Primary | Active development |
| Windows Application | Legacy | Maintained separately |

The Chrome extension is the main focus of development. The Windows application is the original Python desktop application and CLI. It is not actively developed alongside the extension, and its features may differ.

## Getting Started

1. Fork the repository.
2. Clone your fork:

   ```bash
   git clone https://github.com/YOUR_USERNAME/phycit.git
   cd phycit
   ```

3. Create a branch for your changes:

   ```bash
   git checkout -b your-branch-name
   ```

4. Navigate to the application you're contributing to.
5. Make your changes and run the relevant tests before submitting a pull request.

## Development Setup

### Chrome Extension

The primary implementation is located in `apps/chrome-extension/`.

Requirements:
- Google Chrome 114 or newer
- Node.js and npm
- Playwright

Install dependencies and run the tests:

```bash
cd apps/chrome-extension

npm install
npx playwright install chromium
npm test
```

You can also run individual tests:

```bash
node test_citation.js
node test_popup.js
```

The citation tests cover formatting rules, dates, names, URLs, and ISBN handling. Popup tests use Chromium with a stubbed Chrome API and catalog responses.

After testing, load the extension in Chrome using Developer mode to verify its actual behavior.

### Windows Application

The legacy implementation is located in `apps/windows/`.

Requirements:
- Windows
- Python 3.10 or newer

Set up the development environment:

```bash
cd apps/windows

python -m venv .venv
.venv\Scripts\activate

pip install -e ".[dev]"
```

Run the tests and lint checks:

```bash
pytest
ruff check .
```

The Windows application has its own desktop interface, CLI, extractors, and citation formatters. Keep changes within its existing structure.

## What You Can Contribute

Some areas where contributions are useful:

- **Citation accuracy:** Improve APA 7 and MLA 9 formatting, metadata handling, and citation details.
- **Bug fixes:** Fix incorrect output, unexpected behavior, and compatibility issues.
- **Source extraction:** Improve how Phycit reads webpage metadata, book records, and document properties.
- **ISBN lookup:** Improve book identification and handling of catalog data.
- **User experience:** Improve the interface, editing experience, and overall usability.
- **Testing:** Add test cases for citation rules, edge cases, and application behavior.
- **Documentation:** Improve instructions, technical documentation, and examples.

New citation styles and input types are also welcome, particularly for the Windows implementation, provided the proposed changes are discussed first.

## Code Guidelines

- Follow the existing code structure and conventions.
- Keep changes focused and maintainable.
- Avoid unnecessary dependencies.
- Don't introduce unrelated changes in a pull request.
- Don't remove existing functionality without a clear reason.
- Add or update tests when changing existing behavior.
- Keep the two implementations independent unless a change explicitly requires otherwise.

For citation-related changes, include test cases covering the expected output and relevant edge cases.

Avoid guessing missing citation information. Phycit should distinguish between extracted information and details that still need user review.

## Reporting Bugs

Before opening an issue, check whether the problem has already been reported.

When reporting a bug, include:

- The application affected (Chrome Extension or Windows Application).
- A clear description of the problem.
- Steps to reproduce it.
- Expected and actual behavior.
- Relevant browser, operating system, or Python version.
- An example URL, ISBN, or document type when relevant.

Avoid including private documents or personal information in bug reports.

## Suggesting Features

Feature suggestions are welcome.

Describe what the feature should do, why it would be useful, and which implementation it applies to.

For larger changes, open an issue first so the proposed implementation can be discussed before development begins.

## Pull Requests

Before submitting a pull request:

- Run the relevant tests.
- Check your changes for unrelated modifications.
- Make sure existing functionality still works.
- Provide a clear description of what changed and why.
- Include test results where applicable.
- Reference related issues if there are any.

Keep pull requests focused on one improvement or fix whenever possible.

All contributions are subject to review. Changes may be discussed or requested for revision before they are merged.

## License and Attribution

By contributing to Phycit, you agree that your contributions will be distributed under the repository's MIT License.

The existing copyright and permission notices must be preserved when redistributing copies or substantial portions of the software.

The MIT License applies to the software code. The Phycit name and logo are not covered by that license. See the repository's README for the project's trademark notice.

## Questions

If you have questions or want to discuss a proposed change, open an issue in the repository.

Thank you for contributing to Phycit.
