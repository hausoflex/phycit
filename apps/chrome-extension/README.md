# Phycit for Chrome

This is the primary Phycit app and the one under active development.

Cite the page you're on in APA 7 or MLA 9, in one click. Look up a book by ISBN.

## Install (developer mode)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Pin Phycit from the puzzle icon, then open any web page and click it.

## What it does

- Reads the title, authors, date, and site name from the page's metadata. A site-name suffix ("Article | Site") is removed from the title.
- Formats the citation in APA 7 or MLA 9.
  - APA: book titles in sentence case; page titles keep their capitals and are flagged for review; the full date when the page gives one; the site name and publisher left out when they are the author; editions in parentheses such as "(2nd ed.)".
  - MLA: title-case titles, the date as "2 Apr. 2023", italic site names, editions such as "2nd ed.".
  - Italics are kept when you copy into a word processor. Apps that take only plain text get the plain version.
- Shows the title and authors under the citation so you can correct them. The citation and its notes update as you type.
- Flags what needs checking: names read as people, words APA lowercased (so you can check for proper nouns), and all-capital titles.
- Lists what to check under the citation. Nothing is invented: a missing author or date is a note, not a guess.
- Looks up a book by ISBN in Google Books and Open Library. Accepts ISBN-10 and ISBN-13, with or without hyphens. The check digit is verified first, and both forms are matched as the same book.
- Copied URLs keep only the parameters that identify the page. Tokens, codes, sessions, emails, tracking tags and `user:pass@` credentials are removed.

Phycit reads the page only when you open the popup. It doesn't track your browsing, and it stores nothing.

## Tests

Everything:

```console
npm install
npx playwright install chromium
npm test
```

Logic only (citation rules, dates, names, URLs, ISBNs, page reading), no browser needed:

```console
node test_citation.js
```

Popup (real Chromium, with a stubbed `chrome` API and stubbed catalog responses):

```console
node test_popup.js
```

Pass a folder as the argument to save screenshots of each state.

## Known limits

- APA sentence case and MLA title case are rules, not a dictionary. Phycit can't tell proper nouns from common words, so page titles keep their capitals and the notes list the words to check. Book titles from catalogs are lowercased, and those words are listed too. A capital-only title ("NASA FACTS") can't show which words are acronyms.
- A name with no comma is read as an organisation. A two-word name with no comma is read as a person and flagged. A page with no author and a title ending "… by Franz Kafka" gets a note, not an automatic author. Add the name yourself if it is right, and remove it from the title. Use "Family, Given" for people and an unpunctuated name for organisations, in the Author(s) field.
- Book data comes from the catalogs. The edition is not in the catalog data, so type it in the Edition field. When a catalog is wrong, add the ISBN to `KNOWN_CORRECTIONS` in `citation.js`.
- A page with no metadata may give a title that is not quite right. Check it before you copy.
- The browser tests use a stubbed `chrome` API. Check the extension once in Chrome before you rely on it.

MIT licensed. See [LICENSE](../../LICENSE).
