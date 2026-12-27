// intake-rules.js — the pure rules for a research submission (Milestone 6).
//
// A submission is a durable pointer: one thing the owner wants researched, with the provenance
// it arrived with (a URL, an uploaded file, pasted text, a personal note or a proposed SEO
// experiment), a permanent id, the date it was submitted and the processing status it is at.
// Nothing here writes data and nothing here is evidence: a submission never changes a node
// status, never adds an evidence record and is never promoted.

export const INTAKE_SCHEMA = 'smc.intake.v1';
export const BUNDLE_SCHEMA = 'smc.intake-bundle.v1';
export const SUBMISSION_PREFIX = 'sub-';
export const ID_PATTERN = /^sub-\d{8}-[a-z0-9]{4}(?:-\d+)?$/;

// The kinds of thing a researcher submits. The kind is derived from what was submitted
// (host, file extension, mime type, which form was used) rather than typed in by hand.
export const SOURCE_TYPES = [
  'url', 'x-thread', 'substack', 'pdf', 'docx', 'txt', 'markdown', 'image', 'text', 'note', 'experiment'
];

export const SOURCE_TYPE_LABELS = {
  url: 'Web page',
  'x-thread': 'X post or thread',
  substack: 'Substack article',
  pdf: 'PDF document',
  docx: 'DOCX document',
  txt: 'Text file',
  markdown: 'Markdown file',
  image: 'Image or screenshot',
  text: 'Pasted text',
  note: 'Personal research note',
  experiment: 'SEO experiment'
};

export const UPLOAD_TYPES = ['pdf', 'docx', 'txt', 'markdown', 'image'];
export const FILE_EXTENSIONS = {
  pdf: ['pdf'],
  docx: ['docx'],
  txt: ['txt', 'text', 'log', 'csv'],
  markdown: ['md', 'markdown'],
  image: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif', 'heic', 'heif', 'svg']
};

// The six processing statuses. `submitted` is what the browser writes; the local intake moves a
// record to `processing` and then `awaiting-analysis` (or `blocked`); `analysed` and
// `integrated` are only ever set by a deliberate act after the research is done.
export const STATUSES = ['submitted', 'processing', 'awaiting-analysis', 'analysed', 'integrated', 'blocked'];

export const STATUS_LABELS = {
  submitted: 'Submitted',
  processing: 'Processing',
  'awaiting-analysis': 'Awaiting analysis',
  analysed: 'Analysed',
  integrated: 'Integrated',
  blocked: 'Blocked'
};

// Badges reuse the existing evidence vocabulary: green only for a record whose work is done,
// amber while the record is still in the queue, grey for submitted or blocked.
export const STATUS_BADGES = {
  submitted: 'badge-evidence',
  processing: 'badge-suspected',
  'awaiting-analysis': 'badge-suspected',
  analysed: 'badge-confirmed',
  integrated: 'badge-confirmed',
  blocked: 'badge-evidence'
};

// What future analysis may conclude about a submission. A classification is a lead for the
// adjudication workflow (Milestone 2, paused): it never confirms a node.
export const OUTCOMES = [
  'unclassified',
  'supports-claim',
  'challenges-claim',
  'proposes-mechanism',
  'proposes-experiment',
  'no-action'
];

export const OUTCOME_LABELS = {
  unclassified: 'Not classified yet',
  'supports-claim': 'Supports an existing SMC claim',
  'challenges-claim': 'Challenges an existing SMC claim',
  'proposes-mechanism': 'Proposes a new mechanism or node',
  'proposes-experiment': 'Proposes an SEO experiment',
  'no-action': 'No further action required'
};

// Where a submission came from. `browser` is this browser only, `bridge` was delivered to the
// local intake bridge, `bundle` arrived as an exported bundle.
export const CHANNELS = ['browser', 'bridge', 'bundle'];

export const EXPERIMENT_SCHEMA = 'smc.seo-experiments.v1';
export const EXPERIMENT_PREFIX = 'exp-';
export const EXPERIMENT_ID_PATTERN = /^exp-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const EXPERIMENT_STATUSES = ['proposed', 'approved', 'active', 'paused', 'completed', 'abandoned'];
export const EXPERIMENT_STATUS_LABELS = {
  proposed: 'Proposed',
  approved: 'Approved',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
  abandoned: 'Abandoned'
};
export const EXPERIMENT_STATUS_BADGES = {
  proposed: 'badge-evidence',
  approved: 'badge-suspected',
  active: 'badge-suspected',
  paused: 'badge-evidence',
  completed: 'badge-confirmed',
  abandoned: 'badge-evidence'
};

const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const SLUG_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const text = (value) => typeof value === 'string' && value.trim().length > 0;
const isMoment = (value) => typeof value === 'string' && MOMENT.test(value) && !Number.isNaN(Date.parse(value));
const isDate = (value) => typeof value === 'string' && DATE.test(value) && !Number.isNaN(Date.parse(value));

// Canonical form of a URL: scheme, host and path without tracking parameters or a trailing
// slash. The same rule the browser research store uses, kept separate so this module stays pure.
export function canonicalUrl(raw) {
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

// FNV-1a over the string, base36: short, deterministic and dependency-free. It is a dedupe
// fingerprint, not a security hash.
export function fingerprint(value) {
  const input = String(value || '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36).padStart(7, '0');
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 6)
    .join('-');
}

function extensionOf(fileName) {
  const name = String(fileName || '').toLowerCase();
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1);
}

export function fileTypeFor(fileName, mime) {
  const ext = extensionOf(fileName);
  const type = String(mime || '').toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (ext === 'docx' || type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
  if (type === 'text/markdown' || FILE_EXTENSIONS.markdown.includes(ext)) return 'markdown';
  if (type.startsWith('text/') || FILE_EXTENSIONS.txt.includes(ext)) return 'txt';
  if (FILE_EXTENSIONS.image.includes(ext)) return 'image';
  return '';
}

// The source type is assigned from the submission itself: the host for a link, the file type for
// an upload, and the form that was used for a note, pasted text or experiment.
export function sourceTypeFor(input) {
  const entry = input || {};
  if (entry.mode === 'experiment') return 'experiment';
  if (entry.mode === 'note') return 'note';
  if (entry.mode === 'paste') return 'text';
  if (entry.fileName) {
    const type = fileTypeFor(entry.fileName, entry.mime);
    if (type) return type;
  }
  const url = canonicalUrl(entry.url || '');
  if (url) {
    let host = '';
    try {
      host = new URL(url).hostname.replace(/^www\./, '');
    } catch (error) {
      host = '';
    }
    if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com' || host === 'mobile.x.com') return 'x-thread';
    if (host === 'substack.com' || host.endsWith('.substack.com')) return 'substack';
    return 'url';
  }
  if (text(entry.text)) return 'text';
  return '';
}

export function dateStamp(iso) {
  const value = String(iso || '') || new Date().toISOString();
  const date = new Date(value);
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  return safe.toISOString().slice(0, 10).replace(/-/g, '');
}

// A submission id is permanent: `sub-<YYYYMMDD>-<4 base36>`, derived from what was submitted and
// when, with a numeric suffix if that stem is already taken. Never re-used, never renumbered.
export function nextSubmissionId(submissions, input, at) {
  const submittedAt = at || new Date().toISOString();
  const seed = sourceTypeFor(input || {}) + '|' + ((input && (input.url || input.fileName || input.title)) || '') + '|' + submittedAt;
  const stem = SUBMISSION_PREFIX + dateStamp(submittedAt) + '-' + fingerprint(seed).slice(0, 4);
  const taken = new Set((submissions || []).map((record) => record && record.id));
  if (!taken.has(stem)) return stem;
  let n = 2;
  while (taken.has(stem + '-' + n)) n += 1;
  return stem + '-' + n;
}

// The key two submissions are compared on. Pasted text, notes and experiments are compared on
// their content (so a paste that rescues an inaccessible link is a new submission, not a
// duplicate of the link); everything else is compared on its canonical URL, then its file
// checksum, then its text.
const CONTENT_FIRST = ['text', 'note', 'experiment'];

export function dedupeKey(record) {
  const entry = record || {};
  const provenance = entry.provenance || {};
  const body = (entry.payload && entry.payload.text) || '';
  if (CONTENT_FIRST.includes(entry.sourceType)) {
    if (entry.sourceType === 'experiment') {
      const details = entry.details || {};
      return 'experiment:' + fingerprint(String(details.name || entry.title || '') + '|' + String(details.testSite || entry.url || ''));
    }
    if (body) return 'text:' + fingerprint(body);
  }
  const url = canonicalUrl(entry.url || provenance.url || '');
  if (url) return 'url:' + url;
  if (provenance.sha256) return 'file:' + provenance.sha256;
  if (body) return 'text:' + fingerprint(body);
  return '';
}

// The same key from what is about to be submitted, so a duplicate is caught before an id exists.
export function dedupeKeyFor(input) {
  const entry = input || {};
  if (entry.mode === 'experiment') {
    const details = entry.details || {};
    return 'experiment:' + fingerprint(String(details.name || entry.title || '') + '|' + String(details.testSite || entry.url || ''));
  }
  if (entry.mode === 'paste' || entry.mode === 'note') {
    if (text(entry.text)) return 'text:' + fingerprint(entry.text);
  }
  const url = canonicalUrl(entry.url || '');
  if (url) return 'url:' + url;
  if (entry.sha256) return 'file:' + entry.sha256;
  if (text(entry.text)) return 'text:' + fingerprint(entry.text);
  return '';
}

export function findDuplicate(submissions, input) {
  const key = dedupeKeyFor(input);
  if (!key) return null;
  return (submissions || []).find((record) => dedupeKey(record) === key) || null;
}

// The queue as counts: how many submissions sit in each status, per source type, how many have
// reached the Knowledge Base and how many carry an outcome classification.
export function intakeCounts(submissions) {
  const summary = { total: 0, byStatus: {}, byType: {}, delivered: 0, pending: 0, classified: 0 };
  STATUSES.forEach((status) => { summary.byStatus[status] = 0; });
  (submissions || []).forEach((record) => {
    summary.total += 1;
    const status = STATUSES.includes(record.status) ? record.status : 'submitted';
    summary.byStatus[status] += 1;
    const type = SOURCE_TYPES.includes(record.sourceType) ? record.sourceType : 'url';
    summary.byType[type] = (summary.byType[type] || 0) + 1;
    if (record.delivery && record.delivery.deliveredAt) summary.delivered += 1;
    else summary.pending += 1;
    if (record.outcome && record.outcome !== 'unclassified') summary.classified += 1;
  });
  return summary;
}

// A submission record has to satisfy these rules wherever it lives: this browser, a bundle
// exported for the Knowledge Base, or the private intake index.
export function validateSubmission(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { ok: false, errors: ['A submission must be a JSON object.'] };
  }
  if (typeof record.id !== 'string' || !ID_PATTERN.test(record.id)) errors.push('id must match sub-YYYYMMDD-xxxx.');
  if (!SOURCE_TYPES.includes(record.sourceType)) errors.push('sourceType must be one of ' + SOURCE_TYPES.join(', ') + '.');
  if (!STATUSES.includes(record.status)) errors.push('status must be one of ' + STATUSES.join(', ') + '.');
  if (!text(record.title)) errors.push('title is required.');
  if (!isMoment(record.submittedAt)) errors.push('submittedAt must be an ISO timestamp ending in Z.');
  if (!OUTCOMES.includes(record.outcome || 'unclassified')) errors.push('outcome must be one of ' + OUTCOMES.join(', ') + '.');
  if (record.promoted) errors.push('a submission is never promoted.');
  if (record.nodeIds !== undefined) {
    if (!Array.isArray(record.nodeIds)) errors.push('nodeIds must be an array.');
    else record.nodeIds.forEach((id) => {
      if (typeof id !== 'string' || !SLUG_ID.test(id)) errors.push('nodeIds entry "' + id + '" is not a node id.');
    });
  }
  const provenance = record.provenance;
  if (!provenance || typeof provenance !== 'object' || Array.isArray(provenance)) {
    errors.push('provenance is required.');
  } else {
    if (!CHANNELS.includes(provenance.channel)) errors.push('provenance.channel must be one of ' + CHANNELS.join(', ') + '.');
    const hasUrl = typeof provenance.url === 'string' && provenance.url.length > 0;
    const hasFile = typeof provenance.fileName === 'string' && provenance.fileName.length > 0;
    const hasText = text(record.payload && record.payload.text);
    if (!hasUrl && !hasFile && !hasText) errors.push('provenance must carry a URL, a file or the submitted text.');
    if (provenance.url && !/^https?:\/\/\S+$/.test(provenance.url)) errors.push('provenance.url must be an absolute URL.');
  }
  return { ok: errors.length === 0, errors };
}

// An SEO experiment record: what is being tested, on which site, against what baseline, and
// where it has got to. A record is never created or launched by the dashboard.
export function validateExperiment(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { ok: false, errors: ['An experiment record must be a JSON object.'] };
  }
  if (typeof record.id !== 'string' || !EXPERIMENT_ID_PATTERN.test(record.id)) errors.push('id must be exp-<slug>.');
  if (!text(record.name)) errors.push('name is required.');
  if (!EXPERIMENT_STATUSES.includes(record.status)) errors.push('status must be one of ' + EXPERIMENT_STATUSES.join(', ') + '.');
  if (typeof record.testSite !== 'string' || !/^https?:\/\/\S+$/.test(record.testSite)) errors.push('testSite must be an absolute URL.');
  if (!text(record.hypothesis)) errors.push('hypothesis is required.');
  if (!text(record.methodology)) errors.push('methodology is required.');
  if (!text(record.control) || !text(record.treatment)) errors.push('control and treatment are both required.');
  if (!Array.isArray(record.baseline)) errors.push('baseline must be an array of measurements.');
  if (record.startDate && !isDate(record.startDate)) errors.push('startDate must be YYYY-MM-DD.');
  if (record.endDate && !isDate(record.endDate)) errors.push('endDate must be YYYY-MM-DD.');
  if (record.status === 'completed' && !text(record.conclusions)) errors.push('a completed experiment records its conclusions.');
  if (record.nodeIds !== undefined) {
    if (!Array.isArray(record.nodeIds)) errors.push('nodeIds must be an array.');
    else record.nodeIds.forEach((id) => {
      if (typeof id !== 'string' || !SLUG_ID.test(id)) errors.push('nodeIds entry "' + id + '" is not a node id.');
    });
  }
  return { ok: errors.length === 0, errors };
}

// The bundle a browser exports for the Knowledge Base: the submissions plus their file bytes
// (base64), because the browser is the only place the file was ever read.
export function buildBundle(submissions, files) {
  const list = (submissions || []).map((record) => {
    const copy = { ...record };
    const file = files && files[record.id];
    if (file) copy.file = file;
    return copy;
  });
  return {
    app: 'search-marketing-chain',
    schema: BUNDLE_SCHEMA,
    exportedAt: new Date().toISOString(),
    note: 'Private research intake bundle. It belongs in the local Knowledge Base (intake/incoming), never in the public repository.',
    submissions: list
  };
}

export function parseBundle(raw) {
  let parsed = null;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (error) {
    return { ok: false, error: 'The file is not valid JSON.', submissions: [] };
  }
  const list = parsed && Array.isArray(parsed.submissions) ? parsed.submissions : Array.isArray(parsed) ? parsed : null;
  if (!list) return { ok: false, error: 'No submissions were found in the file.', submissions: [] };
  return { ok: true, submissions: list, exportedAt: (parsed && parsed.exportedAt) || null };
}

// Merge rule for a bundle into this browser: a submission with a known id is left alone (ids
// are permanent, and the Knowledge Base may already have moved it on); a new id is accepted.
export function mergeSubmissions(existing, incoming) {
  const known = new Set((existing || []).map((record) => record.id));
  const added = [];
  const skipped = [];
  (incoming || []).forEach((record) => {
    if (!record || typeof record.id !== 'string') {
      skipped.push({ id: '', reason: 'not a submission' });
      return;
    }
    if (known.has(record.id)) {
      skipped.push({ id: record.id, reason: 'already recorded' });
      return;
    }
    added.push(record);
    known.add(record.id);
  });
  return { added, skipped, records: (existing || []).concat(added) };
}

// A proposed experiment drafted in the intake dialog carries the same fields as a committed
// register record: the register view reads a submission as a proposal only.
export function experimentFromSubmission(record) {
  const details = (record && record.details) || {};
  return {
    id: record.id,
    kind: 'intake-proposal',
    name: details.name || record.title || '',
    testSite: details.testSite || record.url || '',
    hypothesis: details.hypothesis || '',
    methodology: details.methodology || '',
    control: details.control || '',
    treatment: details.treatment || '',
    baseline: Array.isArray(details.baseline) ? details.baseline : [],
    startDate: details.startDate || '',
    endDate: details.endDate || '',
    results: details.results || '',
    conclusions: details.conclusions || '',
    status: 'proposed',
    nodeIds: Array.isArray(record.nodeIds) ? record.nodeIds : []
  };
}




