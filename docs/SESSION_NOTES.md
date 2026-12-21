# SESSION NOTES

Temporary handoff memory — replaced each session. Authoritative state lives in `docs/CURRENT_STATE.md` and
`docs/ACTIVE_MILESTONE.md`.

## 2026-12-21 — Milestone 2 step 1: Google SEO categories 1–4 adjudicated

### Done

- Adjudicated all 11 nodes in Google SEO categories 1–4 (URL discovery, crawl accessibility, rendering, indexing)
  against Google Search Central documentation fetched and read this session (2026-12-21).
- New primary-checked evidence records (`data/evidence.json`): `ev-google-crawl-budget` (Optimize your crawl
  budget, effective URL `https://developers.google.com/crawling/docs/crawl-budget`), `ev-google-sitemaps-build`
  (Build and submit a sitemap), `ev-google-noindex-doc` (Block search indexing with noindex).
- Existing records upgraded to `primaryChecked: true`: `ev-google-sitemaps-doc` (What is a sitemap) and
  `ev-google-how-search-works` (In-depth guide to how Google Search works).
- Promoted suspected → confirmed with claims scoped to the source wording: `gseo-discovery-sitemaps-lastmod`
  (renamed "lastmod accuracy signal", ID unchanged), `gseo-discovery-links`, `gseo-crawl-budget`,
  `gseo-render-queue`, `gseo-index-selection`. `gseo-index-noindex` now also cites `ev-google-noindex-doc`.
- Re-verified confirmed `gseo-discovery-sitemaps`: the canonicalisation guide still lists sitemap inclusion as a
  canonicalisation method and says "Sitemaps are a weaker signal" (page last updated 2026-07-10 UTC).
- Extrapolations removed from claims and moved to open questions: lastmod "increases recrawl frequency"; link
  discovery "primarily"; "JavaScript content indexed later than static content"; "quality and duplication signals"
  in index selection. Google states: lastmod used only if consistently and verifiably accurate; URL discovery via
  visited pages, links from known pages and submitted sitemaps; Googlebot queues pages for crawling and rendering
  and a queued page may wait "a few seconds" or longer; not every crawled page is indexed and each page is
  evaluated, consolidated and assessed for suitability for the index.
- Totals after the edit: 6 chains, 80 categories, 158 nodes (23 confirmed, 135 suspected); 19 evidence records
  (10 primary-checked).

### Verification

- `npm run validate`: PASS — 158 nodes across 6 chains, 0 errors, 1 expected warning (empty repository register).

### Environment notes

- `fetch_web_content` truncates long Google pages in the middle, so the exact wording was extracted by downloading
  the pages with `curl.exe` to `%TEMP%\smc-src`, stripping tags, splitting sentences and filtering.
- The crawl budget guide moved: `developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget`
  now redirects (HTTP 200) to `developers.google.com/crawling/docs/crawl-budget` under Google Crawling
  Infrastructure docs.
- PowerShell reports `npm run validate` output poorly in this harness (`pm run validate`); run
  `node scripts/validate-data.mjs` directly to see the report.
- `Out-File -Encoding utf8` through the shell wrapper did not produce a readable temp dump; prefer printing inline.

### Deployment

- Commit `71f6326` pushed to `main`; Pages build `built` for that commit; served `data/chains/google-seo.json` and
  `data/evidence.json` byte-identical to the commit (SHA-256); headless Edge on the deployed `#/google-seo` renders
  18 confirmed of 37 nodes and the `gseo-discovery-sitemaps-lastmod` deep link lists both new primary-checked
  sources in the evidence panel.

### Outstanding

- Google SEO categories 5–16 still to adjudicate (next: canonicalisation).
- `data/research/research-register.json` still empty: primary documentation belongs in `data/evidence.json`;
  register entries await real ingested research items.
- Human visual review at desktop and mobile widths still pending from Milestone 1.
