// Drives popup.html in real Chromium with a stubbed chrome.* API and stubbed catalog responses.
// Run with: npm install playwright && npx playwright install chromium && node test_popup.js [screenshot-dir]
const path = require("path");
let chromium;
try { ({ chromium } = require("playwright")); } catch {
  console.error("Needs Playwright: npm install playwright && npx playwright install chromium");
  process.exit(2);
}

const POPUP = path.join(__dirname, "popup.html");
const SHOTS = process.argv[2] || null;   // optional directory for screenshots
const shot = (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
const failures = [];
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`); if (!ok) failures.push(name); };

function chromeStub(meta) {
  return `
    window.__META = ${JSON.stringify(meta)};
    window.chrome = {
      tabs: { query: async () => [{ id: 1, url: "https://example.org/article" }] },
      scripting: { executeScript: async () => [{ result: window.__META }] },
    };`;
}

async function open(browser, meta) {
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"], viewport: { width: 420, height: 900 } });
  await context.addInitScript(chromeStub(meta));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  await page.route("https://www.googleapis.com/**", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify(globalThis.__google || { items: [] }) }));
  await page.route("https://openlibrary.org/**", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify(globalThis.__ol || {}) }));
  await page.goto("file://" + POPUP);
  return { context, page, errors };
}

(async () => {
  const browser = await chromium.launch();

  // 1. Page citation, APA, with a note; then copy must keep the note visible.
  {
    const { context, page, errors } = await open(browser, {
      title: "Teaching With Primary Sources | Learning Journal",
      authors: ["Pew Research Center", "https://example.org/profile"],
      date: "", site: "Learning Journal", url: "https://example.org/article?token=abc&id=7",
    });
    await page.waitForSelector(".citation");
    const text = await page.textContent(".citation");
    check("APA shows organisation author whole", text.includes("Pew Research Center. (n.d.)."), text);
    check("title is italic and keeps its capitals", (await page.locator(".citation em").first().textContent()) === "Teaching With Primary Sources");
    check("site suffix removed from title", !text.includes("| Learning Journal") && text.includes("Teaching With Primary Sources."));
    check("URL keeps id, drops token", text.includes("https://example.org/article?id=7") && !text.includes("token"), text.match(/https:\S+/)?.[0]);
    check("citation URL is not a link", (await page.locator(".citation a").count()) === 0);
    check("notes shown in card", (await page.locator(".note").count()) === 2 && (await page.textContent(".notes")).includes("No date found."));
    await page.waitForTimeout(900);
    await shot(page, "1-apa-with-note.png");

    await page.click("text=Copy citation");
    await page.waitForSelector("text=Copied");
    check("notes still visible after Copy", (await page.locator(".note").count()) === 2);
    check("header says Citation copied", (await page.textContent("#brand-title")) === "Citation copied");
    const html = await page.evaluate(async () => {
      const items = await navigator.clipboard.read();
      return items[0].types.includes("text/html") ? await (await items[0].getType("text/html")).text() : "";
    });
    check("clipboard HTML keeps italics", html.includes("<em>Teaching With Primary Sources</em>"), html.slice(0, 120));

    await page.click("text=MLA 9");
    const mla = await page.textContent(".citation");
    check("MLA switches format", mla.startsWith("Pew Research Center") && mla.includes("\"Teaching With Primary Sources.\""), mla);
    check("MLA site name italic", (await page.locator(".citation em").first().textContent()) === "Learning Journal");
    check("no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }

  // 2. Question-mark title in MLA keeps its mark.
  {
    const { context, page } = await open(browser, { title: "Is It Safe?", authors: ["Cruz, Ana"], date: "2024-01-05", site: "", url: "https://example.org/q" });
    await page.waitForSelector(".citation");
    await page.click("text=MLA 9");
    check("MLA question mark kept in UI", (await page.textContent(".citation")).includes("\"Is It Safe?\""));
    await context.close();
  }

  // 3. ISBN: invalid, correction, unreachable, found via Google.
  {
    const { context, page, errors } = await open(browser, { title: "x", authors: [], date: "", site: "", url: "https://example.org/" });
    await page.waitForSelector(".citation");
    await page.fill("#isbn", "123");
    await page.click("#lookup");
    check("invalid ISBN rejected", (await page.textContent("#brand-title")) === "Invalid ISBN. Check the digits.");

    await page.fill("#isbn", "978-0-13-235088-4");
    await page.click("#lookup");
    await page.waitForSelector("text=Confirm the book");
    check("known correction fills title", (await page.inputValue("input[type=text] >> nth=0")).startsWith("Clean Code"));
    check("book form has an Edition field", (await page.locator(".form-grid input").count()) === 5);
    await page.waitForTimeout(900);
    await shot(page, "2-isbn-form.png");

    await page.fill("#isbn", "9780134685991");
    await page.route("https://www.googleapis.com/**", (route) => route.abort());
    await page.route("https://openlibrary.org/**", (route) => route.abort());
    await page.click("#lookup");
    await page.waitForSelector("text=Couldn't reach the catalogs");
    check("offline shows reach error, not 'not in catalogs'", (await page.textContent("#brand-title")) === "Couldn't reach the catalogs");
    check("offline has a Try again button", (await page.locator("button", { hasText: "Try again" }).count()) === 1);
    await shot(page, "3-offline.png");
    check("no page errors in ISBN flow", errors.length === 0, errors.join(" | "));
    await context.close();
  }

  // 4. ISBN found through Google Books.
  {
    const { context, page } = await open(browser, { title: "x", authors: [], date: "", site: "", url: "https://example.org/" });
    await page.waitForSelector(".citation");
    await page.route("https://www.googleapis.com/**", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ items: [{ volumeInfo: {
      title: "Effective Java", authors: ["Joshua Bloch"], publishedDate: "2018-01-06", publisher: "Addison-Wesley",
      industryIdentifiers: [{ type: "ISBN_13", identifier: "9780134685991" }] } }] }) }));
    await page.fill("#isbn", "9780134685991");
    await page.click("#lookup");
    await page.waitForSelector("text=Found in Google Books");
    const authorValue = await page.inputValue("input >> nth=1");
    check("Google result fills author as Family, Given", authorValue === "Bloch, Joshua", authorValue);
    await context.close();
  }

  // 5. Editing the author and title fields updates the citation and its notes.
  {
    const { context, page, errors } = await open(browser, { title: "Clean Code", authors: ["Ana Cruz"], date: "2023-04-02", site: "", url: "https://example.org/book" });
    await page.waitForSelector(".citation");
    check("date with month and day in APA", (await page.textContent(".citation")).includes("Cruz, A. (2023, April 2)."));
    check("APA capitals note names the word", (await page.textContent(".notes")).includes("Check these capitals for APA sentence case: Code."));
    await page.fill(".details input >> nth=1", "Human Rights Watch");
    const afterAuthor = await page.textContent(".citation");
    check("author edit updates citation", afterAuthor.includes("Human Rights Watch. (2023, April 2)."), afterAuthor);
    await page.fill(".details input >> nth=0", "Clean Code: A Handbook");
    check("title edit updates italic title", (await page.locator(".citation em").first().textContent()) === "Clean Code: A Handbook");
    check("no page errors while editing", errors.length === 0, errors.join(" | "));
    await context.close();
  }

  await browser.close();
  console.log(failures.length ? `\n${failures.length} FAILED` : "\nALL PASSED");
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
