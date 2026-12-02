# Trensing Tech – design (approved 2026-12-02)

## Intent
Second Trensing website, separate from the demolition site (~/Code/trensing-website). Trensing offers technical support for homeowners who are renovating: it advises them on which appliances to choose, then delivers and installs them as one service. The site's job is to get the customer to call, text, WhatsApp or send a request.

## Goals
- Tap-to-call, WhatsApp and SMS buttons always within reach (sticky bar on mobile).
- A "Pick your appliance" quiz (room → appliances → household size → budget → renovation date) whose summary can be sent by WhatsApp or through the form.
- A renovation request form (Formspree, like the other site).
- Categories: kitchen, laundry, heating/AC/water, smart home/electronics.
- Bilingual: SK default, EN switch.

## Non-goals / anti-goals
- No e-shop, prices or product catalogue.
- No "AI slop" look: no glows, grain, grid backgrounds, ghost numbers, mono-uppercase labels everywhere, empty photo boxes.

## Approach
Plain static HTML/CSS/JS, no build, same hosting setup as the other site (Netlify/Cloudflare Pages, _headers, sitemap). A framework was not needed for a brochure site with one quiz.

## Look
White + teal: white/off-white background, dark slate text, teal for buttons and accents. New layout, not a copy of the demolition site.

## Pages
index (hero + contact buttons, 3 steps advise → deliver → install, categories, quiz teaser, FAQ excerpt, CTA), sluzby (4 categories), vyber-spotrebica (quiz), dopyt (request form), faq, ochrana-osobnych-udajov, 404.

## Builder's calls
Copy, icons (inline SVG), placeholders (phone +421 900 000 000 marked as placeholder), exact quiz questions.
