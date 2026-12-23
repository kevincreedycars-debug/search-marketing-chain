# SESSION NOTES

Temporary handoff memory — replaced each session. Authoritative state lives in `docs/CURRENT_STATE.md` and
`docs/ACTIVE_MILESTONE.md`.

## 2026-12-23 — Milestone 3.1a: suspected amber restored to the v0.2 palette (v0.3.1)

### Done

- **Values retrieved from Git, not re-invented.** `git show 0bab68c:assets/css/app.css` (v0.2, `d15da39^`) holds
  `[data-status="suspected"] { --surface-hi #6E4206; --surface-lo #563204; --surface-deep #341E03; --face-edge #FFB347;
  --face-glow 255,153,0; --on-surface #FFF4E2 }`, and the v0.2 border was `rgba(var(--face-glow), 0.72)`. v0.2 connector
  tone was `#FFB347` (flow / dots / active) with `rgba(255,179,71,…)` cores and `255,153,0` glow — v0.3's amber
  connectors were already drifting pale (`#FFCF8A`, `#FFBE62`, `#FFB54C`, `#FFD08A`).
- `assets/css/app.css` (only file changed, +29/−21):
  - `[data-status="suspected"]` → `--surface-top #FFB347`, `--surface-top-2 #F59E0B`, `--surface-hi #6E4206`,
    `--surface-mid #603905`, `--surface-lo #563204`, `--surface-side #563204`, `--surface-deep #341E03`,
    `--rim-rgb 255, 153, 0`, `--face-edge #FFB347`, `--face-glow 255, 153, 0`, `--on-surface #FFF4E2`. Tokens v0.2
    never had are mapped, not invented: `--surface-mid` is the v0.2 hi→lo ramp at this file's 34% stop, `--surface-side`
    is the v0.2 lo face (confirmed uses the same side≈lo relationship), `--surface-top/-2` use the v0.2 highlight
    orange `#FFB347` and brand amber `#F59E0B`, `--rim-rgb` is the v0.2 glow triplet that drew the v0.2 border.
  - Suspected connectors: `.conn.is-susp` / `.conn.is-related` / `.conn.is-active.is-susp` → `rgba(255,179,71,…)`;
    `.conn-flow.is-susp`, `.conn-dot.is-susp`, `.conn-dot.is-related`, `.conn-dot.is-head.is-susp` (stroke `#FFF4E2`),
    `.conn-dot.is-active.is-head.is-susp` and `.conn-arrow.is-active.is-susp` → `#FFB347`; `.conn-arrow.is-susp` →
    `rgba(255,179,71,0.78)`. Halos already used `255,153,0`.
  - `.node::before` top face and `.primary` border now inherit the orange `--rim-rgb`, so the beige/bronze top face is
    gone. No structural rule, size, depth token or gradient stop was touched.
- Untouched: emerald confirmed block, neutral block, `chain-view.js` (assigns only `is-ok`/`is-susp`, holds no
  colours), `app.js`, `evidence-panel.js`, all data files, sidebar/topbar/evidence panel/controls.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning.
- Scanline of the rebuilt bing-seo capture (`sample.html`, x = 0.3646 of the frame): top face `#FDB54B`, face
  `#724913 → #5C3604 → #3A2202`, extrusion `#563204` / `#432702`. v0.2 master capture at the same x: `#774F1A →
  #382003`, extrusion `#3D2302` — same hue (~34°) and saturation (~0.91), brightness at or above v0.2.
- Smoke harness, all six chains: `TOTAL FAILURES: 0`. Top-level dump of `#/bing-seo`: 47 conn / 47 halo / 47 flow /
  47 head dots / 15 arrows.
- Screenshots (gitignored `screenshots/tmp/`): `amberfix-before-{bing,master,google}.png`,
  `amberfix-after-{bing,master,google}.png`, `amberfix-sel-{bing,google-susp}.png`, `amberfix-mobile-bing.png`, plus
  `crop-after-primary.png`, `crop-after-node.png` against `crop-v02-primary.png`, `crop-v02-node.png` (2× crops via
  the new `screenshots/tmp/crop.html`, same-origin server required).
- Google SEO stays visually identical; only its 7 suspected nodes and their connectors moved.
- Live verification (commit `17087dd`): Pages CSS served byte-identical to the committed blob (39,538 bytes,
  sha256 `e9319a2c…`, `--rim-rgb: 255, 153, 0` present, old `211, 177, 131` gone); live `#/bing-seo` screenshot
  bit-identical to the local capture; live DOM 47 conn / 47 halo / 47 flow / 47 head dots / 15 arrows. Pages needed
  roughly 70 seconds after the push before the new CSS appeared — poll with a cache-busting query string.

### Next

- Await human approval of the amber in a real browser. Milestone 2 (Bing primary-source set, ChatGPT/Claude AEO
  chains, research register, the 7 suspected google-seo nodes) stays paused until then.

## 2026-12-23 — Milestone 3.1: visual refinement v0.3 (3D nodes, illuminated connectors)

### Done

- **Materials calibrated from the reference, not guessed.** Sampled vertical scanlines of
  `docs/design-reference/dashboard-north-star.webp` through the Discovery bar, the Crawl eligibility bar and the
  "URL existence & signals" node, then the rendered page: reference emerald front face `#0E3823` → `#062715` with a
  lit top face `#47685F` → `#AAD3C1`; amber front face `#4D3B1C` → `#2B2014` with a top face `#6D5C3B` → `#867252`;
  emerald node body ≈ `#192F28` → `#0B1C16` with a `#6F9A8C` rim. The reference is **dark** with pale rim lighting —
  the first v0.3 attempt (bright saturated faces) was wrong and was re-tokenised.
- `assets/css/app.css`:
  - `[data-status]` blocks now declare a full material: `--surface-top-2`/`--surface-top` (lit top face),
    `--surface-hi`/`--surface-mid`/`--surface-lo`/`--surface-deep` (front-face gradient), `--surface-side` (extruded
    face), `--rim-rgb` (desaturated rim light) and `--face-glow` (glow, unchanged). Neutral keeps the same shape.
  - `--depth-1/2/3` = 12px / 8px / 5px (was 14/9/6). `chain-view.js` reads these for connector anchors, so the CSS
    faces and the SVG anchors move together.
  - `.primary`: 66px slab, 16px label, 22px icon, 24px status mark, 4px radius, `--rim-rgb` border, dark emerald/amber
    front face with a 24% top sheen, `::before` lit top face as a clipped parallelogram
    (`clip-path: polygon(0 100%, var(--depth-1) 0, 100% 0, calc(100% - var(--depth-1)) 100%)`), solid box-shadow
    extrusion stack 2px → 12px in `--surface-side`/`--surface-deep`, bevelled insets, `0 0 30px` glow, `::after`
    under-glow kept (now `z-index: -2`).
  - `.node`: 3px radius, rim-light border plus the 3px `--face-edge` accent, status-tinted body from
    `rgba(var(--face-glow), …)` over graphite, `::before` lit top face (`--face-h` 6px, 4px on `.node-l3`), solid
    extrusion 1px → 8px (5px at level 3), brighter hover and `aria-pressed` states. Node type 12.5px → 13px (12px at
    level 3); `.branches` gap 7px → 12px, `padding-top` 3px → 8px; `.node-children` gap 9px → 12px.
  - Connectors: new `.conn-halo` layer; core 1.3px → 2.1px (2.8px `.is-step`, 3.2px active, 4px active step);
    `.conn-flow` dash `7 33` (period 40, `@keyframes flow` → `-40`), 4.4s / 2.1s active; dots 1.6px stroke with filled
    `.is-head` target dots; `.conn-arrow` 0.8 alpha with per-tone drop-shadow on the active path.
  - Hierarchy: `.branches` max-width 420px → 372px (480px at ≥2200px), `.category` padding-bottom 34px → 40px,
    1420px breakpoint primary 58px / 14.5px / 20px icon, ≤760px hides `.conn-halo.is-step` alongside the other step
    layers, reduced-motion keeps `.conn-flow` at 0.45 opacity.
- `assets/js/chain-view.js`: connector emitter gains the halo path and a `conn-dot is-head` target dot (control dot
  r 3 → 3.4, head dot r 3.8 → 4.4); the stage connector now lands on the next platform's top face (`topY - 2`, was
  `- 8`) with a bigger arrowhead (±7 wide, 14 tall).
- Untouched on purpose: sidebar, topbar, evidence panel, toolbar, expand chevrons, `app.js`, `evidence-panel.js`,
  every data file, the validator. No global application bar was added.

### Verification

- `npm run validate`: PASS — 6 chains, 80 categories, 158 nodes (35 confirmed, 123 suspected), 25 evidence records
  (19 primary-checked), 0 errors, 1 expected warning (empty repository register). `git diff --stat` = only
  `assets/css/app.css` (+228/−117) and `assets/js/chain-view.js` — research content provably unchanged.
- `node --check assets/js/chain-view.js` clean.
- Smoke harness (`screenshots/tmp/smoke.html`, headless Edge, all six chains): `TOTAL FAILURES: 0`; google-seo 52
  connectors / 52 flow / 52 halos, 2 `is-active` on deep-link selection, 8 evidence sections; bing 47 connectors.
- Width probes (`screenshots/tmp/probe.html#w=&h=&chain=`): 414×896, 620×900, 1080×900, 1366×900, 1920×1080 on
  google-seo plus 414×896 master-optimisation — all `widest-overflow=none`, `faded-count=0`, doc width ≤ viewport.
- Top-level deep-link dumps (`#/<chain>/<first node>`): google-aeo 35 conn / 35 halo / 70 dot / 35 head / 11 arrow /
  1 active; claude-aeo 35/35/70/35/11/1; master-optimisation 28/28/56/28/11/1; `has-selection` present in each.
- Screenshots in `screenshots/tmp/` (gitignored): `before-v03-1920x1080.png`, `before-v03-2560x1440.png` (captured
  from the live Pages URL before any edit), `after-v03-1920x1080.png`, `after-v03-2560x1440.png`,
  `after-v03-1920-active.png` (selected XML sitemaps — active + related paths), `after-v03-1920-master.png` (all
  amber), `after-v03-1920-bing.png`, `after-v03-mobile-414x896.png`.

### Environment notes

- Local preview: `python -m http.server 4173 --bind 127.0.0.1` works for the probes and screenshots. Iframe harnesses
  must be opened on the **same origin** as the app (`http://localhost:4173/screenshots/tmp/smoke.html`, app iframe
  `http://localhost:4173/`) or every `contentWindow` access throws `SecurityError`; `127.0.0.1` vs `localhost` counts
  as cross-origin.
- Headless Edge strips `?query` from probe URLs — all harness parameters go in the hash
  (`sample.html#src=./shot.png&vx=0.3&y0=0.25&y1=0.34&steps=44`).
- `screenshots/tmp/sample.html` is a pixel-sampling harness: it draws an image into a canvas and prints `#rrggbb` rows
  for a vertical scanline. Use it to compare the reference against rendered screenshots numerically instead of by eye.
- `--dump-dom` returns before async `setTimeout` chains finish unless the harness completes inside the virtual time
  budget; adding a `try/catch` that writes `HARNESS ERROR` into `<pre id="out">` is what surfaced the origin problem.
- PowerShell mangles em dashes and long lines in captured output; write to a file with `Out-File -Encoding utf8` and
  print only the fields you need.

### Live verification

- Pushed `d15da39` to `main`. The first push attempt was rejected (HTTP 403): Git Credential Manager had the
  `clickslicegit` GitHub account active, which has no write access to this repository. `gh auth switch --user
  kevincreedycars-debug` fixed it (both accounts were already logged in with `repo` scope). Do **not** pin
  `credential.https://github.com.username` locally — that made `gh`'s credential helper hang on a prompt instead.
- Live checks: Pages URL HTTP 200; served `assets/css/app.css` (38,758 bytes) and `assets/js/chain-view.js`
  (31,808 bytes) are byte-identical to `git show HEAD:` blobs and contain `--surface-top-2`, `--rim-rgb`,
  `conn-halo`, `is-head`. Live DOM dump of `#/google-seo/gseo-discovery-sitemaps`: 5 stage groups, 16 categories,
  37 nodes, 52 connectors, 52 halos, 52 head dots, 2 active paths, `has-selection`. Live screenshots
  `live-v03-1920x1080.png` and `live-v03-2560x1440.png` are bit-identical (matching SHA-256) to the local
  `after-v03-*` captures.

### Residual differences vs the north-star reference

- Reference has a full app bar with brand mark, wordmark and a chain dropdown; ours keeps the brand in the sidebar and
  the chain name + status legend in the topbar (deliberately — no global bar was to be added).
- Reference node rows carry a leading status icon only; ours keeps the trailing expand chevron because it is the
  only affordance for branches.
- Reference panel labels its sections Claim / Evidence / Unknowns / Optimisation actions; ours keeps the repository
  vocabulary (Claim / Explanation / Evidence / Limitations / Open questions / Recommendations).
- Reference stage brackets are slim neutral lines; ours keeps the emerald-tinted bracket with the mono stage label.
- Reference child nodes are narrower still (≈13% of canvas width) and their labels are short; ours are 372px wide
  because the research node names are full claims.
- Reference bars carry a slightly stronger outer bloom; ours keeps `0 0 30px rgba(glow, 0.20)` plus the under-glow so
  text contrast stays comfortable.
- Reference animates light packets more slowly and sparsely; ours runs a 7/33 dash at 4.4s (2.1s on the active path).

### Outstanding

- Human visual approval of the v0.3 dashboard in a real browser at desktop and mobile widths — all evidence here is
  headless Edge plus screenshot review.
- Milestone 2 (paused, not cancelled): Bing primary-source set, separate ChatGPT AEO / Claude AEO chains, seeding
  `data/research/research-register.json`, and the 7 still-suspected Google SEO nodes. Do not resume until the user has
  approved the dashboard.

