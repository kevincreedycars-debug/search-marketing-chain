# SESSION NOTES

Temporary handoff memory — replaced each session. Authoritative state lives in `docs/CURRENT_STATE.md` and
`docs/ACTIVE_MILESTONE.md`.

## 2026-12-22 — Milestone 2 step 2: Google SEO categories 5–16 adjudicated

### Done

- Adjudicated Google SEO categories 5–16 (canonicalisation, query interpretation, candidate retrieval, search
  intent, content relevance, links, authority, content quality, freshness, page experience, spam, presentation)
  against Google Search Central documentation fetched and read 2026-12-22. 26 nodes reviewed, 12 promoted to
  confirmed, 7 left suspected, 8 confirmed nodes re-verified with rescoped explanations.
- New primary-checked evidence records: `ev-google-hreflang-doc` (Localized versions of your pages),
  `ev-google-title-link-doc` (Influencing your title links in search results), `ev-google-snippets-doc` (Control
  your snippets in search results), `ev-google-mobile-first-doc` (Mobile site and mobile-first indexing best
  practices), `ev-google-links-doc` (Link best practices for Google), `ev-google-manual-actions-doc` (Manual
  actions report, `support.google.com/webmasters/answer/9044175`).
- Upgraded to `primaryChecked: true`: `ev-google-helpful-content-doc`, `ev-google-page-experience-doc`. Scope notes
  rewritten from exact wording: `ev-google-canonical-doc`, `ev-google-ranking-systems`, `ev-google-how-search-works`,
  `ev-google-crawling-overview`. `evidence.json` `updated` → `2026-12-22`; totals 25 records, 19 primary-checked.
- Source URLs corrected: ranking systems guide is now `/search/docs/ranking/ranking-systems-guide`; crawler overview
  is now `/crawling/docs/crawlers-fetchers/overview-google-crawlers` (old Search Central URLs redirect, HTTP 200).
  `ev-google-canonical-doc` retitled "How to specify a canonical URL with rel=canonical and other methods".
- Promoted: `gseo-intent-locale`, `gseo-links-anchor-text`, `gseo-links-internal`, `gseo-authority-site`,
  `gseo-authority-expertise`, `gseo-quality-originality`, `gseo-freshness-deserves`, `gseo-experience-cwv`,
  `gseo-experience-mobile`, `gseo-spam-manual`, `gseo-presentation-title`, `gseo-presentation-snippets`.
- Renamed (IDs unchanged): `gseo-intent-locale` → "Location, language and device context"; `gseo-links-internal` →
  "Internal linking and crawlable links"; `gseo-authority-site` → "Site-wide signals and classifiers".
- Left suspected with 2026-12-22 review notes: `gseo-query-understanding`, `gseo-query-language`,
  `gseo-retrieval-candidate-set`, `gseo-intent-classification`, `gseo-relevance-text-match`,
  `gseo-relevance-entities`, `gseo-freshness-recrawl`.
- Key wording findings: Helpful content became part of core ranking systems in March 2024; Panda (2015) and Penguin
  (2016) retired; "site-wide signals and classifiers"; no single "page experience signal", Core Web Vitals used by
  ranking systems; canonicalisation methods listed "in order of how strongly they can influence canonicalization"
  with HSTS/HTTPS preference and the de-de/de-ch hreflang-cluster example; title links drawn from several sources
  and Google "may choose a different text"; snippets auto-created from page content with meta description fallback
  and "different snippets for different searches"; links crawlable only via `<a href>`; manual actions issued by a
  human reviewer, "some or all of that site will not be shown".
- Dropped an unsupported clause: the snippets guide does not state that structured data influences snippet text —
  removed from the `gseo-presentation-snippets` claim and kept as an open question.

### Verification

- `npm run validate`: PASS — 158 nodes across 6 chains, 35 confirmed, 25 evidence records (19 primary-checked),
  0 errors, 1 expected warning (empty repository register).
- Custom audit script: every evidence reference resolves, no unreferenced evidence records, every confirmed node in
  `data/chains/google-seo.json` cites at least one `primaryChecked` record, node key order unchanged.
- Committed `0e3b3ea`, then `7c45b41` to bump the `google-seo.json` `updated` field to 2026-12-22 (the UI renders it
  as "Evidence reviewed …"). Pushed to `origin/main`; `git status -sb` clean.
- Live verification after the Pages rebuild: `data/evidence.json` and `data/chains/google-seo.json` on
  https://kevincreedycars-debug.github.io/search-marketing-chain/ were byte-identical to the committed files
  (SHA-256 match), live evidence `updated` 2026-12-22 with 25 records, live chain `updated` 2026-12-22 with
  30 confirmed / 7 suspected nodes, and `index.html` returns HTTP 200.

### Environment notes

- `data/evidence.json` has no trailing newline and one record per line in spaced JSON (`{"id": "…", …}`); a strict
  formatter was asserted against all 19 pre-existing record lines before writing (strip the line's leading four
  spaces when comparing). `data/chains/google-seo.json` round-trips through `JSON.stringify(obj, null, 2) + "\n"`.
- `evidence.json` and `google-seo.json` are written only after `JSON.parse` guards; the patch script staged the
  evidence text and wrote both files at the end so a missing node ID aborts before any write.
- PowerShell inline `node -e` quoting is unreliable here (double quotes inside JSON are re-parsed); write `.mjs`
  files to `%TEMP%` and run them. `2>&1 | Out-String -Width 300` is needed to see Node output.
- Fetched source HTML/TXT cache remains at `%TEMP%\smc-src`.

### Outstanding

- Bing primary-source set; separate ChatGPT AEO / Claude AEO chains; `data/research/research-register.json` still
  empty (primary documentation belongs in `data/evidence.json`).
- Human visual review at desktop and mobile widths still pending from Milestone 1.
