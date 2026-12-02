# Trensing Tech website

Static bilingual (SK default, EN switch) site for Trensing's appliance advice, delivery and installation service. Plain HTML, CSS and JS, no build step, no analytics, no cookies.

## Launch checklist

1. **Replace placeholders.** Search all files for `PLACEHOLDER` and for `421900000000` / `+421 900 000 000` / `info@trensing.sk`. Contact details live in the HTML of every page (header, footer, contact bar, buttons) and in `TT.CONTACT` in `assets/main.js`; the JSON-LD in `index.html` also holds phone and email. Add the company name, address, IČO and DIČ to the privacy policy and have it checked.
2. **Request form.** Create a free account at formspree.io, create a form, copy its endpoint (`https://formspree.io/f/xxxxxxx`) and set `FORM_ENDPOINT` in `assets/main.js`. Send a test request and confirm the email arrives. While the endpoint is empty the form shows a "call or WhatsApp us" message.
3. **Photos (optional).** Image slots stay hidden until a real `<img>` is added. Use WebP or JPG, about 1600 px on the long side, under 300 KB, with descriptive `alt` text.
4. **Domain.** If the final domain is not `https://www.trensing.sk`, search and replace it in `canonical`, `og:url`, JSON-LD, `sitemap.xml` and `robots.txt`.
5. **Deploy.**
   - Netlify: Add new site > Deploy manually, drag the whole folder onto the page. `netlify.toml` and `_headers` apply automatically.
   - Cloudflare Pages: Workers & Pages > Create > Pages > Upload assets. `_headers` and `404.html` are picked up automatically.
   - Check the Content-Security-Policy in `_headers` and `netlify.toml` if you add third-party scripts or embeds (Google Fonts and Formspree are already allowed).
6. **Connect the domain.** Add `trensing.sk` and `www.trensing.sk` in the host's dashboard, set the DNS records it shows, wait for HTTPS and redirect the apex to `www`.
7. **Google Business Profile and Search Console.** Add the business, set the service area, phone and hours, and verify it. Add the property in Search Console and submit `sitemap.xml`.
8. **Test on a phone.** Check the SK/EN switch, menu, sticky Call/WhatsApp/SMS bar, quiz, form submission, all links, the 404 page and the share preview.

## Checks

`npm run check` serves the folder locally and runs headless Chromium over every `*.html`: console errors, internal links, no horizontal scroll at 360 px, EN dictionary completeness, contact links. It writes full-page screenshots to `tests/shots/` (git-ignored). It needs the Playwright Chromium headless shell in `~/Library/Caches/ms-playwright` and no npm install. Pages not built yet are listed in `PENDING` in `tests/check.mjs`.

## File map

| File | Purpose |
|---|---|
| `index.html` | Home page |
| `404.html` | Not-found page |
| `assets/styles.css` | Shared styles; the comment at the top lists reusable classes |
| `assets/main.js` | `window.TT`: language switch, EN dictionary, contact constants, WhatsApp/SMS link builders, form endpoint |
| `assets/favicon.svg` | Icon |
| `site.webmanifest`, `robots.txt`, `sitemap.xml` | Metadata and search engine files |
| `_headers`, `netlify.toml` | Security headers and caching |
| `tests/check.mjs` | Headless site check |
