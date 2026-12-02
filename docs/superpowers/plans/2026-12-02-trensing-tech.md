# Trensing Tech Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax. Per user preference: builders self-test, ONE combined review at the end (Sonnet).

**Goal:** Static bilingual (SK/EN) site for Trensing technical support: appliance advice + delivery + installation for renovating homeowners, driving calls/SMS/WhatsApp/requests.

**Architecture:** Plain HTML pages sharing `assets/styles.css` and `assets/main.js`; quiz logic isolated in `assets/quiz.js`. SK text in HTML, EN text in a dictionary in `main.js` keyed by `data-i18n`. A Node check script drives headless Chrome to verify every page.

**Tech Stack:** HTML, CSS, vanilla JS, Formspree, playwright-core (dev check only).

**Spec:** `docs/2026-12-02-trensing-tech-design.md`

## Global Constraints
- Palette: white `#ffffff` / off-white `#f5f8f8`, slate text `#1e293b`, teal accent `#0f766e` (hover `#115e59`), light teal `#ccfbf1`. Font: "Inter" via Google Fonts, system fallback.
- SK default (`<html lang="sk">`), EN via toggle stored in `localStorage.lang`; every visible string has `data-i18n` + EN entry.
- Contact placeholders: phone `+421900000000`, WhatsApp `https://wa.me/421900000000`, SMS `sms:+421900000000`, email `info@trensing.sk`, Formspree `FORM_ENDPOINT = ""` in main.js; each placeholder marked `<!-- PLACEHOLDER -->`.
- Anti-slop: no glows, grain, grid backgrounds, ghost numbers, outlined text, mono-uppercase labels, empty photo boxes (image slots hide until a real `<img>` exists).
- No prices, catalogue or shop.
- Mobile: sticky bottom bar with Call / WhatsApp / SMS on viewports < 768px; desktop header shows phone + WhatsApp button.
- Accessible: semantic landmarks, labels on all inputs, focus styles, AA contrast.

## Review Focus
1. EN toggle leaves untranslated SK strings → check asserts every `[data-i18n]` key exists in the EN dict.
2. Quiz WhatsApp message with diacritics/newlines breaks the link → test asserts the `wa.me` href decodes back to the summary.
3. Form submitted with `FORM_ENDPOINT` empty → friendly "call or WhatsApp us" fallback, not a silent failure.
4. Quiz back + changed answer leaves stale answers in summary → test changes answer and asserts summary.
5. Narrow phones (360px) → no horizontal scroll on any page (`scrollWidth <= innerWidth`).

---

### Task 1: Foundation + home page
**Files:** Create `index.html`, `assets/styles.css`, `assets/main.js`, `assets/favicon.svg`, `404.html`, `_headers`, `netlify.toml`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `README.md` (launch checklist like ~/Code/trensing-website/README.md), `tests/check.mjs`, `package.json` (no deps; script `"check": "node tests/check.mjs"`).

**Interfaces – Produces:**
- `main.js`: `window.TT = { lang, setLang(l), t(key), addEN(obj), CONTACT: {phone, wa, sms, email}, waLink(text) -> string, smsLink(text) -> string, FORM_ENDPOINT }`. Page-specific EN strings added via `TT.addEN({...})` in a script before main.js runs its DOMContentLoaded apply. Header/footer are plain HTML copied per page.
- `styles.css` classes: `.container .section .btn .btn-primary .btn-ghost .card .steps .contact-bar .faq .form-field`.
- `tests/check.mjs`: playwright-core from `/Users/patrikgabko/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core`, Chromium headless shell from `~/Library/Caches/ms-playwright/chromium_headless_shell-1243`; serves the folder with Node `http`. For every `*.html`: no console errors; internal links resolve (200) except files in `PENDING`; no horizontal scroll at 360px; after switching to EN every `[data-i18n]` key has an EN entry; `a[href^="tel:"]`, `a[href*="wa.me"]`, `a[href^="sms:"]` exist. Screenshots at 1440 and 390 wide to `tests/shots/<page>-<w>.png` (full page). Exits non-zero on any failure. Later tasks append page-specific checks.

- [ ] Step 1: write `tests/check.mjs`; `npm run check` → FAIL (no pages).
- [ ] Step 2: build styles, main.js, index.html: hero "Renovujete? Poradíme s výberom spotrebičov, dovezieme ich a zapojíme." + Call/WhatsApp/SMS buttons; 3 steps Poradíme → Dovezieme → Nainštalujeme; 4 category cards → `sluzby.html#...`; quiz teaser → `vyber-spotrebica.html`; 3-question FAQ excerpt → `faq.html`; CTA → `dopyt.html`; footer incl. `ochrana-osobnych-udajov.html`. Plus 404 and infra files. `PENDING = ['sluzby.html','faq.html','dopyt.html','ochrana-osobnych-udajov.html','vyber-spotrebica.html']`.
- [ ] Step 3: `npm run check` → PASS.
- [ ] Step 4: commit `feat: foundation and home page`.

### Task 2: Content pages (after Task 1)
**Files:** `sluzby.html` (sections #kuchyna, #pracovna, #kurenie, #smart-home: what we advise on, delivery, installation incl. connection to water/electric/gas by qualified technicians, old-appliance removal), `faq.html` (≥8 `<details>`), `dopyt.html` (form: name, phone, email, town, renovation stage select, rooms checkboxes, appliances textarea `#f-message`, preferred contact select call/WhatsApp/SMS/email, GDPR consent; textarea prefilled from `?summary=`), `ochrana-osobnych-udajov.html` (template + yellow "needs lawyer review" note).
**Consumes:** Task 1 classes and `TT`. Form submits with `fetch(TT.FORM_ENDPOINT)`; if empty or failing → show `.form-fallback` with call/WhatsApp buttons.
- [ ] Step 1: add checks: `dopyt.html?summary=Test%20%C5%A1` prefills `#f-message` with "Test š"; valid submit with empty endpoint shows visible `.form-fallback`.
- [ ] Step 2: run → FAIL. Step 3: build pages, remove them from `PENDING`. Step 4: run → PASS. Step 5: commit `feat: services, faq, request form, privacy`.

### Task 3: Appliance picker quiz (after Task 1)
**Files:** `vyber-spotrebica.html`, `assets/quiz.js`.
**Quiz steps:** 1) Rooms (multi: Kuchyňa, Práčovňa, Kúrenie/klíma/voda, Smart home) 2) Appliances for chosen rooms only (Rúra, Varná doska, Digestor, Chladnička, Umývačka riadu / Práčka, Sušička / Tepelné čerpadlo, Kotol, Klimatizácia, Ohrievač vody / TV, Smart home, Wi-Fi sieť) 3) Household (1–2, 3–4, 5+) 4) Priority (Cena, Úspornosť, Tichý chod, Dizajn) 5) Timing (Do 1 mesiaca, 1–3 mesiace, Neskôr) → Summary with progress indicator.
**Produces:** `window.Quiz = { state, summary(state, lang) -> string }` (multi-line plain text). Summary screen: WhatsApp `TT.waLink(summary)`, SMS `TT.smsLink(summary)`, "Poslať cez formulár" → `dopyt.html?summary=${encodeURIComponent(summary)}`. Back keeps answers but drops appliance picks whose room is no longer selected. SK and EN.
- [ ] Step 1: add checks: Kuchyňa → Rúra + Umývačka riadu → 3–4 → Úspornosť → 1–3 mesiace; WhatsApp href `text` param decodes to text containing "Rúra" and "1–3"; back to step 1, uncheck Kuchyňa, pick Práčovňa → Práčka; summary no longer contains "Rúra" and contains "Práčka".
- [ ] Step 2: run → FAIL. Step 3: build, remove from `PENDING`. Step 4: full `npm run check` → PASS. Step 5: commit `feat: appliance picker quiz`.

### Task 4: Final review (Sonnet, one pass) + screenshots artifact (manager)
- [ ] Reviewer reads spec + repo, runs `npm run check`, reports issues; fixes applied.
- [ ] Manager publishes `tests/shots/` as an Artifact page.
