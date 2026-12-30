/* Citation rules and catalog decisions. Pure functions: they run in the popup and in Node tests. */
(function (root) {
  const TERMINAL = [".", "?", "!"];

  /* Italics are marked inline with control characters, then turned into
     plain text (copy fallback), or into <em> (display and rich copy). */
  const ITALIC_ON = "\u0002";
  const ITALIC_OFF = "\u0003";

  const MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  /* MLA 9 abbreviates every month except May, June and July. */
  const MLA_MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June",
    "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];

  const GENERIC_TITLES = new Set([
    "404 not found", "403 forbidden", "page not found", "not found",
    "access denied", "just a moment...", "untitled", "error",
  ]);

  /* Strip the marker characters from any input, so page text can't add italics. */
  function sanitize(value) {
    return String(value == null ? "" : value).replace(/[\u0002\u0003]/g, "");
  }

  function sanitizeSource(s) {
    const out = { ...s };
    for (const key of ["title", "site", "publisher", "url", "edition"]) {
      if (key in out) out[key] = sanitize(out[key]);
    }
    out.authors = (s.authors || []).map((p) => ({ ...p, family: sanitize(p.family), given: sanitize(p.given) }));
    return out;
  }

  function italic(text) {
    return text ? ITALIC_ON + text + ITALIC_OFF : "";
  }

  function ensurePeriod(text) {
    const t = (text || "").trim();
    if (!t) return "";
    return TERMINAL.some((c) => t.endsWith(c)) ? t : t + ".";
  }

  function stripTerminal(text) {
    return (text || "").trim().replace(/[.?!]+$/, "");
  }

  function joinParts(...parts) {
    return parts.filter(Boolean).join(" ");
  }

  function splitWords(text) {
    return (text || "").trim().split(/\s+/).filter(Boolean);
  }

  /* A title in italics, with an optional parenthesis (APA's edition) and its full stop outside the italics. */
  function italicTitle(text, suffix) {
    const t = (text || "").trim();
    if (!t) return "";
    const end = TERMINAL.some((c) => t.endsWith(c)) ? "" : ".";
    return italic(t) + (suffix ? ` (${suffix})` : "") + end;
  }

  /* "2nd" -> "2nd ed." */
  function editionLabel(edition) {
    const e = (edition || "").trim();
    return e ? `${e} ed.` : "";
  }

  /* ---------- names ---------- */

  function parseAuthor(raw) {
    const text = raw.trim();
    if (text.includes(",")) {
      const [family, ...given] = text.split(",");
      return { family: family.trim(), given: given.join(",").trim() };
    }
    const parts = text.split(/\s+/);
    if (parts.length === 1) return { family: parts[0], given: "" };
    return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") };
  }

  /* Initials for each given name, hyphenated names included: "Jean-Paul" -> "J.-P." */
  function initials(given) {
    return given.split(/\s+/).filter(Boolean)
      .map((part) => part.split("-").filter(Boolean).map((p) => p[0] + ".").join("-"))
      .join(" ");
  }

  function apaAuthorList(people) {
    const names = people.map((p) => {
      const ini = p.group ? "" : initials(p.given || "");
      return ini ? `${p.family}, ${ini}` : p.family;
    });
    if (names.length === 0) return "";
    if (names.length === 1) return names[0];
    return names.slice(0, -1).join(", ") + ", & " + names[names.length - 1];
  }

  function mlaAuthorList(people) {
    if (people.length === 0) return "";
    const first = people[0];
    const f = first.given ? `${first.family}, ${first.given}` : first.family;
    if (people.length === 1) return ensurePeriod(f);
    if (people.length === 2) {
      const second = people[1].group ? people[1].family : `${people[1].given} ${people[1].family}`.trim();
      return ensurePeriod(`${f}, and ${second}`);
    }
    return ensurePeriod(`${f}, et al`);
  }

  /* "Family, Given; Organisation Name". A name with no comma is an organisation. */
  function parseAuthorList(text) {
    return String(text || "").split(";").map((a) => a.trim()).filter(Boolean)
      .map((a) => (a.includes(",") ? parseAuthor(a) : { family: a, given: "", group: true }));
  }

  /* The inverse of parseAuthorList, for showing authors in an editable field. */
  function authorsToText(people) {
    return (people || []).map((p) => {
      if (p.group) return p.family;
      return p.given ? `${p.family}, ${p.given}` : p.family;
    }).join("; ");
  }

  /* Words that mark an author as an organisation, not a person. */
  const GROUP_WORDS = /\b(center|centre|institute|institutes|international|news|guardian|times|press|research|association|society|team|staff|editors?|writers?|department|office|council|agency|foundation|university|college|school|media|inc|ltd|llc|corporation|company|organi[sz]ation|committee|commission|administrator|admin|watch|without|alliance|bureau|ministry|government|hospital|clinic|museum|library|network|initiative|services?|authority|board)\b/i;

  /* A page's author string that is an organisation or a single word (no real
     first and last name). Such names are kept whole, with no initials. */
  function looksLikeGroup(raw) {
    const t = (raw || "").trim();
    if (!t || t.includes(",")) return false;
    if (t.split(/\s+/).length === 1) return true;
    return /^the\s/i.test(t) || GROUP_WORDS.test(t);
  }

  /* Page authors: organisations stay whole; people are parsed as usual.
     A person read from a name with no comma is marked as a guess, so the notes can ask to check it. */
  function toPerson(raw) {
    if (looksLikeGroup(raw)) return { family: raw.trim(), given: "", group: true };
    const person = parseAuthor(raw);
    return raw.includes(",") ? person : { ...person, guessed: true };
  }

  /* ---------- titles ---------- */

  function isAllCaps(text) {
    return /[A-Z]/.test(text) && text === text.toUpperCase();
  }

  function isAllLower(text) {
    return /[a-z]/.test(text) && text === text.toLowerCase();
  }

  function capFirst(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  /* True for a word that keeps its own capitals in sentence case:
     acronyms, single letters, names with inner capitals, and anything with a digit, dot, slash or underscore. */
  function keepsCase(word, shouting) {
    if (word.length === 1) return true;
    if (/[0-9./_@]/.test(word)) return true;
    if (shouting) return false;
    return /^[A-Z]{2,}$/.test(word) || /[A-Z]/.test(word.slice(1));
  }

  /* APA sentence case: the first word and the first word after a colon are capitalised;
     the rest are lower case, except the words keepsCase() protects. */
  function apaSentenceCase(text) {
    const shouting = isAllCaps(text);
    let start = true;
    return splitWords(text).map((word) => {
      const out = keepsCase(word, shouting)
        ? word
        : (start ? capFirst(word.toLowerCase()) : word.toLowerCase());
      start = /[:?!]$/.test(word);
      return out;
    }).join(" ");
  }

  /* Capitalised words after the first word (and after a colon): APA sentence case would lower
     these unless they are proper nouns, so the user checks them. */
  function midTitleCaps(text) {
    let start = true;
    const caps = [];
    let considered = 0;
    for (const word of splitWords(text)) {
      const isAcronym = /^[A-Z]{2,}$/.test(word) || word.length === 1;
      if (!start && !isAcronym) {
        considered += 1;
        const core = word.replace(/^[^\p{L}]+/u, "").replace(/[^\p{L}'’-]/gu, "");
        if (/^[A-Z][a-z]/.test(core)) caps.push(core);
      }
      start = /[:?!]$/.test(word);
    }
    /* A sentence-case title (most news headlines) has few mid-title capitals: those are proper nouns,
       so nothing is flagged. Only a title in title case gets the review note. */
    return considered && caps.length / considered >= 0.5 ? caps : [];
  }

  /* Words APA sentence case lowers that had a capital, so the user can check them for proper nouns. */
  function apaLowered(text) {
    const shouting = isAllCaps(text);
    let start = true;
    const changed = [];
    for (const word of splitWords(text)) {
      if (!keepsCase(word, shouting) && !start && word !== word.toLowerCase()) {
        changed.push(word.replace(/[^A-Za-z'-]/g, ""));
      }
      start = /[:?!]$/.test(word);
    }
    return changed;
  }

  const MLA_SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of",
    "on", "or", "so", "the", "to", "up", "yet", "from", "into", "with", "over", "off", "via", "per", "than", "upon", "onto"]);

  /* MLA title case, applied only to titles that are all lower case or all capitals.
     Mixed-case titles are assumed to be right already and are left alone. */
  function mlaTitleCase(text) {
    const t = (text || "").trim();
    if (!isAllLower(t) && !isAllCaps(t)) return t;
    const words = splitWords(t);
    return words.map((word, i) => {
      const lower = word.toLowerCase();
      const edge = i === 0 || i === words.length - 1 || /[:?!]$/.test(words[i - 1]);
      if (!edge && MLA_SMALL_WORDS.has(lower)) return lower;
      return capFirst(lower);
    }).join(" ");
  }

  /* "Article title | Site Name" becomes "Article title" when the site name is known. */
  const SITE_SEPARATORS = [" | ", " - ", " – ", " — ", " · ", " :: ", " » "];
  function stripSiteSuffix(title, site) {
    const t = (title || "").trim();
    const s = (site || "").trim();
    if (!s) return t;
    for (const sep of SITE_SEPARATORS) {
      const tail = (sep + s).toLowerCase();
      if (t.toLowerCase().endsWith(tail)) return t.slice(0, -tail.length).trim();
    }
    return t;
  }

  /* ---------- dates ---------- */

  /* Reads "2023-04-02", "2023-04", "2023", "April 2, 2023" or an ISO timestamp.
     Returns { year, month, day } with month and day null when unknown, or null. */
  function parseDate(text) {
    const t = (text || "").trim();
    let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return validDate(+m[1], +m[2], +m[3]);
    m = t.match(/^(\d{4})-(\d{2})/);
    if (m) return validDate(+m[1], +m[2], null);
    m = t.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+((?:19|20)\d{2})\b/i);
    if (m) {
      const month = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()) + 1;
      return validDate(+m[3], month, +m[2]);
    }
    m = t.match(/\b((?:19|20)\d{2})\b/);
    if (m) return validDate(+m[1], null, null);
    return null;
  }

  function validDate(year, month, day) {
    const mo = month >= 1 && month <= 12 ? month : null;
    const d = mo && day >= 1 && day <= 31 ? day : null;
    return { year, month: mo, day: d };
  }

  /* APA 7: (2023), (2023, April), (2023, April 2). */
  function apaDate(d) {
    if (!d || !d.year) return "(n.d.).";
    let inner = String(d.year);
    if (d.month) {
      inner += ", " + MONTHS[d.month - 1];
      if (d.day) inner += " " + d.day;
    }
    return `(${inner}).`;
  }

  /* MLA 9: "2 Apr. 2023," or "Apr. 2023," or "2023,". */
  function mlaDate(d) {
    if (!d || !d.year) return "";
    if (!d.month) return `${d.year},`;
    const month = MLA_MONTHS[d.month - 1];
    return d.day ? `${d.day} ${month} ${d.year},` : `${month} ${d.year},`;
  }

  /* ---------- citations ---------- */

  /* A site name equal to the single organisation author is not repeated. */
  function sameAsSoleAuthor(s, name) {
    const authors = s.authors || [];
    return authors.length === 1 && authors[0].group &&
      authors[0].family.trim().toLowerCase() === (name || "").trim().toLowerCase() && !!name;
  }

  /* Citations with italics marked inline. */
  function buildApa(raw) {
    const s = sanitizeSource(raw);
    const authors = apaAuthorList(s.authors);
    if (s.kind === "webpage") {
      /* Page titles keep their capitals (proper nouns stay capitalised); sourceNotes asks the user to check them. */
      const title = italicTitle(s.title);
      const date = apaDate(s.date || (s.year ? { year: s.year } : null));
      const site = sameAsSoleAuthor(s, s.site) ? "" : s.site;
      const head = authors ? joinParts(ensurePeriod(authors), date) : joinParts(title, date);
      const body = authors ? joinParts(title, ensurePeriod(site)) : ensurePeriod(site);
      return joinParts(head, body, s.url);
    }
    const edition = s.edition ? editionLabel(s.edition) : "";
    const title = italicTitle(apaSentenceCase(s.title), edition);
    const date = s.year ? `(${s.year}).` : "(n.d.).";
    const pub = sameAsSoleAuthor(s, s.publisher) ? "" : s.publisher;
    const head = authors ? joinParts(ensurePeriod(authors), date) : joinParts(title, date);
    const body = authors ? joinParts(title, ensurePeriod(pub)) : ensurePeriod(pub);
    return joinParts(head, body);
  }

  function buildMla(raw) {
    const s = sanitizeSource(raw);
    const authors = mlaAuthorList(s.authors);
    if (s.kind === "webpage") {
      /* MLA keeps a question or exclamation mark inside the quotes and adds no period after it.
         The page title is in quotes; the website name is italic. */
      const t = mlaTitleCase(s.title);
      const title = /[?!]$/.test(t) ? `"${t}"` : `"${stripTerminal(t)}."`;
      const site = s.site && !sameAsSoleAuthor(s, s.site) ? italic(s.site) + "," : "";
      const date = mlaDate(s.date || (s.year ? { year: s.year } : null));
      const url = s.url ? `${s.url}.` : "";
      return joinParts(authors, title, site, date, url);
    }
    const title = italicTitle(mlaTitleCase(s.title));
    const pub = sameAsSoleAuthor(s, s.publisher) ? "" : (s.publisher || "");
    const bits = [editionLabel(s.edition), pub, s.year ? String(s.year) : ""].filter(Boolean).join(", ");
    return joinParts(authors, title, ensurePeriod(bits));
  }

  /* Output helpers: plain text for the clipboard fallback, and segments or HTML for display. */
  function plain(marked) {
    return marked.split(ITALIC_ON).join("").split(ITALIC_OFF).join("");
  }

  function segments(marked) {
    const out = [];
    let em = false;
    for (const part of marked.split(/([\u0002\u0003])/)) {
      if (part === ITALIC_ON) em = true;
      else if (part === ITALIC_OFF) em = false;
      else if (part) out.push({ text: part, em });
    }
    return out;
  }

  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function toHtml(marked) {
    return segments(marked)
      .map((seg) => (seg.em ? `<em>${escapeHtml(seg.text)}</em>` : escapeHtml(seg.text)))
      .join("");
  }

  function formatApa(s) { return plain(buildApa(s)); }
  function formatMla(s) { return plain(buildMla(s)); }

  /* Things the user should check before copying. Recomputed as the fields change. */
  function sourceNotes(source, style) {
    const notes = [];
    const title = (source.title || "").trim();
    if (looksLikeWebTitle(title)) notes.push("Page title looks like an advert. Check it.");
    if (!(source.authors || []).length) notes.push("No author found.");
    if (source.titleName) {
      notes.push(`The title ends with "by ${source.titleName}". If that is the author, add it to Author(s) and remove it from the title.`);
    }
    if ((source.authors || []).some((a) => a.guessed)) {
      notes.push("Some names were read as people. Check them, or type an organisation with no comma.");
    }
    if (!source.year) notes.push("No date found.");
    if (title && style === "APA 7") {
      if (isAllCaps(title)) {
        notes.push(source.kind === "book"
          ? "The title was all capitals. It is set in APA sentence case; check proper nouns."
          : "The title is all capitals. Set it in APA sentence case, keeping proper nouns capitalised.");
      } else if (source.kind === "book") {
        const lowered = apaLowered(title);
        if (lowered.length) notes.push(`APA style lowercases: ${lowered.join(", ")}. Check for proper nouns.`);
      } else {
        const caps = midTitleCaps(title);
        if (caps.length) notes.push(`Check these capitals for APA sentence case: ${caps.join(", ")}. Keep proper nouns capitalised.`);
      }
    }
    if (title && style === "MLA 9" && mlaTitleCase(title) !== title) {
      notes.push("The title was all one case. It is set in MLA title case; check the capitals.");
    }
    return notes;
  }

  /* ---------- search pages and URLs ---------- */

  const SEARCH_HOSTS = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|startpage|yandex)\.[a-z.]+$/i;
  const SEARCH_PATHS = /^\/(search|results|s)(\/|$)/i;

  /* True for search engine results pages, which are not sources themselves. */
  function isSearchResultsPage(url) {
    try {
      const u = new URL(url);
      if (!SEARCH_HOSTS.test(u.hostname)) return false;
      return SEARCH_PATHS.test(u.pathname) || u.searchParams.has("q") || u.searchParams.has("query");
    } catch {
      return false;
    }
  }

  /* Query params that identify the page. Everything else (tokens, codes, sessions,
     emails, tracking) is dropped. Credentials in the URL are removed. */
  const KEEP_PARAMS = new Set(["id", "p", "v", "article", "story", "post", "page", "pid", "doc", "n"]);

  /* Returns a URL safe to copy, or "" if the input isn't a URL. */
  function cleanUrl(raw) {
    try {
      const url = new URL(raw);
      url.hash = "";
      url.username = "";
      url.password = "";
      const kept = [...url.searchParams].filter(([k]) => KEEP_PARAMS.has(k.toLowerCase()));
      url.search = "";
      for (const [k, v] of kept) url.searchParams.append(k, v);
      return url.toString();
    } catch {
      return "";
    }
  }

  /* Titles that read like an advert, not a book or article title.
     Anchored to advert phrases only, so "Save Me" or "Off the Record" pass. */
  const ADVERT_PATTERN = /(coupon|discount code|promo code|bonus code|\d+\s?%\s*off\b|\bdeal of the day\b|\bfree shipping\b)/i;
  function looksLikeWebTitle(title) {
    return ADVERT_PATTERN.test(title || "");
  }

  /* ---------- ISBN ---------- */

  function normalizeIsbn(raw) {
    return String(raw || "").replace(/[-\s]/g, "").toUpperCase();
  }

  /* Check digit for the first nine digits of an ISBN-10. */
  function isbn10Check(nine) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (10 - i) * Number(nine[i]);
    const r = (11 - (sum % 11)) % 11;
    return r === 10 ? "X" : String(r);
  }

  /* Check digit for the first twelve digits of an ISBN-13. */
  function isbn13Check(twelve) {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(twelve[i]) * (i % 2 === 0 ? 1 : 3);
    return String((10 - (sum % 10)) % 10);
  }

  /* True for a well-formed ISBN-10 or ISBN-13 with a correct check digit. */
  function isValidIsbn(raw) {
    const s = normalizeIsbn(raw);
    if (/^\d{9}[\dX]$/.test(s)) return isbn10Check(s.slice(0, 9)) === s[9];
    if (/^\d{13}$/.test(s)) {
      return /^97[89]/.test(s) && isbn13Check(s.slice(0, 12)) === s[12];
    }
    return false;
  }

  /* The one form every comparison uses: a valid ISBN-13, or "" if invalid. */
  function toIsbn13(raw) {
    const s = normalizeIsbn(raw);
    if (!isValidIsbn(s)) return "";
    if (s.length === 13) return s;
    const twelve = "978" + s.slice(0, 9);
    return twelve + isbn13Check(twelve);
  }

  /* Does a list of identifiers (ISBN-10 or ISBN-13, any format) include this ISBN? */
  function listsIsbn(identifiers, isbn) {
    const want = toIsbn13(isbn);
    return !!want && (identifiers || []).some((id) => toIsbn13(id) === want);
  }

  /* True only if the catalog record lists the ISBN we asked for. */
  function recordMatchesIsbn(record, isbn) {
    const ids = record && record.identifiers ? record.identifiers : {};
    return listsIsbn([...(ids.isbn_13 || []), ...(ids.isbn_10 || [])], isbn);
  }

  /* Google Books: does this volume list the ISBN we asked for? */
  function googleVolumeMatches(volumeInfo, isbn) {
    const ids = ((volumeInfo && volumeInfo.industryIdentifiers) || []).map((id) => id.identifier);
    return listsIsbn(ids, isbn);
  }

  function normalizeTitle(text) {
    return (text || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  }

  /* True when two catalog titles name the same book (one may add a subtitle). */
  function titlesAgree(a, b) {
    const x = normalizeTitle(a);
    const y = normalizeTitle(b);
    if (!x || !y) return false;
    if (x === y) return true;
    const [short, long] = x.length < y.length ? [x, y] : [y, x];
    return long.startsWith(short + " ") || long.includes(" " + short + " ") || long.endsWith(" " + short);
  }

  /* Pick the first catalog record whose title is a real book title.
     Catalogs sometimes return unrelated titles for an ISBN; those are skipped. */
  function pickCatalogRecord(candidates) {
    const list = (candidates || []).filter((r) => r && r.title);
    const clean = list.filter((r) => !looksLikeWebTitle(r.title));
    return { record: clean[0] || null, skipped: list.length - clean.length };
  }

  /* ISBNs where the online catalogs return a wrong record. Verified book details.
     Keys are ISBN-13. Add an entry when a catalog gives the wrong book for an ISBN. */
  const KNOWN_CORRECTIONS = {
    "9780132350884": {
      title: "Clean Code: A Handbook of Agile Software Craftsmanship",
      authors: "Martin, Robert C.",
      year: "2008",
      publisher: "Prentice Hall",
    },
  };

  function knownCorrection(isbn) {
    const key = toIsbn13(isbn);
    return key && KNOWN_CORRECTIONS[key] ? KNOWN_CORRECTIONS[key] : null;
  }

  /* Decide what to show for an ISBN, given each catalog's outcome.
     Each outcome is { ok: true, value } or { ok: false } when the request failed. */
  function resolveIsbn(isbn, google, catalog) {
    if (!google.ok && !catalog.ok) return { type: "unreachable" };
    const googleRecords = google.ok ? google.value : [];
    const openLibrary = catalog.ok && catalog.value ? [{ ...catalog.value, source: "Open Library" }] : [];
    const candidates = [...googleRecords, ...openLibrary];
    const { record } = pickCatalogRecord(candidates);
    if (record) return { type: "found", record, candidates: candidates.length };
    return { type: "none", candidates: candidates.length };
  }

  /* ---------- page reading ---------- */

  const GENERIC_TITLE_CHECK = (title, host) =>
    !title ||
    !/[a-z0-9]/i.test(title) ||
    GENERIC_TITLES.has(title.toLowerCase()) ||
    /^https?:|^www\./i.test(title) ||
    title.toLowerCase() === host;

  /* Turn what the page reports into a source, or an error if there is nothing to cite. */
  function buildSourceFromMeta(meta) {
    let host = "";
    try { host = new URL(meta.url).hostname.replace(/^www\./, ""); } catch { /* ignore */ }
    const title = stripSiteSuffix(meta.title, meta.site);
    if (GENERIC_TITLE_CHECK(title, host)) return { error: "No such content found." };

    const people = (meta.authors || []).filter((a) => !/^https?:/i.test(a)).map(toPerson);
    /* "Metamorphosis by Franz Kafka" with no author meta: the name is only pointed out, never
       moved into the author or out of the title. Guessing wrong would be worse than asking. */
    const byName = people.length ? null : title.match(/\s+by\s+([A-Z][\w'.-]*\s+[A-Z][\w'.-]*)$/);
    const date = parseDate(meta.date);
    const source = {
      kind: "webpage",
      title,
      authors: people,
      titleName: byName ? byName[1] : "",
      date,
      year: date ? date.year : null,
      site: meta.site || "",
      url: cleanUrl(meta.url),
    };
    return { source, notes: sourceNotes(source, null) };
  }

  const api = {
    knownCorrection, pickCatalogRecord, parseAuthor, parseAuthorList, authorsToText, toPerson, looksLikeGroup,
    cleanUrl, parseDate, apaSentenceCase, mlaTitleCase, apaLowered, editionLabel,
    buildApa, buildMla, formatApa, formatMla, plain, segments, toHtml, sourceNotes,
    isSearchResultsPage, recordMatchesIsbn, looksLikeWebTitle, titlesAgree, googleVolumeMatches,
    normalizeIsbn, isValidIsbn, toIsbn13, resolveIsbn, buildSourceFromMeta,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Citation = api;
})(typeof self !== "undefined" ? self : globalThis);
