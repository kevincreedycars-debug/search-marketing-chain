# Fixtures Test Site — the controlled crawl target

A deliberately broken website, served on `127.0.0.1` by `scripts/fixture-site.mjs`. It is the
target the Milestone 10 audit engine is demonstrated against: framework, checks and task engine
all read this site's real HTTP responses, not a mock.

Nothing here is a real site. Every page is a local HTML file; the server adds the responses a
static file server cannot (redirect chains, a `X-Robots-Tag` header, a `robots.txt` that blocks one
path, a sitemap that names a page nothing links to).

## Seeded faults, and the check that should find each one

| Seeded on | Fault | Check |
| --- | --- | --- |
| `/robots-blocked/` | `Disallow: /robots-blocked/` in robots.txt while the home page links to it | `chk-robots-disallowed` |
| `/noindex-page/` | `meta robots noindex` on a page the sitemap still lists | `chk-noindex-on-linked-pages`, `chk-sitemap-consistency` |
| `/x-robots-page/` | `X-Robots-Tag: noindex` header, sitemap still lists the URL | `chk-noindex-on-linked-pages`, `chk-sitemap-consistency` |
| `/missing-page/` | linked from the home page, answers 404 | `chk-broken-internal-links` |
| `/gone-category/` | 301 to `/missing-category/`, which answers 404 | `chk-redirect-chains`, `chk-broken-internal-links` |
| `/old-category/` | two-hop chain to `/category/` | `chk-redirect-chains`, `chk-redirecting-internal-links` |
| `/blog/post-c/` | canonical points at `/blog/missing-target/` (404) | `chk-canonical-target`, `chk-sitemap-consistency` |
| `/products/widget/` | no meta description, no h1, image without alt, no structured data | `chk-meta-description-missing-or-duplicate`, `chk-heading-structure`, `chk-structured-data-missing` |
| `/blog/post-a/` and `/blog/post-b/` | identical title and meta description | `chk-title-missing-or-duplicate`, `chk-meta-description-missing-or-duplicate` |
| `/invalid-jsonld/` | JSON-LD that does not parse | `chk-structured-data-invalid` |
| `/orphan/` | in the sitemap, nothing links to it | `chk-orphan-pages` |
| `/deep/one/two/three/` | four clicks from the home page; no title, no description | `chk-crawl-depth`, `chk-title-missing-or-duplicate` |
| `/bad-anchor/` | `click here`, an empty anchor and the URL as anchor text | `chk-anchor-quality` |
| sitemap | `/missing-sitemap-page/` does not exist; `/bad-anchor/` has no `lastmod` | `chk-sitemap-consistency`, `chk-sitemap-lastmod` |

## What the fixture deliberately does not seed

No JavaScript-rendered content (there is no renderer to compare against), no Core Web Vitals
data, no Search Console or GA4 data and no mobile variant: those checks are declared `blocked` and
say so. The image has no alt attribute — the crawl records it, but no check reports alt text as a
finding in this build (the check registry is the authority on what runs).
