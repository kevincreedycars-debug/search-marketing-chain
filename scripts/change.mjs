// change.mjs — M11: the controlled change workflow, as one command.
//
//   node scripts/change.mjs intent --website web-shop --file intent.json
//   node scripts/change.mjs propose --website web-shop
//   node scripts/change.mjs list --website web-shop
//   node scripts/change.mjs show --proposal chg-web-shop-0001
//   node scripts/change.mjs approve --proposal chg-web-shop-0001 --actor owner --note "reviewed"
//   node scripts/change.mjs reject --proposal chg-web-shop-0002 --actor owner --note "not wanted"
//   node scripts/change.mjs schedule --proposal chg-web-shop-0001
//   node scripts/change.mjs execute --proposal chg-web-shop-0001
//   node scripts/change.mjs verify --proposal chg-web-shop-0001
//   node scripts/change.mjs rollback --proposal chg-web-shop-0001
//   node scripts/change.mjs history --website web-shop
//   node scripts/change.mjs serve [--port 8790]
//
// Everything it writes goes into the gitignored local store (audit/smc-audit.sqlite). It changes a
// website only through the execution adapter the website names, only after an explicit approval of
// the exact proposal version, and only for a low-risk kind an adapter has implemented.
// `serve` is the loopback control bridge the local dashboard talks to (127.0.0.1:8790): it answers
// a page served from this machine only, and the public GitHub Pages dashboard never calls it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore, DEFAULT_STORE_FILE } from './audit-store.mjs';
import {
  approveProposal,
  changesFor,
  executeProposal,
  gateFor,
  planForWebsite,
  rejectProposal,
  requireProposal,
  requireWebsite,
  rollbackProposal,
  scheduleProposal,
  verifyProposal
} from './change-engine.mjs';
import * as rules from '../assets/js/change-rules.js';

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function storeOf(args) {
  return openStore(args.store || process.env.SMC_AUDIT_STORE || DEFAULT_STORE_FILE);
}

function requireArg(args, name, hint) {
  if (!args[name] || args[name] === true) throw new Error('Missing --' + name + ' (' + hint + ')');
  return String(args[name]);
}

function printProposal(proposal) {
  console.log('  ' + proposal.id + ' v' + proposal.version + '  [' + proposal.status + ']  risk: ' + proposal.risk + '  kind: ' + proposal.kind);
  console.log('    ' + (proposal.modification && proposal.modification.summary ? proposal.modification.summary : proposal.title));
  if (proposal.statusNote) console.log('    note: ' + proposal.statusNote);
}

function crawlOptionsFrom(args) {
  const options = {};
  if (args['max-pages']) options.maxPages = Number(args['max-pages']);
  if (args['max-depth']) options.maxDepth = Number(args['max-depth']);
  if (args.delay !== undefined) options.delayMs = Number(args.delay);
  return options;
}

function cmdIntent(store, args) {
  const id = requireArg(args, 'website', 'the website id');
  const file = requireArg(args, 'file', 'a JSON file with the declared intent');
  const website = requireWebsite(store, id);
  const intent = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const updated = store.upsertWebsite({ ...website, intent });
  console.log('Recorded the declared intent for ' + updated.id + ': ' + Object.keys(intent).join(', ') + '.');
  console.log('It is private: it stays in the local store and is never committed.');
}

function cmdPropose(store, args) {
  const id = requireArg(args, 'website', 'the website id');
  const result = planForWebsite(store, id, { submit: args.draft ? false : true });
  console.log('Proposals for ' + id + ': ' + result.created.length + ' new, ' + result.revised.length + ' revised, ' +
    result.skipped.length + ' already proposed, ' + result.manualTasks.length + ' manual task(s).');
  result.created.concat(result.revised).forEach(printProposal);
  if (result.manualTasks.length) {
    console.log('Manual implementation tasks (no reliable, reversible modification was derived):');
    result.manualTasks.forEach((task) => console.log('  ' + task.checkId + ' [' + task.risk + ' risk] — ' + task.reason));
  }
}

function cmdList(store, args) {
  const id = requireArg(args, 'website', 'the website id');
  const changes = changesFor(store, id);
  if (args.json) {
    console.log(JSON.stringify(changes, null, 2));
    return;
  }
  const summary = changes.summary;
  console.log(changes.proposals.length + ' proposal(s) for ' + id + ': ' + summary.awaitingReview + ' awaiting review, ' +
    summary.approved + ' approved, ' + summary.verified + ' verified, ' + summary.verificationFailed +
    ' verification failed, ' + summary.rolledBack + ' rolled back, ' + summary.rejected + ' rejected, ' +
    summary.blocked + ' blocked');
  changes.proposals.forEach(printProposal);
}

function cmdShow(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const proposal = requireProposal(store, id);
  const gate = gateFor(store, id, { root: args.root });
  if (args.json) {
    console.log(JSON.stringify({ proposal, gate }, null, 2));
    return;
  }
  console.log(proposal.id + ' v' + proposal.version + ' · ' + (rules.PROPOSAL_STATUS_LABELS[proposal.status] || proposal.status) +
    ' · ' + (rules.RISK_LABELS[proposal.risk] || proposal.risk));
  console.log('  task:         ' + proposal.taskId + ' (' + proposal.checkId + ')');
  console.log('  module:       ' + proposal.moduleId + ' · chain category ' + (proposal.categoryId || '—'));
  console.log('  affected:     ' + (proposal.affectedUrls || []).join(', '));
  console.log('  resource:     ' + (proposal.resources || []).map((resource) => resource.url).join(', '));
  console.log('  current:      ' + JSON.stringify(proposal.currentState));
  console.log('  proposed:     ' + JSON.stringify(proposal.proposedState));
  console.log('  change:       ' + (proposal.modification && proposal.modification.summary));
  console.log('  reason:       ' + proposal.reason);
  console.log('  expected:     ' + proposal.expectedOutcome);
  console.log('  permissions:  ' + (proposal.permissions || []).join(', '));
  console.log('  verification: ' + (proposal.verification && proposal.verification.method ? proposal.verification.method : 'none'));
  console.log('  rollback:     ' + (proposal.rollback && proposal.rollback.method ? proposal.rollback.method : 'none'));
  console.log('  approval:     ' + JSON.stringify(proposal.approval));
  console.log('  gate:         ' + (gate.gate.ok ? 'open' : 'blocked — ' + gate.gate.blockers.map((blocker) => blocker.code + ': ' + blocker.message).join(' | ')));
  (proposal.history || []).forEach((entry) => console.log('  history:      ' + entry.at + ' ' + entry.event + ' — ' + entry.note));
}


function cmdApprove(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = approveProposal(store, id, { actor: args.actor, note: args.note });
  if (!result.ok) {
    console.log('Approval refused: ' + (result.error || 'not allowed'));
    if (result.stale) console.log('  Stale URLs: ' + result.stale.join(', '));
    process.exitCode = 1;
    return;
  }
  console.log('Approved ' + result.proposal.id + ' v' + result.approval.version + ' by ' + result.approval.actor + '.');
}

function cmdReject(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = rejectProposal(store, id, { actor: args.actor, note: args.note });
  if (!result.ok) {
    console.log('Rejection refused: ' + (result.error || 'not allowed'));
    process.exitCode = 1;
    return;
  }
  console.log('Rejected ' + result.proposal.id + ': ' + result.proposal.statusNote);
}

function cmdSchedule(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = scheduleProposal(store, id, { scheduledFor: args.for });
  if (!result.ok) {
    console.log('Scheduling refused: ' + (result.error || 'not allowed'));
    process.exitCode = 1;
    return;
  }
  console.log('Scheduled ' + result.proposal.id + ': ' + result.proposal.statusNote);
}

async function cmdExecute(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = await executeProposal(store, id, { root: args.root, crawlOptions: crawlOptionsFrom(args) });
  if (!result.ok) {
    console.log('Execution refused for ' + id + ':');
    (result.blockers || []).forEach((blocker) => console.log('  ' + blocker.code + ': ' + blocker.message));
    process.exitCode = 1;
    return;
  }
  console.log('Executed ' + id + ' (' + result.executionId + ').');
  console.log('  dry run:       ' + (result.dryRun && result.dryRun.summary));
  console.log('  adapter check: ' + (result.adapterVerify && result.adapterVerify.detail));
  const verification = result.verification || {};
  console.log('  verification:  ' + verification.outcome + ' — ' + verification.reasoning);
  console.log('  status:        ' + (result.proposal && result.proposal.status));
  if (verification.outcome !== 'verified') process.exitCode = 1;
}

async function cmdVerify(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = await verifyProposal(store, id, { crawlOptions: crawlOptionsFrom(args) });
  if (!result.ok) {
    console.log('Verification refused: ' + result.error);
    process.exitCode = 1;
    return;
  }
  console.log('Verification of ' + id + ': ' + result.outcome + ' — ' + result.reasoning);
  console.log('  crawl ' + result.crawlId + ' · run ' + result.runId + ' · status ' + (result.proposal && result.proposal.status));
  if (result.outcome !== 'verified') process.exitCode = 1;
}

async function cmdRollback(store, args) {
  const id = requireArg(args, 'proposal', 'the proposal id');
  const result = await rollbackProposal(store, id, { root: args.root, crawlOptions: crawlOptionsFrom(args) });
  if (!result.rollbackId) {
    console.log('Rollback refused: ' + result.error);
    process.exitCode = 1;
    return;
  }
  console.log('Rollback of ' + id + ': ' + (result.verified ? 'verified' : 'NOT verified') + ' — ' + result.proposal.statusNote);
  const restored = result.restored && Array.isArray(result.restored.restored) ? result.restored.restored : [];
  restored.forEach((file) => console.log('  restored ' + file.file + ' (' + String(file.sha256).slice(0, 12) + ')'));
  if (!result.verified) process.exitCode = 1;
}

function cmdHistory(store, args) {
  const id = requireArg(args, 'website', 'the website id');
  const changes = changesFor(store, id);
  if (args.json) {
    console.log(JSON.stringify(changes, null, 2));
    return;
  }
  console.log('Change history for ' + id + ' (' + changes.proposals.length + ' proposal(s), ' + changes.events.length + ' event(s)):');
  changes.events.forEach((event) => console.log('  ' + event.at + '  ' + String(event.type).padEnd(20) + ' ' + (event.proposalId || '—') + '  ' + event.note));
}


function usage() {
  console.log('Usage: node scripts/change.mjs <command> [options]');
  console.log('  intent --website <id> --file <intent.json>       record the intended state the owner declared');
  console.log('  propose --website <id> [--draft]                 build proposals from the open tasks');
  console.log('  list --website <id> [--json]                     the proposals and their status');
  console.log('  show --proposal <id> [--json]                    one proposal, its gate and its history');
  console.log('  approve --proposal <id> [--actor <name>] [--note <text>]');
  console.log('  reject --proposal <id> [--actor <name>] [--note <text>]');
  console.log('  schedule --proposal <id> [--for <when>]');
  console.log('  execute --proposal <id> [--root <dir>] [crawl options]');
  console.log('  verify --proposal <id> [crawl options]');
  console.log('  rollback --proposal <id> [--root <dir>] [crawl options]');
  console.log('  history --website <id> [--json]                  the event log of every change');
  console.log('  serve [--port 8790]                              loopback control bridge for the local dashboard');
  console.log('Store: ' + (process.env.SMC_AUDIT_STORE || DEFAULT_STORE_FILE) + ' (gitignored, never committed)');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0] || '';
  if (!command || command === 'help' || args.help) {
    usage();
    return;
  }
  if (command === 'serve') {
    const { startChangeServer } = await import('./change-server.mjs');
    await startChangeServer({ port: args.port ? Number(args.port) : undefined, store: args.store });
    return;
  }
  const store = storeOf(args);
  try {
    if (command === 'intent') cmdIntent(store, args);
    else if (command === 'propose') cmdPropose(store, args);
    else if (command === 'list') cmdList(store, args);
    else if (command === 'show' || command === 'gate') cmdShow(store, args);
    else if (command === 'approve') cmdApprove(store, args);
    else if (command === 'reject') cmdReject(store, args);
    else if (command === 'schedule') cmdSchedule(store, args);
    else if (command === 'execute') await cmdExecute(store, args);
    else if (command === 'verify') await cmdVerify(store, args);
    else if (command === 'rollback') await cmdRollback(store, args);
    else if (command === 'history') cmdHistory(store, args);
    else {
      usage();
      process.exitCode = 1;
    }
  } finally {
    store.close();
  }
}

const scriptPath = path.resolve(fileURLToPath(import.meta.url));
const invokedDirectly = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === scriptPath;

if (invokedDirectly) {
  main().catch((error) => {
    console.error('change failed: ' + (error && error.message ? error.message : error));
    process.exitCode = 1;
  });
}

