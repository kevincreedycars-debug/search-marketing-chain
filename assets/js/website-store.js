// website-store.js — the browser side of the website registry (Milestone 9).
//
// The committed registry (data/website-registry.json) holds synthetic records only. A website the
// owner adds here is written to this browser first (localStorage smc.websites.v1) and stays there:
// it is never committed to the repository, never served by GitHub Pages and never sent to a private
// backend, because no private backend exists yet. No credential is asked for or stored: a
// connection records a credential state, never a value.
//
// Nothing in this module connects to a website, runs an audit or writes a chain, an evidence record
// or the research register. A website becomes connected only through a recorded read test, which
// this store cannot perform.

import * as rules from './website-rules.js';

export const STORE_KEY = 'smc.websites.v1';
export const EXPORT_SCHEMA = 'smc.website-registry.local.v1';

function readStore() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.websites) ? parsed.websites : [];
    return list
      .filter((website) => website && typeof website.id === 'string' && website.id)
      .map((website) => ({ ...website, record: 'browser-local' }));
  } catch (error) {
    console.warn('Website registry could not be read:', error);
    return [];
  }
}

function writeStore(websites) {
  try {
    window.localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ version: 1, schema: EXPORT_SCHEMA, savedAt: new Date().toISOString(), websites })
    );
    return true;
  } catch (error) {
    console.warn('Website registry could not be written:', error);
    return false;
  }
}

export function loadLocalWebsites() {
  return readStore();
}

// The registry the dashboard shows: the committed synthetic records plus the websites this browser
// holds. A committed id always wins, so a stale local copy can never shadow a committed record.
export function allWebsites(committedDoc) {
  const committed = committedDoc && Array.isArray(committedDoc.websites) ? committedDoc.websites : [];
  const taken = new Set(committed.map((website) => website.id));
  return [
    ...committed.map((website) => ({ ...website, record: 'synthetic' })),
    ...readStore().filter((website) => !taken.has(website.id))
  ];
}

export function findWebsite(committedDoc, websiteId) {
  return allWebsites(committedDoc).find((website) => website.id === websiteId) || null;
}

export function counts(committedDoc) {
  const all = allWebsites(committedDoc);
  return {
    total: all.length,
    synthetic: all.filter((website) => website.record === 'synthetic').length,
    local: all.filter((website) => website.record !== 'synthetic').length
  };
}

// Adding a website: the same rule set the validator runs (assets/js/website-rules.js). A duplicate
// domain is refused, an unsupported platform is refused, and a credential is never an input.
export function addWebsite(input, context) {
  const ctx = context || {};
  const committed = ctx.committedDoc && Array.isArray(ctx.committedDoc.websites) ? ctx.committedDoc.websites : [];
  const portfolios = ctx.committedDoc && Array.isArray(ctx.committedDoc.portfolios) ? ctx.committedDoc.portfolios : [];
  const result = rules.validateWebsiteInput(input, {
    websites: allWebsites(ctx.committedDoc),
    existing: [...committed, ...readStore()],
    portfolios,
    record: 'browser-local',
    today: ctx.today
  });
  if (!result.ok) return { ok: false, errors: result.errors, website: null };
  const local = readStore();
  const website = { ...result.website, record: 'browser-local' };
  local.push(website);
  if (!writeStore(local)) {
    return { ok: false, errors: ['This browser refused to store the record, so nothing was added.'], website: null };
  }
  return { ok: true, errors: [], website };
}

// Connection management is for the owner's own browser records only: a committed synthetic record
// is edited in data/website-registry.json, not here. The state is limited to the non-operational
// ones — `connected` needs a recorded read test and cannot be set from this browser.
export function updateConnection(websiteId, connectorId, patch, context) {
  const ctx = context || {};
  const local = readStore();
  const index = local.findIndex((website) => website.id === websiteId);
  if (index === -1) {
    const committed = ctx.committedDoc && Array.isArray(ctx.committedDoc.websites)
      ? ctx.committedDoc.websites.find((website) => website.id === websiteId)
      : null;
    return {
      ok: false,
      errors: [committed
        ? 'This is a committed synthetic record: edit data/website-registry.json to change it.'
        : 'That website is not in this browser.'],
      website: null
    };
  }
  const change = rules.applyConnectionChange(local[index], connectorId, patch, { today: ctx.today });
  if (!change.ok) return change;
  local[index] = { ...change.website, record: 'browser-local' };
  if (!writeStore(local)) return { ok: false, errors: ['This browser refused to store the change.'], website: null };
  return { ok: true, errors: [], website: local[index] };
}

export function removeWebsite(websiteId) {
  const local = readStore();
  const next = local.filter((website) => website.id !== websiteId);
  if (next.length === local.length) return { ok: false, removed: 0, websites: local };
  writeStore(next);
  return { ok: true, removed: 1, websites: next };
}

// The owner's copy: the browser records exported as JSON, for the owner to keep on their own
// machine. It is never committed: the export says so in its own note.
export function exportLocal() {
  return JSON.stringify({
    schema: EXPORT_SCHEMA,
    note: 'Browser-local website records. Never commit this file: it is the owner\'s private inventory.',
    exportedAt: new Date().toISOString(),
    websites: readStore()
  }, null, 2);
}

// Importing a copy back: every record is re-checked with the same rules and a duplicate domain is
// refused, the way Add Website refuses one.
export function importLocal(text, context) {
  const ctx = context || {};
  let parsed = null;
  try {
    parsed = JSON.parse(String(text || ''));
  } catch (error) {
    return { ok: false, error: 'That file is not JSON.', added: [], refused: [] };
  }
  const incoming = parsed && Array.isArray(parsed.websites) ? parsed.websites : [];
  if (!incoming.length) return { ok: false, error: 'The file holds no website records.', added: [], refused: [] };
  const added = [];
  const refused = [];
  incoming.forEach((website) => {
    const result = addWebsite({
      id: website.id,
      name: website.name,
      domain: website.domain,
      portfolioId: website.portfolioId,
      stack: website.stack,
      type: website.type,
      objectives: website.objectives,
      markets: website.markets,
      languages: website.languages,
      engines: website.engines,
      notes: website.notes
    }, ctx);
    if (result.ok) added.push(result.website);
    else refused.push({ id: website && website.id ? website.id : 'unknown', errors: result.errors });
  });
  return { ok: true, error: '', added, refused };
}

