# Yard Calculators — yard.devtechlabs.xyz

Static tool website by DevTech Labs (Muhammad Hamza): mulch, gravel and topsoil
material calculators for US homeowners, with bags-vs-bulk cost comparison using
user-entered prices and a copy/print shopping list on every tool.

## Pages
- `/` — homepage
- `/mulch-calculator/` — bags + cubic yards, rectangle/circle, metric/imperial
- `/gravel-calculator/` — tons + cubic yards by gravel type, compaction allowance
- `/topsoil-calculator/` — raised-bed and area modes, settling allowance
- `/about/`, `/contact/`, `/privacy-policy/`, `/terms/`, `404.html`

## Tech
Plain HTML/CSS/JS, no build step, no external fonts/CDNs/images (inline SVG only).
Shared `assets/styles.css`; per-tool JS in `assets/` with `defer`. Clean URLs via
folder/`index.html` + `vercel.json` (`cleanUrls`).

## Honesty rules
- Prices are always entered by the user — never invented "live" prices.
- Densities/bag volumes are labelled typical estimates with sources on-page.
- Estimates-only disclaimer; no structural advice.

## Deploy (coordinator)
Static deploy to Vercel, attach `yard.devtechlabs.xyz`, add Search Console
property and submit `sitemap.xml`. Last updated 28 Dec 2026.
