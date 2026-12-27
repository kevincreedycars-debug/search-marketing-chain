# Audit — `D:\google-algo-wiki` (read-only), 2026-12-27

**Question put to this audit:** can the owner's existing local Google algorithm leak repository
(`D:\google-algo-wiki`) become the foundation of a local SMC Knowledge Base without rebuilding it, so that
targeted evidence packets can be generated for frontier-model analysis of every Google SEO chain category?

**Method.** Read-only inspection from the SMC workspace. Nothing in the vault was created, edited, moved or
deleted, and no vault content was copied into this repository or uploaded anywhere. Counts below were measured
directly from the files on disk on 2026-12-27, not taken from the vault's own documentation.

**Verdict (short).** **Yes — it can be the foundation, and it should not be rebuilt.** It is already a
high-quality, tiered evidence base with a primary-source anchor (the leaked `google_api_content_warehouse`
schema, 2,593 modules / 14,031 attributes, six archived versions) and 21 written pages (79,075 words) that
tier claims against it. What it lacks is machine-readable structure and any query tooling. Both are cheap to
add from the outside. It should be consumed **in place, read-only**, as an external source vault, never
vendored into this public repository.

---

## 1. Directory structure and existing infrastructure

```text
D:\google-algo-wiki\            11,039 files, 71.7 MB, NOT a git repository
├── README.md          how the vault is meant to be used (LLM-maintained wiki)
├── PROJECT.md         orientation for a fresh session: scope, authority tiers, standing instructions
├── SCHEMA.md          naming rules, page templates, ingestion and maintenance workflows
├── index.md           content map (header counts known-stale, stated openly in the file)
├── log.md             change log, 5 entries, last 2026-08-23
├── algo_penalty_reference.html   stray 5 KB page, not ingested, not logged
├── raw\
│   ├── reference\     the hexdoc: 6 versions of the leaked Elixir package + 3 derived JSON indexes
│   ├── sources\       17 raw captures (9 PDF, 2 TXT, 6 MD)
│   ├── testimonies\   EMPTY
│   └── assets\        EMPTY
└── wiki\
    ├── reference\     1 page  — master-leaked-factors.md (504 KB)
    ├── sources\       18 pages
    ├── analysis\      2 pages
    ├── concepts\      EMPTY
    ├── entities\      EMPTY
    └── testimonies\   EMPTY
```

Infrastructure: an Obsidian vault (wikilinks, no front matter), maintained by an LLM in chat sessions. There
is no build step, no server, no database, no script, no test, no CI and no version control. Governing
conventions live in `SCHEMA.md` and the standing instructions in `PROJECT.md`.

## 2. Document and database formats

| Artefact | Format | Volume |
| --- | --- | --- |
| Leaked schema, canonical index | `raw/reference/factors-index.json` | 4.7 MB; keys `source`, `version`, `module_count`, `attribute_count`, `category_counts`, `modules[]`; each module `{module, name, file, category, summary, attribute_count, attributes[]}`; each attribute `{name, type, default, description}` |
| Cross-version diff | `raw/reference/version-diffs.json` | 300 KB; `versions[]` + `diffs[]` with `modules_added/removed`, `removed_by_category`, `modified_modules` |
| Version summary | `raw/reference/versions-summary.json` | counts per version (0.2.0 → 0.6.1) |
| Per-version index | `raw/reference/versions/<v>/factors-index.json` | 6 files, same schema |
| Primary artefact | `raw/reference/versions/<v>/_outer/contents.tar.gz` + `metadata.config`/`CHECKSUM`/`VERSION`, plus `extracted/` Elixir source tree | 7 × ~1.2 MB tarballs; 2,587–2,593 `.ex` model files per version; 10,931 `.ex` files in total |
| Written knowledge | Markdown, Obsidian wikilinks, no front matter | 39 `.md` files (21 in `wiki/`), 79,075 words |
| Secondary captures | 9 PDF articles, 2 TXT, 6 MD (four of them Google Search Central captures) | 4.8 MB |

No SQLite, no CSV, no Parquet, no YAML/TOML, no scripts of any kind (0 `.py` / `.js` / `.ps1`).

**Correction to `PROJECT.md`:** it states that module and attribute *descriptions* are empty strings in
`factors-index.json`. Measured on the canonical file: **9,520 of 14,031 attributes (67.8%) carry a
description** and **2,033 of 2,593 modules (78.4%) carry a summary**. The vault therefore supports semantic
verification, not only name matching. `PROJECT.md`'s verification pattern (`find_fields_by_substring`) still
works, but its stated limitation is out of date and should be corrected before anyone relies on it.

## 3. Counts: documents, modules and attributes

**Hexdoc (v0.4.0, the peak-content snapshot of the May 2024 leak)**

| Measure | Value |
| --- | --- |
| Modules | 2,593 |
| Attributes | 14,031 |
| Categories | 129 |
| Modules with a summary | 2,033 |
| Attributes with a description | 9,520 |
| Attribute types | `String.t` 4,518 · `integer()` 1,736 · `boolean()` 1,319 · `number()` 903 · `list(String.t)` 539 · `float()` 336 |

Largest categories: `assistant` 303, `google` 205, `geostore` 203, `nlp` 197, `apps` 162, `repository` 157,
`knowledge` 149, `quality` 147, `video` 146, `image` 90, `social` 77, `indexing` 74, `research` 44,
`htmlrender` 35, `trawler` 29; smaller but SEO-heavy: `search` 8, `anchors` 4, `spam` 4, `weboftrust` 4,
`snippets` 3, `local` 6, `crawler` 6.

SEO-term reach (module name/summary or attribute name/description containing the term): `quality` 179 modules
/ 269 attributes, `anchor` 68 / 385, `click` 10 / 85, `author` 16 / 85, `ranking` 11 / 56, `navboost` 16 / 45,
`spam` 9 / 80, `pagerank` 2 / 25, `freshness` 2 / 8.

**Version history (six archived versions)**

| Version | Modules | Attributes | Categories |
| --- | ---: | ---: | ---: |
| 0.2.0 | 2,587 | 14,062 | 128 |
| 0.3.0 | 2,587 | 14,062 | 128 |
| 0.4.0 | 2,593 | 14,031 | 129 |
| 0.5.0 | 174 | 594 | 2 |
| 0.6.0 | 188 | 630 | 2 |
| 0.6.1 | 188 | 630 | 2 |

The 0.4.0 → 0.5.0 step deletes **2,419 modules (93.3%)** and wipes **127 of 129 categories** — the scrub
list is itself a sensitivity signal and is already written up in `wiki/analysis/analysis-version-diffs.md`.

**Written knowledge**

| Measure | Value |
| --- | --- |
| Wiki pages | 21 (18 source, 2 analysis, 1 master reference) |
| Words | 79,075 |
| Authority tags | `[SCRUBBED]` 2,675 · `[PUBLIC]` 180 · `[HEXDOC]` 149 · `[TESTIMONY]` 60 · `[SPECULATIVE]` 37 · `[LIKELY]` 31 · `[CONFIRMED]` 16 · `[NOT FOUND]` 9 · `[UNVERIFIED]` 6 · `[DISPUTED]` 6 · `[GOOGLE-OFFICIAL]` 4 · `[DENIED]` 1 |
| Wikilinks | 3,200, of which **3,048 unresolved** (2,712 `factor-*`, 57 `concept-*`, 24 `person-*`, 21 `algo-*`, 11 `exhibit-*`, 6 `testimony-*`, 5 `technique-*`, 3 `patent-*`) |

## 4. Original Google documentation or secondary interpretation?

Both, and clearly separated — this is the vault's strongest feature.

**Primary (Google's own words or Google's own artefacts)**

- The leaked `google_api_content_warehouse` Elixir packages (six versions with checksums and per-version
  `metadata.config`). These are auto-generated Google client libraries whose `@moduledoc` and attribute text
  is Google's internal proto commentary. Measured signals that the text is internal rather than public API
  documentation: **789** modules/attributes reference internal `go/…` short links, **476** carry internal
  markers ("deprecated", "do not use", "internal"), 6 mention `Qstar`, 30 mention `NSR`. Example:
  `CompressedQualitySignals.siteAuthority` — the field carries a stored description that names a
  quality-NSR site-authority conversion and a Qstar application. The wording is paraphrased here on
  purpose: the stored description is read locally from the vault and is not reproduced in this
  public repository.
- Four 2026-08-23 captures of Google Search Central pages: the Search Quality Rater Guidelines (a structured
  text extraction, **not** a byte-for-byte copy — the binary download was blocked and the canonical URL is
  recorded in the file), the spam policies, the people-first content guidance and the public
  ranking-systems guide. Tagged `[GOOGLE-OFFICIAL]`, tier 3 in the vault's own hierarchy.

**Secondary (third-party interpretation, tiered critically)**

- 9 saved practitioner articles (King, Ansley, Goodwin, Lancheres, Anderson and others), one summary page
  each. They are opinion pieces and are treated as such: per-claim `[HEXDOC]` verification, `[SPECULATIVE]`
  grading of prescriptions, and an explicit `[NOT FOUND]` tier for fabricated field names
  (`authorReputationScore`, `siteNavBrandQualityScore`, `trustedAnchors`, `FreshnessTwiddler` as a field,
  `gibberishScores`, `chrome_trans_clicks`).
- Two deep-research reports, and one patent blurb (`raw/sources/2025-01-patent-us-8407231-*.txt`) which is a
  **one-line summary, not the patent text** — a secondary artefact filed under `raw/`, and the only patent
  material present.

**No DOJ court material is present.** `raw/testimonies/` and `wiki/testimonies/` are both empty, even though
`PROJECT.md` lists the DOJ liability opinion, exhibit PXR0356, the remedies opinion, the final judgment and the
Reid affidavit as part of the intended corpus. The 60 `[TESTIMONY]` tags in source pages therefore rest on
secondary descriptions, not on captured filings.

## 5. Existing search, indexing and extraction capability

- **Index:** `factors-index.json` is a name-indexed flat list — searchable by script, not by a UI. There is
  **no inverted index, no embeddings, no full-text index over the 79k words of wiki prose and no database**.
- **Search:** whatever the reader does by hand — Obsidian search, or the Python snippet in `PROJECT.md`
  (`find_fields_by_substring`) re-typed each session. No saved queries, no CLI, no API.
- **Extraction:** performed once by hand/LLM at ingestion time (tarball → `.ex` tree → `factors-index.json` →
  `master-leaked-factors.md`). The extraction script was **not kept**: no code exists to re-run against a new
  version or a new source.
- **Cross-referencing:** `version-diffs.json` (computed) and the 3,200 wikilinks (authored), of which 95% are
  dangling because the 2,593 `factor-*` concept pages were never created. The master reference links to them
  and only the master reference exists, so navigation beyond it is manual search.
- **Integrity:** no git, no manifest, no checksum record over the wiki pages themselves (only the hex
  tarballs carry `CHECKSUM` files). Nothing records when a page was last verified against a source beyond the
  in-file dates.

## 6. Completeness, provenance and missing material

**Complete enough to be the foundation**

- The primary anchor is whole and verifiable: six versions, six per-version indexes, diffs, canonical v0.4.0.
- Tiering discipline is written down (`SCHEMA.md` authority hierarchy, `PROJECT.md` tier list) and applied
  (149 `[HEXDOC]` claims each citing the field name).
- The scrub analysis (`analysis-version-diffs.md`) is original work: no public summary states it this way.

**Gaps**

1. `raw/testimonies/` empty — the whole testimony class of the intended corpus is missing.
2. Patent material: one 0.4 KB secondary blurb; no patent text, claims or priority dates in primary form.
3. 2,712 dangling `factor-*` links; `wiki/concepts/` and `wiki/entities/` empty. The vault is one master
   reference plus source pages, with no per-factor page.
4. `index.md` header counts stale (states 2 pages / 0 sources; reality is 21 pages / 17 raw captures) —
   acknowledged inside the file.
5. Three raw/wiki filename mismatches recorded in `log.md` (a 2013-03-26 patent page against a 2025-01-… raw
   file; a 2023-11-03 Goodwin page with no matching raw capture).
6. 4,511 attributes (32%) have no description; for those, verification is name-only.
7. No version control and no integrity manifest for the vault's own pages.
8. `algo_penalty_reference.html` sits at the root, unlogged and unindexed.
9. `PROJECT.md`'s "descriptions are empty strings" statement is wrong (§2): at least one standing instruction
   was written against an earlier extraction.

## 7. How it can feed the existing SMC research infrastructure

SMC's rules constrain any integration: a chain node is `confirmed` only when an `evidence.json` record with
`primaryChecked: true` supports the exact claim as worded; repository records are **read-only pointers**;
presentation code never changes a node `status`; nothing unused is committed; no backend, no secrets, no
runtime network dependency; and the public repository is world-readable.

Two consequences follow, and both are hard constraints:

1. **The vault must not be vendored.** It holds leaked internal Google documentation and third-party
   articles. Copying any of it into `kevincreedycars-debug/search-marketing-chain` would publish it.
2. **The vault must not become a source of automatic promotion.** A leaked field name proves a field existed
   in a Google-generated client library in 2024. It does not prove a weighting, a threshold, a current
   mechanism, or that a specific SMC claim is worded correctly. That distinction is already SMC's rule and the
   vault's own rule (`[HEXDOC]` = "confirmed by name", not "confirmed as used").

The natural seam is the one SMC already has: **a local index built outside the repository, and owner-committed
pointers into the vault.**

## 8. Recommended architecture (for Astra's decision — nothing built yet)

### 8.1 Position the vault as an external, read-only source root

- New concept: a **local source root** — a directory on the owner's machine that SMC reads but never writes,
  never commits and never fetches over the network. `D:\google-algo-wiki` is the first.
- Configuration lives in a **gitignored local file** (`local/sources.local.json`, e.g.
  `{ "roots": [{ "id": "google-algo-wiki", "path": "D:/google-algo-wiki", "kind": "local-vault" }] }`), so the
  path never enters the public repository and no other machine needs it.
- Every script that touches the vault refuses to run when the root is missing, and writes its output only
  under `local/` (gitignored). Nothing under `data/` is written by these scripts.

### 8.2 Build a local index over the vault, in one script

`scripts/local-kb-index.mjs` → `local/kb/google-algo-wiki.index.json` (gitignored), containing:

- a **field index**: every module and attribute with `{module, category, attribute, type, summary, description,
  hasDescription, versionsPresent[], scrubbedIn}` — derived from the six per-version `factors-index.json` files,
  so a field carries its own survival history;
- a **page index**: every wiki page with `{path, title, tags[], tiers{}, headings[], wikilinks[], citedFields[]}`;
- a **manifest**: size and modification time (or hash) of every file read, so drift in the vault is detectable
  without touching it.

Cost: one script, no dependencies, a few seconds. This is the "without rebuilding it" step: the vault keeps its
own structure and stays the place a human reads; the index is a derived view SMC can query.

### 8.3 Generate evidence packets per chain category

`scripts/local-kb-packets.mjs --chain=google-seo --category=<id>` →
`local/kb/packets/<chain>/<category>.packet.json` (gitignored), schema `smc.evidence-packet.v1`:

| Field | Source |
| --- | --- |
| `chain`, `category`, `nodes[]` | `data/chains/*.json` (SMC, committed) |
| per node: `claim`, `status`, `limitations`, `questions`, `evidence[]` | `data/chains/*.json` + `data/evidence.json` as recorded today |
| `vault.fields[]` | field-index hits for the node's own vocabulary (name, module, type, description, version survival, `[SCRUBBED]` / `[PUBLIC]`) |
| `vault.pages[]` | wiki pages whose tags cite the node's vocabulary, with the `[HEXDOC]` / `[TESTIMONY]` / `[LIKELY]` tier each claim carries |
| `vault.queries[]` | the exact query that produced each hit, so a packet is reproducible |
| `gaps[]` | what the vault does **not** hold (no testimony file, no patent text, description missing) |
| `prohibitions[]` | the standing rules: a field name is not a weighting; a leak is not current behaviour; nothing in a packet promotes a node |

The packet is the deliverable for frontier-model review: the chain claim on one side, the primary field
evidence on the other, the tier already attached, and the gaps named. It is a **lead document**, not evidence —
the same status as the `paper-lead` rows in the M5.3 workbench.

### 8.4 Route anything the packets produce back through the existing gates

- A field that survives verification and bears on a node becomes an **owner-authored `gleak-` record** in
  `data/research/algorithm-leaks.json` (already the right repository, `submission: owner`), summarised in the
  owner's words, with a `url` pointing at a public reference to the leak — the vault path itself is not public,
  so it cannot be a record's `url`.
- Promotion to `confirmed` still needs an `evidence.json` record with `primaryChecked: true` and an Astra
  adjudication — Milestone 2, currently paused. Packets shorten that work; they do not do it.
- Papers (M5.3) are the right place to write the synthesis; the task queue (M5.4) is the right place to record
  "read this field against this node".

### 8.5 What not to do

- Do not copy the vault, or any part of it, into this repository or any other public location.
- Do not let a script write into `data/`. Index and packets live under `local/` only.
- Do not treat `[HEXDOC]` as `confirmed` — the vault's own definition of `[HEXDOC]` is a name match against a
  2024 package, which is weaker than SMC's `primaryChecked`.
- Do not attempt to close the vault's own gaps (empty `concepts/`, `testimonies/`) from here; those are owner
  decisions inside the vault, and this audit is read-only.

## 9. Answer to the question asked

**Can `D:\google-algo-wiki` be the foundation of the local SMC Knowledge Base without rebuilding it?**

Yes. It already carries the three things that are expensive to produce: a primary artefact with six archived
versions, a tiering discipline that separates Google's own words from practitioner opinion, and 79k words of
written critical analysis that has already checked specific claims against the field index. What it lacks — a
machine-readable index, saved queries, a reproducible packet generator — is roughly one script per concern, and
all of it can be built outside the vault and outside the public repository.

**Recommended sequencing (proposal, awaiting Astra's decision):**

1. `local/` source root + `scripts/local-kb-index.mjs` (index + manifest, gitignored).
2. `scripts/local-kb-packets.mjs` for the Google SEO chain categories, starting with the already adjudicated
   categories (URL discovery → canonicalisation) so a packet can be checked against a known good answer.
3. Owner closes the testimony and patent gaps inside the vault — or registers the DOJ filings in the existing
   `google-court-cases` repository, which already has sources and a record schema for them.
4. Only then consider whether a public `gleak-` record set should be written from the packets; that is
   Milestone 2 work, not this integration.

---

## Postscript (2026-12-27) — Astra approved; the Knowledge Base is built

The architecture above was approved and built as a separate local workspace, **`D:\SMC Knowledge Base`** (own git
repository, no remote; index, matrices and packets gitignored). Decisions and rules: `docs/DECISIONS.md` D-018. The
database is `kb/smc-kb.sqlite` (`smc.local-kb.schema.v1`, Node's built-in `node:sqlite` + FTS5); the Google SEO
coverage matrix, the per-category packets and the evidence-gap plan are written to `out/` and `packets/` there.

Two corrections to this document from measuring the vault again while indexing it:

- `raw/sources` holds **9 PDF, 2 TXT and 6 MD** (17 captures), not 11 PDF / 4 MD; §1, §2 table and §4 are corrected
  above.
- the one stored field description quoted in §4 is now a paraphrase: a public repository should not reproduce
  internal documentation verbatim, and the wording is read locally from the vault instead.

Still read-only, still unpromoted: the vault was unchanged after indexing (the Knowledge Base manifest re-hashes all
11,039 files and reports drift), no node status moved, no evidence record was added, and Milestone 2 remains paused.





