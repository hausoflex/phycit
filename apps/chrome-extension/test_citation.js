// Run with: node test_citation.js   (checks the citation rules, dates, names, ISBNs and page reading)
const assert = require("assert");
const C = require("./citation.js");
const {
  formatApa, formatMla, parseAuthor, parseAuthorList, authorsToText, isSearchResultsPage, recordMatchesIsbn,
  looksLikeWebTitle, titlesAgree, googleVolumeMatches, pickCatalogRecord, knownCorrection,
  cleanUrl, toPerson, looksLikeGroup, buildApa, buildMla, toHtml, plain, apaSentenceCase, parseDate,
  sourceNotes, normalizeIsbn, isValidIsbn, toIsbn13, resolveIsbn, buildSourceFromMeta,
} = C;

const cruz = [{ family: "Cruz", given: "Ana" }];

/* ---------- APA 7 ---------- */
// Page titles keep their capitals (APA asks for sentence case, so the notes ask the user to check them).
assert.strictEqual(
  formatApa({ kind: "webpage", title: "Teaching With Primary Sources", authors: cruz, year: 2023, site: "Learning Journal", url: "https://example.org/article" }),
  "Cruz, A. (2023). Teaching With Primary Sources. Learning Journal. https://example.org/article"
);
assert.strictEqual(
  formatApa({ kind: "webpage", title: "Story", authors: cruz, date: { year: 2023, month: 4, day: 2 }, year: 2023, site: "News", url: "https://x.org" }),
  "Cruz, A. (2023, April 2). Story. News. https://x.org"
);
assert.strictEqual(
  formatApa({ kind: "webpage", title: "Story", authors: cruz, date: { year: 2023, month: 4, day: null }, year: 2023, site: "", url: "https://x.org" }),
  "Cruz, A. (2023, April). Story. https://x.org"
);
// No author: the title moves to the front.
assert.strictEqual(
  formatApa({ kind: "webpage", title: "Welcome to Python.org", authors: [], year: null, site: "Python.org", url: "https://www.python.org" }),
  "Welcome to Python.org. (n.d.). Python.org. https://www.python.org"
);
// The site name is not repeated when it is the author.
assert.strictEqual(
  formatApa({ kind: "webpage", title: "Teens and Tech", authors: [toPerson("Pew Research Center")], year: 2023, site: "Pew Research Center", url: "https://x.org" }),
  "Pew Research Center. (2023). Teens and Tech. https://x.org"
);
assert.strictEqual(
  formatApa({ kind: "book", title: "The Practice of Statistics", authors: [{ family: "Starnes", given: "Daren" }], year: 2021, publisher: "W. H. Freeman" }),
  "Starnes, D. (2021). The practice of statistics. W. H. Freeman."
);
assert.strictEqual(
  formatApa({ kind: "book", title: "Head First", authors: [{ family: "Freeman", given: "Eric" }, { family: "Robson", given: "Elisabeth" }], year: 2004, publisher: "O'Reilly" }),
  "Freeman, E., & Robson, E. (2004). Head first. O'Reilly."
);
assert.strictEqual(
  formatApa({ kind: "book", title: "Clean Code: A Handbook of Agile Software Craftsmanship", authors: [{ family: "Martin", given: "Robert C." }], year: 2008, publisher: "Prentice Hall" }),
  "Martin, R. C. (2008). Clean code: A handbook of agile software craftsmanship. Prentice Hall."
);
// Hyphenated given names get hyphenated initials.
assert.strictEqual(
  formatApa({ kind: "book", title: "Being", authors: [{ family: "Sartre", given: "Jean-Paul" }], year: 1943, publisher: "P" }),
  "Sartre, J.-P. (1943). Being. P."
);

/* Sentence case rules */
assert.strictEqual(apaSentenceCase("Clean Code: A Handbook of Agile Software Craftsmanship"), "Clean code: A handbook of agile software craftsmanship");
assert.strictEqual(apaSentenceCase("The Practice of Statistics"), "The practice of statistics");
assert.strictEqual(apaSentenceCase("Welcome to Python.org"), "Welcome to Python.org");
assert.strictEqual(apaSentenceCase("NASA iPhone Guide"), "NASA iPhone guide");
assert.strictEqual(apaSentenceCase("Already sentence case"), "Already sentence case");

/* ---------- MLA 9 ---------- */
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Teaching With Primary Sources", authors: cruz, year: 2023, site: "Learning Journal", url: "https://example.org/article" }),
  'Cruz, Ana. "Teaching With Primary Sources." Learning Journal, 2023, https://example.org/article.'
);
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Story", authors: cruz, date: { year: 2023, month: 4, day: 2 }, year: 2023, site: "News", url: "https://x.org" }),
  'Cruz, Ana. "Story." News, 2 Apr. 2023, https://x.org.'
);
// May, June and July are not abbreviated in MLA.
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Story", authors: cruz, date: { year: 2023, month: 5, day: 9 }, year: 2023, site: "News", url: "https://x.org" }),
  'Cruz, Ana. "Story." News, 9 May 2023, https://x.org.'
);
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Is It Safe?", authors: [], year: 2023, site: "Site", url: "https://e.org/a" }),
  '"Is It Safe?" Site, 2023, https://e.org/a.'
);
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Wow!", authors: [], year: 2023, site: "Site", url: "https://e.org/a" }),
  '"Wow!" Site, 2023, https://e.org/a.'
);
assert.strictEqual(
  formatMla({ kind: "webpage", title: "Teens and Tech", authors: [toPerson("Pew Research Center")], year: 2023, site: "Pew Research Center", url: "https://x.org" }),
  'Pew Research Center. "Teens and Tech." 2023, https://x.org.'
);
assert.strictEqual(
  formatMla({ kind: "book", title: "The Practice of Statistics", authors: [{ family: "Starnes", given: "Daren" }], year: 2021, publisher: "W. H. Freeman" }),
  "Starnes, Daren. The Practice of Statistics. W. H. Freeman, 2021."
);
assert.strictEqual(
  formatMla({ kind: "book", title: "Head First", authors: [{ family: "Freeman", given: "Eric" }, { family: "Robson", given: "Elisabeth" }], year: 2004, publisher: "O'Reilly" }),
  "Freeman, Eric, and Elisabeth Robson. Head First. O'Reilly, 2004."
);
assert.strictEqual(
  formatMla({ kind: "book", title: "Head First", authors: [{ family: "Freeman", given: "Eric" }, { family: "Robson", given: "Elisabeth" }, { family: "Sierra", given: "Kathy" }], year: 2004, publisher: "O'Reilly" }),
  "Freeman, Eric, et al. Head First. O'Reilly, 2004."
);

/* ---------- italics and output ---------- */
assert.strictEqual(
  toHtml(buildApa({ kind: "webpage", title: "Teaching With Primary Sources", authors: cruz, year: 2023, site: "Learning Journal", url: "https://example.org/article" })),
  "Cruz, A. (2023). <em>Teaching With Primary Sources</em>. Learning Journal. https://example.org/article"
);
assert.strictEqual(
  toHtml(buildMla({ kind: "webpage", title: "Teaching With Primary Sources", authors: cruz, year: 2023, site: "Learning Journal", url: "https://example.org/article" })),
  'Cruz, Ana. &quot;Teaching With Primary Sources.&quot; <em>Learning Journal</em>, 2023, https://example.org/article.'
);
assert.strictEqual(
  plain(buildApa({ kind: "book", title: "The Practice of Statistics", authors: [{ family: "Starnes", given: "Daren" }], year: 2021, publisher: "W. H. Freeman" })),
  "Starnes, D. (2021). The practice of statistics. W. H. Freeman."
);
// HTML output escapes page text.
assert.strictEqual(toHtml(buildApa({ kind: "book", title: "A & B <i>", authors: [], year: 2020, publisher: "P" })),
  "<em>A &amp; B &lt;i&gt;</em>. (2020). P.");
// Page text cannot inject italics.
assert.strictEqual(formatApa({ kind: "book", title: "Bad\u0003Title", authors: [], year: 2020, publisher: "P" }),
  "BadTitle. (2020). P.");

/* ---------- dates ---------- */
assert.deepStrictEqual(parseDate("2023-04-02T10:00:00Z"), { year: 2023, month: 4, day: 2 });
assert.deepStrictEqual(parseDate("2023-04"), { year: 2023, month: 4, day: null });
assert.deepStrictEqual(parseDate("April 2, 2023"), { year: 2023, month: 4, day: 2 });
assert.deepStrictEqual(parseDate("2023"), { year: 2023, month: null, day: null });
assert.strictEqual(parseDate(""), null);
assert.strictEqual(parseDate("2023-13-40").month, null);

/* ---------- names ---------- */
assert.deepStrictEqual(parseAuthor("Cruz, Ana"), { family: "Cruz", given: "Ana" });
assert.deepStrictEqual(parseAuthor("Ana Cruz"), { family: "Cruz", given: "Ana" });
assert.strictEqual(toPerson("Ana Cruz").group, undefined);
assert.deepStrictEqual(toPerson("Cruz, Ana"), { family: "Cruz", given: "Ana" });
assert.strictEqual(toPerson("Global Witness").guessed, true);
for (const org of ["Pew Research Center", "The Guardian", "Staff Writer", "Human Rights Watch", "Amnesty International", "Doctors Without Borders", "UNICEF"]) {
  assert.strictEqual(looksLikeGroup(org), true, org);
}
for (const person of ["Robert C. Martin", "Mary Ann Evans", "Jean-Paul Sartre"]) {
  assert.strictEqual(looksLikeGroup(person), false, person);
}
assert.deepStrictEqual(parseAuthorList("Cruz, Ana; Pew Research Center"), [
  { family: "Cruz", given: "Ana" },
  { family: "Pew Research Center", given: "", group: true },
]);
assert.strictEqual(authorsToText(parseAuthorList("Cruz, Ana; Pew Research Center")), "Cruz, Ana; Pew Research Center");

/* ---------- URLs: no tokens, codes, sessions or credentials ---------- */
assert.strictEqual(cleanUrl("https://app.example.com/reset?token=8f2c9a77e1&email=jane%40corp.com"), "https://app.example.com/reset");
assert.strictEqual(cleanUrl("https://intranet.example.org/doc?access_token=abc&session=xyz&id=42"), "https://intranet.example.org/doc?id=42");
assert.strictEqual(cleanUrl("https://user:hunter2@internal.example.net/report"), "https://internal.example.net/report");
assert.strictEqual(cleanUrl("https://site.example/callback?code=4/0AX4XfWh&state=xyz"), "https://site.example/callback");
assert.strictEqual(cleanUrl("https://news.example/a?utm_source=x&id=42#comments"), "https://news.example/a?id=42");
assert.strictEqual(cleanUrl("not a url"), "");

/* ---------- adverts and search pages ---------- */
assert.strictEqual(looksLikeWebTitle("Earn2Trade Discount Code BONUS99 - Get 60% Off"), true);
assert.strictEqual(looksLikeWebTitle("Clean Code: A Handbook of Agile Software Craftsmanship"), false);
assert.strictEqual(looksLikeWebTitle("Save Me"), false);
assert.strictEqual(looksLikeWebTitle("Off the Record"), false);
assert.strictEqual(looksLikeWebTitle("How to Save Energy"), false);
assert.strictEqual(looksLikeWebTitle("Discounted Cash Flow"), false);
assert.strictEqual(isSearchResultsPage("https://www.google.com/search?q=citation+generator"), true);
assert.strictEqual(isSearchResultsPage("https://www.python.org/downloads/"), false);

/* ---------- ISBN ---------- */
assert.strictEqual(normalizeIsbn("978-0-13-235088-4"), "9780132350884");
assert.strictEqual(isValidIsbn("9780132350884"), true);
assert.strictEqual(isValidIsbn("978-0-13-235088-4"), true);
assert.strictEqual(isValidIsbn("0132350882"), true);
assert.strictEqual(isValidIsbn("0132350883"), false);
assert.strictEqual(isValidIsbn("9780132350885"), false);
assert.strictEqual(isValidIsbn("1234567890"), false);     // check digit should be X
assert.strictEqual(isValidIsbn("9770000000003"), false);  // valid check digit, but not a 978/979 ISBN
assert.strictEqual(isValidIsbn("12345"), false);
// Both forms of the same book are compared as ISBN-13.
assert.strictEqual(toIsbn13("0132350882"), "9780132350884");
assert.strictEqual(toIsbn13("978-0-13-235088-4"), "9780132350884");
assert.strictEqual(toIsbn13("9780132350885"), "");
assert.strictEqual(knownCorrection("0132350882").title, "Clean Code: A Handbook of Agile Software Craftsmanship");
assert.strictEqual(knownCorrection("9780134685991"), null);
assert.strictEqual(recordMatchesIsbn({ identifiers: { isbn_10: ["0132350882"] } }, "9780132350884"), true);
assert.strictEqual(recordMatchesIsbn({ identifiers: { isbn_13: ["9780134685991"] } }, "9780132350884"), false);
assert.strictEqual(recordMatchesIsbn({ title: "No identifiers" }, "9780132350884"), false);
assert.strictEqual(googleVolumeMatches({ industryIdentifiers: [{ type: "ISBN_10", identifier: "0132350882" }] }, "9780132350884"), true);
assert.strictEqual(googleVolumeMatches({ industryIdentifiers: [{ type: "ISBN_13", identifier: "9780134685991" }] }, "9780132350884"), false);

assert.strictEqual(titlesAgree("Clean Code", "Clean Code: A Handbook of Agile Software Craftsmanship"), true);
assert.strictEqual(titlesAgree("Clean Code", "Earn2Trade Discount Code BONUS99 Get 60% Off"), false);

const advert = { title: "Earn2Trade Discount Code BONUS99 - Get 60% Off", authors: [] };
const clean = { title: "Clean Code", authors: [{ family: "Martin", given: "Robert C." }] };
assert.strictEqual(pickCatalogRecord([advert, clean]).record.title, "Clean Code");
assert.strictEqual(pickCatalogRecord([advert, clean]).skipped, 1);
assert.strictEqual(pickCatalogRecord([advert]).record, null);
assert.strictEqual(pickCatalogRecord([{ title: "Save Me", authors: [] }]).record.title, "Save Me");

const ok = (value) => ({ ok: true, value });
const failed = { ok: false };
assert.strictEqual(resolveIsbn("9780132350884", failed, failed).type, "unreachable");
assert.strictEqual(resolveIsbn("9780132350884", ok([]), failed).type, "none");
assert.strictEqual(resolveIsbn("9780132350884", ok([advert]), ok(null)).type, "none");
const found = resolveIsbn("9780132350884", ok([advert, clean]), ok(null));
assert.strictEqual(found.type, "found");
assert.strictEqual(found.record.title, "Clean Code");
const fromOpenLibrary = resolveIsbn("9780132350884", failed, ok({ title: "Clean Code", authors: [], year: 2008, publisher: "" }));
assert.strictEqual(fromOpenLibrary.type, "found");
assert.strictEqual(fromOpenLibrary.record.source, "Open Library");

/* ---------- page reading ---------- */
const meta = {
  title: "Teaching With Primary Sources | Learning Journal",
  authors: ["Ana Cruz", "https://example.org/profile"],
  date: "2023-04-02",
  site: "Learning Journal",
  url: "https://example.org/article?token=secret&id=7",
};
const built = buildSourceFromMeta(meta);
// "Ana Cruz" has no comma, so the parser guessed it is a person. The notes ask the user to check it.
assert.deepStrictEqual(built.notes, ["Some names were read as people. Check them, or type an organisation with no comma."]);
assert.strictEqual(built.source.title, "Teaching With Primary Sources");
assert.strictEqual(built.source.url, "https://example.org/article?id=7");
assert.strictEqual(built.source.year, 2023);
assert.deepStrictEqual(built.source.date, { year: 2023, month: 4, day: 2 });
assert.deepStrictEqual(built.source.authors, [{ family: "Cruz", given: "Ana", guessed: true }]);

assert.strictEqual(buildSourceFromMeta({ title: "404 Not Found", authors: [], date: "", site: "", url: "https://x.org/a" }).error, "No such content found.");
assert.strictEqual(buildSourceFromMeta({ title: "example.org", authors: [], date: "", site: "", url: "https://example.org/" }).error, "No such content found.");

const sparse = buildSourceFromMeta({ title: "Save 60% Now Coupon", authors: [], date: "", site: "", url: "https://shop.example/" });
assert.ok(sparse.notes.includes("Page title looks like an advert. Check it."));
assert.ok(sparse.notes.includes("No author found."));
assert.ok(sparse.notes.includes("No date found."));

// Notes follow the style and the fields.
assert.deepStrictEqual(sourceNotes({ kind: "webpage", title: "Teaching with primary sources", authors: cruz, year: 2023 }, "APA 7"), []);
assert.deepStrictEqual(sourceNotes({ kind: "book", title: "Clean Code", authors: [], year: null }, "APA 7"), [
  "No author found.", "No date found.", "APA style lowercases: Code. Check for proper nouns.",
]);
assert.deepStrictEqual(sourceNotes({ kind: "webpage", title: "Clean Code", authors: [], year: null }, "APA 7"), [
  "No author found.", "No date found.", "Check these capitals for APA sentence case: Code. Keep proper nouns capitalised.",
]);
assert.deepStrictEqual(sourceNotes({ kind: "book", title: "Clean Code", authors: [], year: null }, "MLA 9"), ["No author found.", "No date found."]);

/* Site suffixes are removed from titles when the site name is known. */
assert.strictEqual(buildSourceFromMeta({ title: "Teaching With Primary Sources | Learning Journal", authors: [], date: "2023", site: "Learning Journal", url: "https://example.org/a" }).source.title,
  "Teaching With Primary Sources");
assert.strictEqual(buildSourceFromMeta({ title: "Teaching With Primary Sources - Learning Journal", authors: [], date: "2023", site: "Learning Journal", url: "https://example.org/a" }).source.title,
  "Teaching With Primary Sources");
assert.strictEqual(buildSourceFromMeta({ title: "Stats | Only Part", authors: [], date: "2023", site: "", url: "https://example.org/a" }).source.title,
  "Stats | Only Part");

/* ---------- rules added in the last pass ---------- */

// MLA title case: only all-lower or all-capital titles are converted.
assert.strictEqual(C.mlaTitleCase("the practice of statistics"), "The Practice of Statistics");
assert.strictEqual(C.mlaTitleCase("CLEAN CODE"), "Clean Code");
assert.strictEqual(C.mlaTitleCase("a tale of two cities"), "A Tale of Two Cities");
assert.strictEqual(C.mlaTitleCase("Teaching With Primary Sources"), "Teaching With Primary Sources");
assert.strictEqual(formatMla({ kind: "book", title: "the practice of statistics", authors: cruz, year: 2021, publisher: "W. H. Freeman" }),
  "Cruz, Ana. The Practice of Statistics. W. H. Freeman, 2021.");
assert.strictEqual(formatMla({ kind: "webpage", title: "STUDENTS SPEAK", authors: [], year: 2023, site: "Site", url: "https://e.org/a" }),
  '"Students Speak." Site, 2023, https://e.org/a.');

// APA sentence case for all-capital titles.
assert.strictEqual(apaSentenceCase("CLEAN CODE"), "Clean code");
assert.strictEqual(apaSentenceCase("Learning Python Basics"), "Learning python basics");
assert.deepStrictEqual(C.apaLowered("Learning Python Basics"), ["Python", "Basics"]);
assert.deepStrictEqual(C.apaLowered("Already sentence case"), []);

// Editions: APA in parentheses after the title; MLA before the publisher.
assert.strictEqual(formatApa({ kind: "book", title: "Head First", authors: [{ family: "Freeman", given: "Eric" }], year: 2004, publisher: "O'Reilly", edition: "2nd" }),
  "Freeman, E. (2004). Head first (2nd ed.). O'Reilly.");
assert.strictEqual(formatMla({ kind: "book", title: "Head First", authors: [{ family: "Freeman", given: "Eric" }], year: 2004, publisher: "O'Reilly", edition: "2nd" }),
  "Freeman, Eric. Head First. 2nd ed., O'Reilly, 2004.");
assert.strictEqual(C.editionLabel(""), "");

// The publisher is left out when it is the author.
assert.strictEqual(formatApa({ kind: "book", title: "Teens and tech", authors: [toPerson("Pew Research Center")], year: 2020, publisher: "Pew Research Center" }),
  "Pew Research Center. (2020). Teens and tech.");
assert.strictEqual(formatMla({ kind: "book", title: "Teens and tech", authors: [toPerson("Pew Research Center")], year: 2020, publisher: "Pew Research Center" }),
  "Pew Research Center. Teens and tech. 2020.");

// Notes: lowercased words are named; all-capital titles and guessed names are flagged.
assert.deepStrictEqual(sourceNotes({ kind: "book", title: "Learning Python Basics", authors: cruz, year: 2023 }, "APA 7"),
  ["APA style lowercases: Python, Basics. Check for proper nouns."]);
assert.deepStrictEqual(sourceNotes({ kind: "book", title: "CLEAN CODE", authors: cruz, year: 2023 }, "APA 7"),
  ["The title was all capitals. It is set in APA sentence case; check proper nouns."]);
assert.deepStrictEqual(sourceNotes({ title: "clean code", authors: cruz, year: 2023 }, "MLA 9"),
  ["The title was all one case. It is set in MLA title case; check the capitals."]);
assert.deepStrictEqual(sourceNotes({ title: "Teaching With Primary Sources", authors: [{ family: "Witness", given: "Global", guessed: true }], year: 2023 }, "MLA 9"),
  ["Some names were read as people. Check them, or type an organisation with no comma."]);

/* A name at the end of a title is pointed out, never moved into the author or out of the title. */
const kafka = buildSourceFromMeta({ title: "Metamorphosis by Franz Kafka", authors: [], date: "", site: "Project Gutenberg", url: "https://www.gutenberg.org/ebooks/5200" });
assert.strictEqual(kafka.source.title, "Metamorphosis by Franz Kafka");
assert.deepStrictEqual(kafka.source.authors, []);
assert.strictEqual(formatApa(kafka.source), "Metamorphosis by Franz Kafka. (n.d.). Project Gutenberg. https://www.gutenberg.org/ebooks/5200");
assert.strictEqual(formatMla(kafka.source), '"Metamorphosis by Franz Kafka." Project Gutenberg, https://www.gutenberg.org/ebooks/5200.');
assert.deepStrictEqual(C.sourceNotes(kafka.source, "APA 7"), [
  "No author found.",
  'The title ends with "by Franz Kafka". If that is the author, add it to Author(s) and remove it from the title.',
  "No date found.",
  "Check these capitals for APA sentence case: Franz, Kafka. Keep proper nouns capitalised.",
]);
assert.deepStrictEqual(buildSourceFromMeta({ title: "Living by Faith Alone", authors: [], date: "", site: "", url: "https://x.org/a" }).source.authors, []);
assert.strictEqual(buildSourceFromMeta({ title: "Living by Faith", authors: ["Cruz, Ana"], date: "", site: "", url: "https://x.org/a" }).source.title, "Living by Faith");

/* Capitals are flagged only in a title that looks like title case. Sentence-case headlines are not flagged,
   because their capitals are proper nouns. The curly apostrophe is kept in the flagged words. */
assert.deepStrictEqual(C.sourceNotes({ kind: "webpage", title: "Teaching With Primary Sources", authors: cruz, year: 2023 }, "APA 7"),
  ["Check these capitals for APA sentence case: With, Primary, Sources. Keep proper nouns capitalised."]);
assert.deepStrictEqual(C.sourceNotes({ kind: "webpage", title: "Trayvon Martin\u2019s mother, Sybrina Fulton, qualifies to run for elected office", authors: cruz, year: 2023 }, "APA 7"), []);
assert.deepStrictEqual(C.sourceNotes({ kind: "webpage", title: "Star \u2019Murder\u2019 Trial Dates", authors: cruz, year: 2023 }, "APA 7"),
  ["Check these capitals for APA sentence case: Murder\u2019, Trial, Dates. Keep proper nouns capitalised."]);

console.log("all citation tests passed");
