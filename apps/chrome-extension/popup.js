/* Phycit popup: reads the page, shows the citation, and copies it. */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const ICONS = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  };

  let style = "APA 7";
  let current = null; // { kind, source, notes, citation, html, segments }
  let busy = false;
  let lookupId = 0; // only the newest ISBN lookup may update the panel

  /* ---------- small DOM helpers ---------- */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function icon(name) {
    const span = el("span", "state-icon");
    span.innerHTML = ICONS[name] || "";
    return span;
  }

  let sayTimer = null;
  const DEFAULT_TAGLINE = "Citations are one click away.";

  /* Header: the title is the message, the line under it is the detail. */
  function say({ title, lines = [], tone = "info", timeout = 0 }) {
    const heading = $("brand-title");
    heading.textContent = title || "Phycit";
    heading.className = `tone-${tone}`;
    $("tagline").textContent = lines.filter(Boolean).join(" ") || DEFAULT_TAGLINE;
    clearTimeout(sayTimer);
    if (timeout) sayTimer = setTimeout(hideSay, timeout);
  }

  function hideSay() {
    const heading = $("brand-title");
    heading.textContent = "Phycit";
    heading.className = "";
    $("tagline").textContent = DEFAULT_TAGLINE;
  }

  function setStatus(text, tone = "") {
    if (!text) return hideSay();
    if (tone === "error") return say({ title: text, tone: "error" });
    if (tone === "ok") return say({ title: text, tone: "ok", timeout: 2800 });
    if (tone === "busy") return;
    say({ title: text, tone: "info" });
  }

  function panel(...nodes) {
    $("panel").replaceChildren(...nodes);
  }

  /* Draws citation segments as text; italic segments become <em>. Nothing here is a link. */
  function appendCitation(parent, segments) {
    for (const seg of segments) {
      parent.append(seg.em ? el("em", null, seg.text) : document.createTextNode(seg.text));
    }
  }

  /* ---------- panel states ---------- */

  function renderLoading(text) {
    hideSay();
    const card = el("section", "card");
    const skeleton = el("div", "skeleton");
    skeleton.append(el("div", "sk w60"), el("div", "sk"), el("div", "sk w90"));
    card.append(el("div", "card-label", text), skeleton);
    panel(card);
    setStatus(text, "busy");
  }

  /* A plain card with an icon, for states that aren't errors (no bubble, no logo). */
  function renderStateCard({ icon: name, title, body, action }) {
    current = null;
    hideSay();
    const card = el("section", "card state");
    card.append(icon(name), el("h2", null, title), el("p", null, body));
    if (action) {
      const button = el("button", "btn ghost", action.label);
      button.type = "button";
      button.addEventListener("click", action.run);
      card.append(button);
    }
    panel(card);
  }

  function renderMessage({ title, body, action }) {
    current = null;
    say({ title, lines: [body], tone: "error" });
    if (!action) return panel();
    const card = el("section", "card state");
    const button = el("button", "btn ghost", action.label);
    button.type = "button";
    button.addEventListener("click", action.run);
    card.append(button);
    panel(card);
  }

  /* ---------- output ---------- */

  /* Recompute the citation text, its rich-text form and its notes for the current style. */
  function computeOutput() {
    const marked = style === "APA 7"
      ? Citation.buildApa(current.source)
      : Citation.buildMla(current.source);
    current.citation = Citation.plain(marked);
    current.html = Citation.toHtml(marked);
    current.segments = Citation.segments(marked);
    if (current.kind === "page") current.notes = Citation.sourceNotes(current.source, style);
  }

  /* Put the citation and its notes into the card, without rebuilding the card's fields. */
  function fillOutput() {
    const text = $("panel").querySelector(".citation");
    const slot = $("panel").querySelector(".notes-slot");
    if (!text || !slot) return;
    text.replaceChildren();
    appendCitation(text, current.segments);
    slot.replaceChildren();
    if (current.notes.length) {
      const list = el("div", "notes");
      for (const note of current.notes) list.append(el("div", "note", note));
      slot.append(list);
    }
  }

  function textField(labelText, value, placeholder) {
    const wrap = el("label", "form-field");
    wrap.append(el("span", "form-label", labelText));
    const input = el("input", "form-input");
    input.type = "text";
    input.value = value || "";
    input.placeholder = placeholder || "";
    input.spellcheck = false;
    wrap.append(input);
    return { wrap, input };
  }

  /* Page citations: the title and authors are read from the page, and you can correct them here. */
  function detailFields() {
    const wrap = el("div", "details");
    const title = textField("Title", current.source.title, "Title of the page or book");
    const authors = textField("Author(s)", Citation.authorsToText(current.source.authors),
      "Family, Given; or an organisation name");
    title.input.addEventListener("input", () => {
      current.source.title = title.input.value;
      computeOutput();
      fillOutput();
    });
    authors.input.addEventListener("input", () => {
      current.source.authors = Citation.parseAuthorList(authors.input.value);
      computeOutput();
      fillOutput();
    });
    wrap.append(title.wrap, authors.wrap);
    return wrap;
  }

  function renderResult() {
    const { kind } = current;

    const head = el("div", "card-head");
    head.append(el("span", "card-label", kind === "isbn" ? "Book" : "Current page"),
      el("span", "pill", style));

    const text = el("div", "citation");
    const slot = el("div", "notes-slot");

    const card = el("section", "card");
    card.append(head, text, slot);
    if (kind === "page") card.append(detailFields());

    const copy = el("button", "btn primary");
    copy.type = "button";
    copy.innerHTML = ICONS.copy;
    copy.append(" Copy citation");
    copy.addEventListener("click", () => copyCitation(copy));

    const actions = el("div", "actions");
    actions.append(copy);
    if (kind === "page") {
      const again = el("button", "btn ghost");
      again.type = "button";
      again.innerHTML = ICONS.refresh;
      again.title = "Read the page again";
      again.setAttribute("aria-label", "Read the page again");
      again.addEventListener("click", citeCurrentPage);
      actions.append(again);
    }
    card.append(actions);

    panel(card);
    fillOutput();
    if (current.notes.length) say({ title: "Done, with notes", tone: "warn" });
    else setStatus("Done", "ok");
  }

  function render() {
    document.querySelectorAll(".tab").forEach((b) => {
      const on = b.dataset.style === style;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    document.querySelector(".tabs").dataset.style = style;
    if (!current) return;
    computeOutput();
    renderResult();
  }

  /* Copies with italics kept when the app accepts rich text; plain text otherwise. */
  async function copyCitation(button) {
    if (!current) return;
    try {
      if (window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([current.html], { type: "text/html" }),
          "text/plain": new Blob([current.citation], { type: "text/plain" }),
        })]);
      } else {
        await navigator.clipboard.writeText(current.citation);
      }
      button.innerHTML = ICONS.check;
      button.append(" Copied");
      setStatus("Citation copied", "ok");
      setTimeout(() => {
        button.innerHTML = ICONS.copy;
        button.append(" Copy citation");
      }, 1500);
    } catch {
      setStatus("Couldn't copy. Select and copy the text.", "error");
    }
  }

  /* ---------- reading the page ---------- */

  /* Runs inside the web page. Must be self-contained. */
  function readPage() {
    const meta = {};
    document.querySelectorAll("meta").forEach((m) => {
      const key = (m.getAttribute("name") || m.getAttribute("property") || "").toLowerCase();
      const value = (m.getAttribute("content") || "").trim();
      if (key && value) (meta[key] = meta[key] || []).push(value);
    });
    const first = (...keys) => {
      for (const k of keys) if (meta[k] && meta[k][0]) return meta[k][0];
      return "";
    };
    const authors = [
      ...(meta["citation_author"] || []),
      ...(meta["author"] || []),
      ...(meta["article:author"] || []),
    ].filter((a) => !/^https?:/i.test(a));
    return {
      title: first("citation_title", "og:title", "twitter:title") || document.title || "",
      authors: [...new Set(authors)].slice(0, 6),
      // Plain "date" is left out: many pages use it for the last-modified date.
      date: first("citation_publication_date", "article:published_time", "dc.date"),
      site: first("og:site_name", "citation_journal_title"),
      url: location.href,
    };
  }

  async function citeCurrentPage() {
    if (busy) return;
    busy = true;
    renderLoading("Reading this page");
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !/^https?:\/\//i.test(tab.url || "")) {
        return renderMessage({
          icon: "globe", title: "No web page",
          body: "Open a regular web page to cite it.",
          action: { label: "Try again", run: citeCurrentPage },
        });
      }
      if (Citation.isSearchResultsPage(tab.url)) {
        return renderStateCard({
          icon: "search", title: "Search page",
          body: "Open the page you want to cite.",
          action: { label: "Try again", run: citeCurrentPage },
        });
      }

      let meta;
      try {
        const [injected] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
        meta = injected.result;
      } catch {
        return renderMessage({
          icon: "lock", title: "Can't read this page",
          body: "Try a regular web page.",
          action: { label: "Try again", run: citeCurrentPage },
        });
      }

      const built = Citation.buildSourceFromMeta(meta);
      if (built.error) {
        return renderMessage({
          icon: "warn", title: "No such content",
          body: "No title to cite. Try another page.",
          action: { label: "Try again", run: citeCurrentPage },
        });
      }
      current = { kind: "page", source: built.source, notes: built.notes, citation: "", html: "", segments: [] };
      render();
    } finally {
      busy = false;
    }
  }

  /* ---------- ISBN ---------- */

  async function fetchOpenLibrary(isbn) {
    const key = `ISBN:${isbn}`;
    const response = await fetch(`https://openlibrary.org/api/books?bibkeys=${key}&format=json&jscmd=data`);
    if (!response.ok) throw new Error(`Open Library ${response.status}`);
    const record = (await response.json())[key];
    if (!record || !record.title || !Citation.recordMatchesIsbn(record, isbn)) return null;
    const authors = (record.authors || []).map((a) => Citation.parseAuthor(a.name || "")).filter((p) => p.family);
    const year = ((record.publish_date || "").match(/\b(19|20)\d{2}\b/) || [])[0];
    const publisher = (record.publishers || [])[0];
    return {
      title: record.title,
      authors,
      year: year ? Number(year) : null,
      publisher: publisher ? publisher.name : "",
    };
  }

  async function fetchGoogleBooks(isbn) {
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
    if (!response.ok) throw new Error(`Google Books ${response.status}`);
    const data = await response.json();
    return (data.items || [])
      .filter((it) => Citation.googleVolumeMatches(it.volumeInfo, isbn))
      .map((it) => {
        const v = it.volumeInfo;
        const year = ((v.publishedDate || "").match(/\b(19|20)\d{2}\b/) || [])[0];
        return {
          source: "Google Books",
          title: v.title || "",
          authors: (v.authors || []).map((a) => Citation.parseAuthor(a)).filter((p) => p.family),
          year: year ? Number(year) : null,
          publisher: v.publisher || "",
        };
      });
  }

  /* Confirm-the-book form: the catalog fills it in, you check it, then create the citation. */
  function renderBookForm(isbn, prefill, hint, title = "Confirm the book") {
    current = null;
    const card = el("section", "card");

    const head = el("div", "card-head");
    head.append(el("span", "card-label", "Confirm the book"), el("span", "pill", isbn));

    const fields = {};
    const field = (key, label, value, placeholder, wide) => {
      const { wrap, input } = textField(label, value, placeholder);
      if (wide) wrap.classList.add("wide");
      fields[key] = input;
      return wrap;
    };

    const grid = el("div", "form-grid");
    grid.append(
      field("title", "Title", prefill.title, "Book title", true),
      field("authors", "Author(s)", prefill.authors, "Family, Given; Family, Given", true),
      field("year", "Year", prefill.year, "2024"),
      field("publisher", "Publisher", prefill.publisher, "Publisher"),
      field("edition", "Edition", "", "e.g. 2nd, leave blank for the first"),
    );

    const submit = el("button", "btn primary", "Create citation");
    submit.type = "button";
    submit.addEventListener("click", () => {
      const title = fields.title.value.trim();
      if (!title) {
        fields.title.focus();
        return setStatus("Enter a title.", "error");
      }
      const authors = Citation.parseAuthorList(fields.authors.value);
      const yearMatch = fields.year.value.match(/\b(19|20)\d{2}\b/);
      const notes = [];
      if (!authors.length) notes.push("No author entered.");
      if (!yearMatch) notes.push("No year entered.");
      current = {
        kind: "isbn",
        source: {
          kind: "book",
          title,
          authors,
          year: yearMatch ? Number(yearMatch[0]) : null,
          publisher: fields.publisher.value.trim(),
          edition: fields.edition.value.trim(),
        },
        notes,
        citation: "",
        html: "",
        segments: [],
      };
      render();
    });

    card.append(head, grid, submit);
    panel(card);
    say({ title, lines: [hint], tone: "info" });
  }

  const asResult = (settled) =>
    settled.status === "fulfilled" ? { ok: true, value: settled.value } : { ok: false };

  async function lookupIsbn() {
    const isbn = Citation.toIsbn13($("isbn").value);
    if (!isbn) {
      return setStatus("Invalid ISBN. Check the digits.", "error");
    }
    const id = ++lookupId;
    renderLoading(`Looking up ISBN ${isbn}`);

    const fixed = Citation.knownCorrection(isbn);
    if (fixed) {
      return renderBookForm(isbn, fixed, "Filled in the correct details.", "Wrong catalog entry");
    }

    const [google, catalog] = await Promise.allSettled([fetchGoogleBooks(isbn), fetchOpenLibrary(isbn)]);
    if (id !== lookupId) return; // a newer lookup has started; drop this result

    const outcome = Citation.resolveIsbn(isbn, asResult(google), asResult(catalog));
    if (outcome.type === "unreachable") {
      return renderMessage({
        title: "Couldn't reach the catalogs",
        body: "Check your connection, then try again.",
        action: { label: "Try again", run: lookupIsbn },
      });
    }

    if (outcome.type === "found") {
      const record = outcome.record;
      return renderBookForm(isbn, {
        title: record.title,
        authors: Citation.authorsToText(record.authors),
        year: record.year ? String(record.year) : "",
        publisher: record.publisher || "",
      }, `Found in ${record.source}. Check, then create.`);
    }
    renderBookForm(isbn, { title: "", authors: "", year: "", publisher: "" },
      outcome.candidates
        ? "Catalog title was wrong. Type the details."
        : "Not in the catalogs. Type the details.");
  }

  /* ---------- wiring ---------- */

  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    style = b.dataset.style;
    render();
  }));

  $("lookup").addEventListener("click", lookupIsbn);
  $("isbn").addEventListener("keydown", (e) => { if (e.key === "Enter") lookupIsbn(); });

  citeCurrentPage();
})();
