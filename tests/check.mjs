// Headless site check. Usage: npm run check
// Later tasks append page-specific checks in the marked section at the bottom.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("/Users/patrikgabko/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = path.join(ROOT, "tests", "shots");
// Pages that later tasks will create. Remove entries as the pages land.
const PENDING = [];

const shellDir = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium_headless_shell-1243");
function findBinary(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = findBinary(p); if (r) return r; }
    else if (e.name === "chrome-headless-shell") return p;
  }
  return null;
}

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404, { "content-type": "text/html" });
    res.end(fs.existsSync(path.join(ROOT, "404.html")) ? fs.readFileSync(path.join(ROOT, "404.html")) : "not found");
    return;
  }
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const failures = [];
const fail = (page, msg) => { failures.push(`${page}: ${msg}`); console.log(`  FAIL ${page}: ${msg}`); };
const ok = (msg) => console.log(`  ok   ${msg}`);

const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).sort();
if (!pages.includes("index.html")) fail("site", "index.html missing (no pages)");

let browser;
if (pages.length) {
  const bin = findBinary(shellDir);
  if (!bin) { console.error("Chromium headless shell not found in " + shellDir); process.exit(2); }
  browser = await chromium.launch({ executablePath: bin });
}
fs.mkdirSync(SHOTS, { recursive: true });

const isExternal = (u) => u && !u.startsWith(BASE) && !u.startsWith("data:") && !u.startsWith("about:");

async function newPage(width, height, errors, label) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const u = m.location()?.url;
    if (isExternal(u)) return; // external (font) load failures never fail the check
    errors.push(`console: ${m.text()}`);
  });
  return { ctx, page };
}

for (const file of pages) {
  console.log(`\n${file}`);
  const errors = [];
  const { ctx, page } = await newPage(1440, 900, errors);
  await page.goto(`${BASE}/${file}`, { waitUntil: "load" });
  await page.waitForTimeout(250);

  // internal links
  const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  const seen = new Set();
  for (const h of hrefs) {
    if (!h || /^(tel:|sms:|mailto:|https?:|javascript:)/.test(h)) continue;
    const [pathPart, hash] = h.split("#");
    let target = pathPart === "" ? file : pathPart.replace(/^\//, "");
    if (target === "") target = "index.html";
    const key = target + "#" + (hash || "");
    if (seen.has(key)) continue;
    seen.add(key);
    if (PENDING.includes(target)) continue;
    const r = await fetch(`${BASE}/${target.replace(/^\//, "")}`);
    if (r.status !== 200) fail(file, `link ${h} -> ${r.status}`);
    else if (hash && target === file && !(await page.$(`#${hash}`))) fail(file, `anchor #${hash} missing`);
  }
  ok(`${seen.size} internal links checked`);

  // contact links
  for (const sel of ['a[href^="tel:"]', 'a[href*="wa.me"]', 'a[href^="sms:"]']) {
    if (!(await page.$(sel))) fail(file, `missing ${sel}`);
  }

  // EN switch: every i18n key has an EN entry, and nothing leaks SK
  const res = await page.evaluate(() => {
    if (!window.TT) return { noTT: true };
    window.TT.setLang("en");
    const missing = [];
    const attrs = ["data-i18n", "data-i18n-ph", "data-i18n-aria", "data-i18n-alt"];
    for (const a of attrs) document.querySelectorAll(`[${a}]`).forEach((n) => {
      const k = n.getAttribute(a);
      if (!window.TT.hasEN(k)) missing.push(k);
    });
    const lang = document.documentElement.lang;
    window.TT.setLang("sk");
    return { missing: [...new Set(missing)], lang };
  });
  if (res.noTT) fail(file, "window.TT missing");
  else {
    if (res.missing.length) fail(file, `no EN entry for: ${res.missing.join(", ")}`);
    if (res.lang !== "en") fail(file, "html lang not set to en");
    else ok("EN switch complete");
  }

  // screenshots
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOTS, `${file.replace(/\.html$/, "")}-1440.png`), fullPage: true });
  if (errors.length) errors.forEach((e) => fail(file, e));
  await ctx.close();

  // mobile
  const errM = [];
  const m360 = await newPage(360, 740, errM);
  await m360.page.goto(`${BASE}/${file}`, { waitUntil: "load" });
  await m360.page.waitForTimeout(250);
  const w = await m360.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  if (w.sw > w.iw) fail(file, `horizontal scroll at 360px (scrollWidth ${w.sw})`);
  else ok("no horizontal scroll at 360px");
  const bar = await m360.page.evaluate(() => { const b = document.querySelector(".contact-bar"); return b ? getComputedStyle(b).display : "none"; });
  if (bar === "none") fail(file, "sticky contact bar not visible on mobile");
  await m360.ctx.close();

  const m390 = await newPage(390, 844, errM);
  await m390.page.goto(`${BASE}/${file}`, { waitUntil: "load" });
  await m390.page.waitForTimeout(250);
  await m390.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } window.scrollTo(0, 0); });
  await m390.page.waitForTimeout(800);
  await m390.page.screenshot({ path: path.join(SHOTS, `${file.replace(/\.html$/, "")}-390.png`), fullPage: true });
  await m390.ctx.close();
  errM.forEach((e) => fail(file, `mobile ${e}`));
}

/* ---- Page-specific checks (appended by later tasks) ---- */

// Task 2: request form
{
  const errs = [];
  const { ctx, page } = await newPage(1280, 900, errs);
  await page.goto(`${BASE}/dopyt.html?summary=Test%20%C5%A1`, { waitUntil: "load" });
  const pre = await page.inputValue("#f-message");
  if (pre !== "Test š") fail("dopyt.html", `summary prefill wrong: ${JSON.stringify(pre)}`); else ok("?summary= prefills #f-message");
  if (await page.isVisible(".form-fallback")) fail("dopyt.html", "fallback visible before submit");
  await page.fill("#f-name", "Ján Novák");
  await page.fill("#f-phone", "+421900111222");
  await page.fill("#f-town", "Žilina");
  await page.selectOption("#f-stage", "planujem");
  await page.check('input[name="rooms"] >> nth=0');
  await page.check("#f-consent");
  await page.click('#request-form button[type="submit"]');
  await page.waitForTimeout(200);
  if (!(await page.isVisible(".form-fallback"))) fail("dopyt.html", ".form-fallback not visible after submit with empty endpoint");
  else {
    ok("empty endpoint shows visible .form-fallback");
    const wa = await page.getAttribute("#fb-wa", "href");
    const txt = decodeURIComponent(wa.split("?text=")[1] || "");
    if (!txt.includes("Žilina") || !txt.includes("Test š")) fail("dopyt.html", "fallback wa link does not carry the form text");
    else ok("fallback WhatsApp link carries form text");
  }
  const sel = await page.$$eval("#f-stage option", (o) => o.map((x) => x.textContent));
  for (const want of ["Plánujem rekonštrukciu", "Prebiehajú hrubé práce", "Finálne práce / dokončovanie", "Už bývam, len meníme spotrebiče"]) if (!sel.includes(want)) fail("dopyt.html", `stage option missing: ${want}`);
  errs.forEach((x) => fail("dopyt.html", x));
  await ctx.close();
  const faq = fs.readFileSync(path.join(ROOT, "faq.html"), "utf8");
  if ((faq.match(/<details/g) || []).length < 8) fail("faq.html", "fewer than 8 <details>"); else ok("faq has >= 8 questions");
  const sl = fs.readFileSync(path.join(ROOT, "sluzby.html"), "utf8");
  for (const id of ["kuchyna", "pracovna", "kurenie", "smart-home"]) if (!sl.includes(`id="${id}"`)) fail("sluzby.html", `missing #${id}`);
  ok("sluzby anchors present");
}

// Task 3: appliance picker quiz
{
  const errs = [];
  const { ctx, page } = await newPage(390, 844, errs);
  await page.goto(`${BASE}/vyber-spotrebica.html`, { waitUntil: "load" });
  const F = "vyber-spotrebica.html";
  const nextDisabled = () => page.$eval("#q-next", (b) => b.disabled);
  if (!(await nextDisabled())) fail(F, "Next enabled before answering step 1"); else ok("Next disabled until answered");
  if (!(await page.textContent("#q-step")).includes("Krok 1 z 5")) fail(F, "progress text wrong");
  await page.check("#q-rooms-kitchen", { force: true });
  await page.click("#q-next");
  await page.check("#q-items-oven", { force: true });
  await page.check("#q-items-dishwasher", { force: true });
  await page.click("#q-next");
  await page.check("#q-household-m", { force: true });
  await page.click("#q-next");
  await page.check("#q-priority-efficiency", { force: true });
  await page.click("#q-next");
  await page.check("#q-timing-3m", { force: true });
  await page.click("#q-next");
  const wa = await page.getAttribute("#q-wa", "href");
  const txt = decodeURIComponent(wa.split("?text=")[1] || "");
  if (!wa.startsWith("https://wa.me/") || !txt.includes("Rúra") || !txt.includes("1–3") || !txt.startsWith("Dobrý deň")) fail(F, `WhatsApp text wrong: ${JSON.stringify(txt)}`);
  else ok("WhatsApp href decodes to the summary");
  if (decodeURIComponent((await page.getAttribute("#q-form", "href")).split("?summary=")[1]) !== txt) fail(F, "form link does not carry the summary");
  if (!(await page.getAttribute("#q-sms", "href")).startsWith("sms:")) fail(F, "sms link wrong");
  await page.screenshot({ path: path.join(SHOTS, "quiz-summary-390.png"), fullPage: true });
  // language switch re-renders the summary
  await page.evaluate(() => TT.setLang("en"));
  const enTxt = decodeURIComponent((await page.getAttribute("#q-wa", "href")).split("?text=")[1]);
  if (!enTxt.includes("Oven") || !enTxt.includes("Hello")) fail(F, `EN summary not re-rendered: ${JSON.stringify(enTxt)}`); else ok("language switch re-renders summary");
  await page.evaluate(() => TT.setLang("sk"));
  // back to step 1, change answers
  await page.click("#q-back"); // step 5
  for (let i = 0; i < 4; i++) await page.click("#q-back");
  if (!(await page.textContent("#q-step")).includes("Krok 1 z 5")) fail(F, "did not return to step 1");
  await page.uncheck("#q-rooms-kitchen", { force: true });
  await page.check("#q-rooms-laundry", { force: true });
  await page.click("#q-next");
  if (await page.$("#q-items-oven")) fail(F, "kitchen appliances still shown for laundry only");
  if (!(await nextDisabled())) fail(F, "Next enabled with no appliance picked after room change");
  await page.check("#q-items-washer", { force: true });
  for (let i = 0; i < 4; i++) await page.click("#q-next");
  const txt2 = decodeURIComponent((await page.getAttribute("#q-wa", "href")).split("?text=")[1]);
  if (txt2.includes("Rúra") || txt2.includes("Umývačka") || !txt2.includes("Práčka") || !txt2.includes("1–3")) fail(F, `stale answers in summary: ${JSON.stringify(txt2)}`);
  else ok("back + changed answer: no stale appliances in summary");
  if (await page.evaluate(() => window.Quiz.summary(window.Quiz.state, "sk")) !== txt2) fail(F, "Quiz.summary disagrees with the link");
  await page.screenshot({ path: path.join(SHOTS, "quiz-summary-390b.png"), fullPage: false });
  errs.forEach((x) => fail(F, x));
  await ctx.close();
}

// Redesign: bathroom + new kitchen options in the quiz, photo cards, anchors
{
  const errs = [];
  const { ctx, page } = await newPage(390, 844, errs);
  const F = "vyber-spotrebica.html";
  await page.goto(`${BASE}/${F}`, { waitUntil: "load" });
  await page.check("#q-rooms-kitchen", { force: true });
  await page.check("#q-rooms-bathroom", { force: true });
  await page.click("#q-next");
  for (const id of ["assembly", "worktop", "demolition", "taps", "wc", "bathheater", "bathwasher"]) if (!(await page.$(`#q-items-${id}`))) fail(F, `missing quiz option ${id}`);
  await page.check("#q-items-assembly", { force: true });
  await page.check("#q-items-taps", { force: true });
  await page.click("#q-next");
  await page.check("#q-household-s", { force: true }); await page.click("#q-next");
  await page.check("#q-priority-quiet", { force: true }); await page.click("#q-next");
  await page.check("#q-timing-later", { force: true }); await page.click("#q-next");
  const t = decodeURIComponent((await page.getAttribute("#q-wa", "href")).split("?text=")[1]);
  if (!t.includes("Kúpeľňa") || !t.includes("Montáž kuchynskej linky") || !t.includes("Batérie a sprcha")) fail(F, `bathroom/kitchen options missing from summary: ${JSON.stringify(t)}`); else ok("quiz: bathroom and new kitchen options in summary");
  errs.forEach((x) => fail(F, x));
  await ctx.close();

  const e2 = [];
  const h = await newPage(1440, 900, e2);
  await h.page.goto(`${BASE}/index.html`, { waitUntil: "load" });
  const cards = await h.page.$$eval(".pcard", (n) => n.map((c) => { const r = c.querySelector(".pcard-img").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  if (cards.length !== 9) fail("index.html", `expected 9 photo cards, got ${cards.length}`);
  else if (cards.some((c) => Math.abs(c[0] - cards[0][0]) > 1 || Math.abs(c[1] - cards[0][1]) > 1)) fail("index.html", `photo cards differ in size: ${JSON.stringify(cards)}`); else ok("9 photo cards, identical image size");
  const hrefs = await h.page.$$eval(".pcard", (n) => n.map((c) => c.getAttribute("href")));
  for (const a of ["spotrebice", "digestor", "montaz-kuchyne", "pracovna-doska", "demontaz", "pranie", "kupelna", "kurenie-voda", "smart-domov"]) if (!hrefs.includes(`sluzby.html#${a}`)) fail("index.html", `card link to #${a} missing`);
  const broken = await h.page.$$eval("img", (n) => n.filter((i) => i.complete && i.naturalWidth === 0).length);
  if (broken) fail("index.html", `${broken} broken images`);
  const imgs = await h.page.$$eval("img", (n) => n.filter((i) => !i.getAttribute("alt") || !i.getAttribute("width") || !i.getAttribute("height")).length);
  if (imgs) fail("index.html", "img without alt/width/height");
  await h.ctx.close();
  const sl = fs.readFileSync(path.join(ROOT, "sluzby.html"), "utf8");
  for (const id of ["spotrebice", "digestor", "montaz-kuchyne", "pracovna-doska", "demontaz", "pranie", "kupelna", "kurenie-voda", "smart-domov", "kuchyna"]) if (!sl.includes(`id="${id}"`)) fail("sluzby.html", `missing #${id}`);
  ok("sluzby has a section for every service");
  for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith(".html"))) {
    const txt = fs.readFileSync(path.join(ROOT, f), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
    if (/€|\bEUR\b|\d\s?eur|fixná cena|pevná cena|hodnoten|recenzi/i.test(txt)) fail(f, "price/review wording found");
  }
  ok("no price/review wording in pages");
}

if (browser) await browser.close();
server.close();
console.log(failures.length ? `\nFAILED: ${failures.length} problem(s)` : "\nPASSED");
process.exit(failures.length ? 1 : 0);
