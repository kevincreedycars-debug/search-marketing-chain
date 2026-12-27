// research-triage.js — derived triage helpers (M5.3). Everything here is computed at render
// time from data that already exists: nothing is written back, no node status changes and no
// evidence record is created. A suggestion says "this record shares distinctive wording with
// this node", which is a reason to read the record against the node, never a finding.

import { state } from './data.js';

const MIN_TERM_LENGTH = 4;
const MAX_PROPOSALS = 5;
const MIN_SCORE = 1.6;
const RELATIVE_FLOOR = 0.45;
const MAX_DF_RATIO = 0.2;
const MIN_MATCHED_TERMS = 2;
const MAX_MATCHED_TERMS = 4;

// Words that carry no subject: ordinary English plus the boilerplate of patent, court,
// product and news text. Without this, a patent record would match every node on "system",
// "method" or "plurality" and the suggestion would mean nothing.
const STOPWORDS = new Set((
  'this that with from have been will were which their there these those into over under ' +
  'about after before between during through other others such than then them they what ' +
  'when where while your also more most less least every each some only very just like ' +
  'make makes made used uses using use based upon within without toward towards among ' +
  'against because however therefore including includes include included ' +
  'provide provides provided providing generate generates generated generating determine ' +
  'determines determined determining identify identifies identified identifying receive ' +
  'receives received receiving obtain obtains obtained obtaining present presents ' +
  'plurality system systems method methods computer computers apparatus device devices ' +
  'medium media memory processor processors server servers network networks data ' +
  'information first second third fourth said wherein whereby according claim claims ' +
  'claimed embodiment embodiments example examples user users page pages site sites web ' +
  'online google update updated updates new news report reports reported article articles ' +
  'post posts blog blogs published publish publication paper papers study studies research ' +
  'researcher researchers result results show shows showed shown found find finds finding ' +
  'findings test tests tested testing case cases court courts filing filings filed ' +
  'document documents documentation official company companies product products feature ' +
  'features number numbers year years time times today'
).split(/\s+/));

// A plural carries no extra meaning here, so it is folded to a stem before matching.
function stem(word) {
  if (word.length > 5 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us')) return word.slice(0, -1);
  return word;
}

export function tokenize(text) {
  const out = new Set();
  if (!text) return out;
  const words = String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/);
  for (const word of words) {
    if (word.length < MIN_TERM_LENGTH) continue;
    if (STOPWORDS.has(word)) continue;
    out.add(stem(word));
  }
  return out;
}

export function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

// One entry per node in every chain, with the distinct terms its name and claim use. The
// document frequency of each term drives the weighting, so a word that appears in one node
// counts for far more than a word that appears in fifty.
export function buildNodeIndex(chains, order) {
  const entries = [];
  const df = new Map();
  (order || Object.keys(chains || {})).forEach((chainId) => {
    const chain = (chains || {})[chainId];
    if (!chain) return;
    (chain.categories || []).forEach((category) => {
      (category.flatNodes || []).forEach((node) => {
        const nameTerms = tokenize(node.name);
        const terms = new Set([...nameTerms, ...tokenize(node.claim)]);
        terms.forEach((term) => df.set(term, (df.get(term) || 0) + 1));
        entries.push({
          chainId,
          chainName: chain.name,
          categoryId: category.id,
          nodeId: node.id,
          nodeName: node.name,
          status: node.status,
          nameTerms,
          terms
        });
      });
    });
  });
  const total = entries.length || 1;
  // A term that most nodes use ("search", "index", "query") says nothing about where a record
  // belongs, so beyond the ratio it scores zero and stops matching.
  const idf = (term) => {
    const count = df.get(term) || 0;
    if (!count || count / total > MAX_DF_RATIO) return 0;
    return Math.log(1 + total / (1 + count));
  };
  return { entries, idf };
}

let cachedIndex = null;

// The one index the views share, built from the loaded chains on first use.
export function chainIndex() {
  if (!cachedIndex) cachedIndex = buildNodeIndex(state.chains, state.order);
  return cachedIndex;
}

export function resetTriageIndex() {
  cachedIndex = null;
}

// Suggests where a collected record might belong. Returns at most `limit` nodes with the
// terms that caused the match, highest score first; nothing is stored and no status moves.
export function nodeProposalsFor(record, index, options) {
  const limit = (options && options.limit) || MAX_PROPOSALS;
  const source = index || chainIndex();
  if (!source || !source.entries.length) return [];
  const terms = tokenize([record && record.title, record && record.summary].filter(Boolean).join(' '));
  if (!terms.size) return [];

  const scored = [];
  source.entries.forEach((entry) => {
    let score = 0;
    const matched = [];
    terms.forEach((term) => {
      if (!entry.terms.has(term)) return;
      const weight = source.idf(term) * (entry.nameTerms.has(term) ? 2 : 1);
      if (!weight) return;
      score += weight;
      matched.push({ term, weight });
    });
    if (!matched.length || score < MIN_SCORE) return;
    // One ordinary shared word is a coincidence, not a lead: a proposal needs two distinct
    // terms, or a term the node is actually named after.
    const nameHit = matched.some((item) => entry.nameTerms.has(item.term));
    if (!nameHit && matched.length < MIN_MATCHED_TERMS) return;
    matched.sort((left, right) => right.weight - left.weight || left.term.localeCompare(right.term));
    scored.push({
      ...entry,
      score: Math.round(score * 100) / 100,
      matched: matched.slice(0, MAX_MATCHED_TERMS).map((item) => item.term)
    });
  });

  scored.sort((left, right) => right.score - left.score || left.nodeId.localeCompare(right.nodeId));
  const top = scored.length ? scored[0].score : 0;
  return scored.filter((entry) => entry.score >= top * RELATIVE_FLOOR).slice(0, limit);
}

// The digest answers one question per record: is this new since anyone last looked at it, and
// does it point at a node? A record counts as new when it first appeared on the newest
// collection run's date and has never been adjudicated. It reports; it decides nothing.
export function recordDigest(records, options) {
  const list = records || [];
  const latestRunAt = (options && options.latestRunAt) || '';
  const day = latestRunAt ? String(latestRunAt).slice(0, 10) : '';
  const summary = { total: list.length, fresh: 0, unreviewed: 0, suggested: 0, records: [] };
  list.forEach((record) => {
    const fresh = Boolean(day) && String(record.firstSeen || '').slice(0, 10) === day;
    const suggested = Boolean(record.suggestedNode && record.suggestedNode.nodeId);
    const unreviewed = (record.reviewStatus || 'unreviewed') === 'unreviewed';
    if (fresh) summary.fresh += 1;
    if (unreviewed) summary.unreviewed += 1;
    if (suggested) summary.suggested += 1;
    if (fresh || suggested) {
      summary.records.push({
        id: record.id,
        kind: record.kind,
        title: record.title,
        fresh,
        unreviewed,
        suggestedNodeId: suggested ? record.suggestedNode.nodeId : ''
      });
    }
  });
  return { day, ...summary };
}

// An exportable packet: the template's questions, the claim a paper is written about, the
// evidence already recorded for that claim, and the collected records gathered as pointers.
// It carries the publisher's own words only; nothing is summarised or invented on the way out.
export function buildResearchPacket(template, context) {
  const ctx = context || {};
  const evidence = ctx.evidence || state.evidence;
  const node = ctx.node || null;
  return {
    schema: 'smc.research-packet.v1',
    generated: ctx.generated || null,
    template: template ? { id: template.id, name: template.name, purpose: template.purpose } : null,
    principles: ctx.principles || [],
    claim: node
      ? {
          chainId: ctx.chainId || '',
          chainName: ctx.chainName || '',
          nodeId: node.id,
          nodeName: node.name,
          status: node.status,
          claim: node.claim,
          limitations: node.limitations || [],
          questions: node.questions || []
        }
      : null,
    evidence: node
      ? (node.evidence || [])
          .map((id) => evidence.get && evidence.get(id))
          .filter(Boolean)
          .map((record) => ({
            id: record.id,
            type: record.type,
            title: record.title,
            publisher: record.publisher,
            url: record.url,
            date: record.date,
            primaryChecked: Boolean(record.primaryChecked),
            scope: record.scope || ''
          }))
      : [],
    records: (ctx.records || []).map((record) => ({
      repository: record.repository || '',
      id: record.id,
      kind: record.kind,
      title: record.title,
      publisher: record.publisher || '',
      url: record.url || '',
      publishedAt: record.publishedAt || '',
      firstSeen: record.firstSeen || '',
      reviewStatus: record.reviewStatus || 'unreviewed'
    })),
    sections: template
      ? (template.sections || []).map((section) => ({
          id: section.id,
          label: section.label,
          prompt: section.prompt,
          required: Boolean(section.required),
          minWords: section.minWords || 0,
          answer: ''
        }))
      : []
  };
}
