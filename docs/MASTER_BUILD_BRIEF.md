# MASTER BUILD BRIEF — Search Marketing Chain

> Historical: this is the Milestone 1 brief, written while the platform carried its original name. Since Milestone 7
> the platform is the **Search Marketing Engine** and the *Search Marketing Chain* is the optimisation chain inside it
> (`docs/DECISIONS.md` D-025). The scope below is kept as written; the current roadmap is `docs/NEXT_STEPS.md`.

## Objective

Build an interactive search marketing research platform covering SEO and AEO across multiple search and answer
engines. The long-term goal is to identify, categorise, research and validate every known or suspected factor that
contributes to search rankings and AI answer visibility, then turn those findings into one evidence-backed website
optimisation workflow.

## Scope of Milestone 1 — Live Proof of Concept v0.1

In scope:

- Public GitHub repository and live GitHub Pages dashboard.
- Eight sidebar destinations: Google SEO, Bing SEO, Google AEO, ChatGPT AEO, Claude AEO, Master Optimisation Chain,
  Research Inbox, Research Ingested.
- Six interactive chains (five engines + master optimisation) with provisional categories and representative nodes.
- Contextual evidence panel for every node.
- Confirmed / suspected classification with conservative evidence rules.
- Research Inbox and Research Ingested backed by browser `localStorage`, with JSON export/import.
- Development harness and project memory.

Out of scope for Milestone 1: automated article analysis, evidence adjudication, shared research database, site
auditing, keyword research, monitoring, multi-device sync, accounts, backend, paid APIs.

## Delivery model

- Astra: architecture, planning, research direction, evidence adjudication, QA.
- Implementation agent (Cline): implementation, testing, documentation, deployment.
- GitHub: permanent source of truth.

## Research integrity rules

1. GREEN = confirmed: the exact claim is supported by verified, sufficiently strong evidence.
2. ORANGE = suspected: unconfirmed, partial, untested or unreviewed. All new nodes start here.
3. Evidence types: official documentation, algorithm leaks and disclosures, court documentation and testimony,
   research papers, patents, controlled experiments, industry observations.
4. A patent does not prove deployment; correlation does not prove causation; a leak is scoped to its context.
5. Separate "documented to exist" from "weighting/threshold unknown".
6. Chains are conceptual research maps, not verified representations of proprietary algorithm execution order.

## Success criteria (Milestone 1)

- Repository public, Pages live, verified by fetching the live URL.
- All eight destinations functional; Google SEO is the default landing view.
- Every node opens the evidence panel with claim, explanation, evidence, limitations, questions, recommendations.
- Filtering by confirmed/suspected, search, zoom, expand/collapse and related-node highlighting work.
- Master Optimisation actions expose linked engine nodes and navigate into them.
- Research Inbox stores, dedupes, edits, transitions status, archives to Research Ingested, survives refresh,
  and exports/imports JSON.
- No console errors; desktop and mobile layouts checked.
