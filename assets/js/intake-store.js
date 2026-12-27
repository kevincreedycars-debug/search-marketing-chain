// intake-store.js — the browser side of the private research intake (Milestone 6).
//
// A submission is written to this browser first (localStorage for the record, IndexedDB for the
// uploaded file) so nothing is ever lost. It is then offered to the local intake bridge, a
// loopback-only server the Knowledge Base runs on the owner's machine; when the bridge is not
// running the record waits here and can be exported as a bundle and dropped into the Knowledge
// Base's `intake/incoming` folder instead. Nothing in this module writes to the public
// repository, and nothing here is evidence.

import * as rules from './intake-rules.js';

export const STORE_KEY = 'smc.intake.v1';
export const BRIDGE_KEY = 'smc.intake.bridge.v1';
export const BRIDGE_DEFAULT = 'http://127.0.0.1:8788';
const TEXT_LIMIT = 200000;

function readStore() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.submissions) ? parsed.submissions : [];
    return list.filter((record) => record && typeof record.id === 'string');
  } catch (error) {
    console.warn('Intake store could not be read:', error);
    return [];
  }
}

function writeStore(submissions) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), submissions }));
    return true;
  } catch (error) {
    console.warn('Intake store could not be written:', error);
    return false;
  }
}

export function loadSubmissions() {
  return readStore();
}

export function saveSubmissions(submissions) {
  return writeStore(submissions);
}

// ---------------------------------------------------------------- file bytes (IndexedDB)

const IDB_NAME = 'smc-intake';
const IDB_STORE = 'files';

function openFiles() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('This browser has no IndexedDB, so a file cannot be kept here.'));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB could not be opened.'));
  });
}

export async function putFile(id, blob) {
  const db = await openFiles();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('The file could not be stored.'));
  });
  db.close();
}

export async function getFile(id) {
  const db = await openFiles();
  const blob = await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const request = tx.objectStore(IDB_STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('The file could not be read.'));
  });
  db.close();
  return blob;
}

export async function deleteFile(id) {
  try {
    const db = await openFiles();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (error) {
    console.warn('Intake file could not be removed:', error);
  }
}

export async function sha256Hex(buffer) {
  if (!window.crypto || !window.crypto.subtle) return '';
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma === -1 ? '' : result.slice(comma + 1));
    };
    reader.onerror = () => reject(reader.error || new Error('The file could not be read.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mime) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime || 'application/octet-stream' });
}

function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, '');
    return (parsed.hostname.replace(/^www\./, '') + path) || parsed.hostname;
  } catch (error) {
    return url;
  }
}

function firstLine(value) {
  const line = String(value || '').split(/\r?\n/).map((part) => part.trim()).find(Boolean) || '';
  return line.slice(0, 120);
}

// Creates one submission. The id, the source type, the submission date and the initial status
// are all assigned here: nothing is typed in by the person submitting.
export async function addSubmission(input) {
  const entry = input || {};
  const submissions = readStore();
  const file = entry.file || null;
  const fileName = file ? String(file.name || '') : '';
  const mime = file ? String(file.type || '') : '';
  const bytes = file ? Number(file.size || 0) : 0;
  const url = rules.canonicalUrl(entry.url || '');
  let text = typeof entry.text === 'string' ? entry.text : '';
  const sourceType = rules.sourceTypeFor({ mode: entry.mode, url: entry.url, fileName, mime, text });

  if (!sourceType) {
    return { ok: false, error: 'Nothing was submitted: add a link, choose a file, or paste some text.' };
  }
  if (sourceType === 'experiment') {
    const details = entry.details || {};
    if (!String(details.name || '').trim() || !String(details.testSite || '').trim()) {
      return { ok: false, error: 'An experiment needs a name and a test site URL.' };
    }
  }

  // The checksum is taken here, for every file. A text or markdown upload is also read into the
  // record so it can be searched in this browser; PDF and DOCX text is extracted by the
  // Knowledge Base, which owns the extraction tools.
  let sha256 = '';
  if (file) {
    const buffer = await file.arrayBuffer();
    sha256 = await sha256Hex(buffer);
    if ((sourceType === 'txt' || sourceType === 'markdown') && !text) {
      text = (await file.text()).slice(0, TEXT_LIMIT);
    }
  }

  const duplicate = rules.findDuplicate(submissions, {
    mode: entry.mode, url, sha256, text, details: entry.details, title: entry.title
  });
  if (duplicate) {
    return { ok: false, error: 'Already submitted as ' + duplicate.id + '.', duplicate };
  }

  const submittedAt = new Date().toISOString();
  const title = String(entry.title || '').trim() || (sourceType === 'experiment'
    ? String((entry.details || {}).name || '').trim()
    : fileName || (url ? titleFromUrl(url) : firstLine(text) || 'Untitled submission'));
  const id = rules.nextSubmissionId(submissions, { mode: entry.mode, url, fileName, title }, submittedAt);
  // An experiment's provenance is its test site, so its URL is the one that has to be kept.
  const recordUrl = sourceType === 'experiment' ? rules.canonicalUrl((entry.details || {}).testSite || '') : url;

  const record = {
    id,
    schema: rules.INTAKE_SCHEMA,
    sourceType,
    status: 'submitted',
    title: title.slice(0, 200),
    url: recordUrl,
    submittedAt,
    provenance: {
      channel: 'browser',
      url: recordUrl || '',
      fileName,
      mime,
      bytes,
      sha256
    },
    payload: {
      text: text.slice(0, TEXT_LIMIT),
      chars: text.length,
      fileStored: Boolean(file),
      filePending: Boolean(file)
    },
    details: entry.details && typeof entry.details === 'object' ? entry.details : {},
    nodeIds: Array.isArray(entry.nodeIds) ? entry.nodeIds.filter((id) => typeof id === 'string' && id) : [],
    outcome: 'unclassified',
    finding: '',
    notes: typeof entry.notes === 'string' ? entry.notes : '',
    delivery: { bridge: false, deliveredAt: null, bundle: false },
    duplicateOf: ''
  };

  if (file) {
    try {
      await putFile(id, file);
    } catch (error) {
      console.warn('Intake file was not stored in this browser:', error);
      record.payload.fileStored = false;
    }
  }

  submissions.push(record);
  writeStore(submissions);
  return { ok: true, record, submissions };
}

export function updateSubmission(id, patch) {
  const submissions = readStore();
  const index = submissions.findIndex((record) => record.id === id);
  if (index === -1) return { ok: false, submissions };
  const record = { ...submissions[index], ...patch, id };
  submissions[index] = record;
  writeStore(submissions);
  return { ok: true, record, submissions };
}

export async function removeSubmission(id) {
  const submissions = readStore().filter((record) => record.id !== id);
  writeStore(submissions);
  await deleteFile(id);
  return submissions;
}

// ------------------------------------------------------------------------ local intake bridge

export function bridgeSettings() {
  try {
    const raw = window.localStorage.getItem(BRIDGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      base: (parsed && typeof parsed.base === 'string' && parsed.base) || BRIDGE_DEFAULT,
      token: (parsed && typeof parsed.token === 'string' && parsed.token) || ''
    };
  } catch (error) {
    return { base: BRIDGE_DEFAULT, token: '' };
  }
}

export function saveBridgeSettings(settings) {
  const next = {
    base: String((settings && settings.base) || BRIDGE_DEFAULT).replace(/\/+$/, ''),
    token: String((settings && settings.token) || '')
  };
  window.localStorage.setItem(BRIDGE_KEY, JSON.stringify(next));
  return next;
}

// Every bridge call is bounded twice: an AbortController plus a race, because a request from an
// https page to a loopback address can sit waiting for a browser permission decision instead of
// failing. The queue must never be left reading "Checking the local intake bridge…".
const BRIDGE_TIMEOUT_MS = 5000;

async function bridgeFetch(path, options) {
  const settings = bridgeSettings();
  const controller = new AbortController();
  const abortTimer = window.setTimeout(() => controller.abort(), BRIDGE_TIMEOUT_MS);
  const expired = new Promise((resolve) => {
    window.setTimeout(() => resolve({ ok: false, status: 0, body: { error: 'The local intake bridge did not answer within five seconds.' } }), BRIDGE_TIMEOUT_MS + 500);
  });
  const call = (async () => {
    try {
      const response = await window.fetch(settings.base + path, {
        ...options,
        signal: controller.signal,
        headers: {
          ...(options && options.headers ? options.headers : {}),
          ...(settings.token ? { 'x-smc-intake-token': settings.token } : {})
        }
      });
      const body = await response.json().catch(() => ({}));
      return { ok: response.ok, status: response.status, body };
    } catch (error) {
      return { ok: false, status: 0, body: { error: 'The local intake bridge is not answering.' } };
    } finally {
      window.clearTimeout(abortTimer);
    }
  })();
  return Promise.race([call, expired]);
}

export async function bridgePing() {
  return bridgeFetch('/ping', { method: 'GET' });
}

// Files travel to the bridge as base64 inside the bundle, because the bridge is a plain Node
// process on the owner's machine and the browser is the only place the bytes were ever read.
async function bundleFor(records) {
  const files = {};
  for (const record of records) {
    if (!record.payload || !record.payload.fileStored) continue;
    try {
      const blob = await getFile(record.id);
      if (!blob) continue;
      files[record.id] = {
        name: record.provenance.fileName,
        mime: record.provenance.mime || blob.type || 'application/octet-stream',
        bytes: blob.size,
        base64: await blobToBase64(blob)
      };
    } catch (error) {
      console.warn('Intake file could not be read for delivery:', record.id, error);
    }
  }
  return rules.buildBundle(records, files);
}

// Offered to the local bridge. A submission the bridge accepts is marked delivered; a submission
// it refuses (or the bridge not running at all) simply stays in this browser.
export async function deliver(records) {
  const list = (records || []).filter(Boolean);
  if (!list.length) return { ok: false, delivered: 0, error: 'Nothing to deliver.' };
  const bundle = await bundleFor(list);
  const response = await bridgeFetch('/intake', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(bundle)
  });
  if (!response.ok) {
    return { ok: false, delivered: 0, error: (response.body && response.body.error) || 'The local intake bridge is not answering.' };
  }
  const deliveredAt = new Date().toISOString();
  const ids = new Set(list.map((record) => record.id));
  const submissions = readStore().map((record) => (ids.has(record.id)
    ? { ...record, delivery: { ...(record.delivery || {}), bridge: true, deliveredAt } }
    : record));
  writeStore(submissions);
  return { ok: true, delivered: ids.size, bundle: response.body && response.body.bundle, submissions };
}

// Asks the Knowledge Base what it has done with the submissions it holds, and copies the
// statuses it reports back into this browser. The Knowledge Base is the authority once a
// submission has been delivered: it reports the status, this browser only records it.
export async function refreshStatuses() {
  const response = await bridgeFetch('/status', { method: 'GET' });
  if (!response.ok) {
    return { ok: false, updated: 0, error: (response.body && response.body.error) || 'The local intake bridge is not answering.' };
  }
  const reported = (response.body && response.body.submissions) || {};
  let updated = 0;
  const submissions = readStore().map((record) => {
    const known = reported[record.id];
    if (!known || !rules.STATUSES.includes(known.status)) return record;
    if (known.status === record.status && known.textStatus === (record.kb && record.kb.textStatus)) return record;
    updated += 1;
    return {
      ...record,
      status: known.status,
      kb: {
        textStatus: known.textStatus || '',
        words: known.words || 0,
        duplicateOf: known.duplicateOf || '',
        updatedAt: known.updatedAt || ''
      },
      delivery: { ...(record.delivery || {}), bridge: true, deliveredAt: record.delivery && record.delivery.deliveredAt ? record.delivery.deliveredAt : (known.receivedAt || new Date().toISOString()) }
    };
  });
  if (updated) writeStore(submissions);
  return { ok: true, updated, submissions };
}

// The bundle for the manual route: the owner downloads it and drops it into the Knowledge Base's
// `intake/incoming/` folder, then runs `npm run intake -- --apply`.
export async function exportBundle(submissions) {
  const pending = (submissions || []).filter((record) => !(record.delivery && record.delivery.bridge));
  return bundleFor(pending.length ? pending : submissions || []);
}

// Merges a bundle back in (a bundle is the interchange format, the same way the research store
// exports and imports). A known id is skipped: ids are permanent.
export async function importBundle(text) {
  const parsed = rules.parseBundle(text);
  if (!parsed.ok) return { ok: false, error: parsed.error, added: [], skipped: [] };
  const existing = readStore();
  const merged = rules.mergeSubmissions(existing, parsed.submissions);
  const withFiles = [];
  for (const record of merged.added) {
    let next = record;
    if (record.file && record.file.base64) {
      try {
        await putFile(record.id, base64ToBlob(record.file.base64, record.file.mime));
        next = { ...record, payload: { ...(record.payload || {}), fileStored: true, filePending: false } };
      } catch (error) {
        console.warn('Intake file from the bundle could not be stored:', record.id, error);
      }
      const copy = { ...next };
      delete copy.file;
      next = copy;
    }
    withFiles.push(next);
  }
  if (withFiles.length) writeStore(existing.concat(withFiles));
  return { ok: true, added: withFiles, skipped: merged.skipped };
}


