// research-store.js — browser-local research capture.
// Storage key: localStorage["smc.research.v1"] (decision D-004).
// Records are the researcher's own notes. Integrating a record into repository
// data is a separate, commit-backed act.

export const STORAGE_KEY = 'smc.research.v1';
export const STATUSES = ['pending', 'under-review', 'ingested'];
export const ENGINE_OPTIONS = [
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' },
  { id: 'openai', label: 'ChatGPT' },
  { id: 'anthropic', label: 'Claude' },
  { id: 'other', label: 'Other' }
];

function read() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const records = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.records) ? parsed.records : [];
    return records.filter((record) => record && typeof record.url === 'string');
  } catch (error) {
    console.warn('Research store could not be read:', error);
    return [];
  }
}

function write(records) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), records }));
    return true;
  } catch (error) {
    console.warn('Research store could not be written:', error);
    return false;
  }
}

export function loadRecords() {
  return read();
}

export function persist(records) {
  return write(records);
}

export function normaliseUrl(raw) {
  let value = String(raw || '').trim();
  if (!value) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = 'https://' + value;
  let url;
  try {
    url = new URL(value);
  } catch (error) {
    return '';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
  if (!url.hostname || !url.hostname.includes('.')) return '';
  const params = new URLSearchParams();
  url.searchParams.forEach((paramValue, key) => {
    if (/^(utm_|gclid$|fbclid$|msclkid$|ref$|source$)/i.test(key)) return;
    params.append(key, paramValue);
  });
  const query = params.toString();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  return url.protocol + '//' + url.hostname.toLowerCase() + (url.port ? ':' + url.port : '') + path + (query ? '?' + query : '');
}

export function nextId(records) {
  const highest = records.reduce((max, record) => {
    const match = /^RES-(\d+)$/.exec(record.id || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return 'RES-' + String(highest + 1).padStart(4, '0');
}

export function parseUrlLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|');
      return { url: parts[0].trim(), title: parts.slice(1).join('|').trim() };
    });
}

export function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, '');
    return (parsed.hostname.replace(/^www\./, '') + path) || parsed.hostname;
  } catch (error) {
    return url;
  }
}

export function createRecord(records, entry, defaults = {}) {
  const url = normaliseUrl(entry.url);
  return {
    id: nextId(records),
    title: (entry.title || defaults.title || titleFromUrl(url)).slice(0, 200),
    url,
    addedAt: new Date().toISOString(),
    engines: Array.isArray(defaults.engines) && defaults.engines.length ? [...defaults.engines] : ['google'],
    status: 'pending',
    notes: defaults.notes || '',
    findings: defaults.findings || '',
    nodeIds: Array.isArray(defaults.nodeIds) ? [...defaults.nodeIds] : [],
    reviewedAt: null,
    ingestedAt: null
  };
}

// Adds one or more URL entries, skipping anything already stored (by normalised URL).
export function addEntries(entries, defaults = {}) {
  const records = read();
  const known = new Set(records.map((record) => normaliseUrl(record.url)));
  const added = [];
  const skipped = [];
  entries.forEach((entry) => {
    const url = normaliseUrl(entry.url);
    if (!url) {
      skipped.push({ url: entry.url, reason: 'not a valid http(s) URL' });
      return;
    }
    if (known.has(url)) {
      skipped.push({ url, reason: 'already in the research store' });
      return;
    }
    const record = createRecord(records.concat(added), entry, defaults);
    added.push(record);
    known.add(url);
  });
  if (added.length) write(records.concat(added));
  return { added, skipped, records: records.concat(added) };
}

export function updateRecord(id, patch) {
  const records = read();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) return { ok: false, records };
  const record = { ...records[index], ...patch, id };
  if (patch.status === 'under-review' && !record.reviewedAt) record.reviewedAt = new Date().toISOString();
  if (patch.status === 'ingested') {
    record.ingestedAt = new Date().toISOString();
    if (!record.reviewedAt) record.reviewedAt = record.ingestedAt;
  }
  if (patch.status && patch.status !== 'ingested') record.ingestedAt = null;
  records[index] = record;
  write(records);
  return { ok: true, record, records };
}

export function deleteRecord(id) {
  const records = read().filter((record) => record.id !== id);
  write(records);
  return records;
}

export function counts(records) {
  return {
    total: records.length,
    pending: records.filter((record) => record.status === 'pending').length,
    underReview: records.filter((record) => record.status === 'under-review').length,
    ingested: records.filter((record) => record.status === 'ingested').length
  };
}

export function exportEnvelope(records) {
  return {
    app: 'search-marketing-chain',
    schema: 'smc.research.v1',
    exportedAt: new Date().toISOString(),
    records
  };
}

export function importEnvelope(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, error: 'The file is not valid JSON.', added: [], skipped: [] };
  }
  const incoming = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.records) ? parsed.records : null;
  if (!incoming) return { ok: false, error: 'No research records were found in the file.', added: [], skipped: [] };

  const records = read();
  const known = new Set(records.map((record) => normaliseUrl(record.url)));
  const usedIds = new Set(records.map((record) => record.id));
  const added = [];
  const skipped = [];

  incoming.forEach((raw) => {
    const url = normaliseUrl(raw && raw.url);
    if (!url) {
      skipped.push({ url: raw && raw.url, reason: 'not a valid http(s) URL' });
      return;
    }
    if (known.has(url)) {
      skipped.push({ url, reason: 'already in the research store' });
      return;
    }
    const record = {
      id: /^RES-\d{4,}$/.test(raw.id || '') && !usedIds.has(raw.id) ? raw.id : nextId(records.concat(added)),
      title: String(raw.title || titleFromUrl(url)).slice(0, 200),
      url,
      addedAt: raw.addedAt || new Date().toISOString(),
      engines: Array.isArray(raw.engines) && raw.engines.length ? raw.engines.map(String) : ['google'],
      status: STATUSES.includes(raw.status) ? raw.status : 'pending',
      notes: typeof raw.notes === 'string' ? raw.notes : '',
      findings: typeof raw.findings === 'string' ? raw.findings : '',
      nodeIds: Array.isArray(raw.nodeIds) ? raw.nodeIds.map(String) : [],
      reviewedAt: raw.reviewedAt || null,
      ingestedAt: raw.ingestedAt || null
    };
    added.push(record);
    known.add(url);
    usedIds.add(record.id);
  });

  if (added.length) write(records.concat(added));
  return { ok: true, added, skipped, records: records.concat(added) };
}


