// Unit tests for the feature-drop pipeline: classifier, guardrails, cursor idempotency, events.
// Run: node --test scripts/feature-drop/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classifyCommit } from '../lib/classify.mjs';
import { lint, blocked, scrub, pyrateKept } from '../lib/guardrails.mjs';
import { run, sign, commitsFromEvent, loadState } from '../watch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = process.env.FEATURE_DROP_TEST_REPO || path.resolve(HERE, '..', '..', '..');
const REF = 'origin/feat/globalstatus-prod';
const has = (sha) => { try { execFileSync('git', ['-C', REPO, 'cat-file', '-e', sha + '^{commit}'], { stdio: 'ignore' }); return true; } catch { return false; } };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fdrop-'));
const quiet = async (args) => run(args);

test('guardrails: OSINT and NUKEMAP block', () => {
  assert.ok(blocked(lint('An OSINT map of the world')));
  assert.ok(blocked(lint('Like NUKEMAP but better')));
  assert.equal(lint('New layer on Global Bible History: Fall of Jerusalem.').length, 0);
});

test('guardrails: invented claims, free claims, addresses, race targeting block', () => {
  assert.ok(blocked(lint('Trusted by 10,000 users')));
  assert.ok(blocked(lint('Free and open on the live globe')));
  assert.ok(!blocked(lint('Free tier listed', { sourceText: 'adds free tier' })));
  assert.ok(blocked(lint('Outage at 1200 Main Street')));
  assert.ok(blocked(lint('Target audience by race')));
});

test('guardrails: QuietEarth topic on GlobalStatus blocks; X length', () => {
  assert.ok(blocked(lint('Gang territories by county', { brand: 'globalstatus' })));
  assert.ok(!blocked(lint('Gang territories by county', { brand: 'quietearth' })));
  assert.ok(blocked(lint('a'.repeat(281), { channel: 'x' })));
});

test('guardrails: scrub removes banned terms, PyrateRadio kept', () => {
  assert.equal(scrub('OSINT radio layer'), 'radio layer');
  assert.ok(pyrateKept('Adds PyrateRadio stream', 'New feature: PyrateRadio stream'));
  assert.ok(!pyrateKept('Adds PyrateRadio stream', 'New feature: stream'));
});

test('classifier: PR #766 squash commit e74dc463 is a new layer on globalbiblehistory', { skip: !has('e74dc463') }, () => {
  const s = classifyCommit(REPO, 'e74dc463');
  assert.equal(s.pr, 766);
  assert.equal(s.event, 'commit');
  assert.equal(s.kind, 'new_layer');
  assert.deepEqual(s.apps, ['globalbiblehistory.app']);
  assert.ok(s.marketable);
  assert.ok(s.layer_ids.includes('bm-play-tribe-migrations'));
  assert.equal(s.drafts.status, 'draft');
  assert.equal(s.delivery.sent, false);
  assert.ok(s.guardrails.ok);
});

test('classifier: PR #767 merge b594e8a0 is a new layer, title from merge body', { skip: !has('b594e8a0') }, () => {
  const s = classifyCommit(REPO, 'b594e8a0');
  assert.equal(s.pr, 767);
  assert.equal(s.event, 'pr_merge');
  assert.equal(s.kind, 'new_layer');
  assert.match(s.title, /Fall of Jerusalem/);
  assert.equal(s.layers.added.length, 3);
  assert.deepEqual(s.apps, ['globalbiblehistory.app']);
});

test('classifier: CI merges are internal chores and not marketable', { skip: !has('a599f460') }, () => {
  const s = classifyCommit(REPO, 'a599f460');
  assert.equal(s.kind, 'internal_chore');
  assert.equal(s.marketable, false);
});

test('classifier: fixes are not announced as new features', { skip: !has('5570f554') }, () => {
  const s = classifyCommit(REPO, '5570f554');
  assert.equal(s.marketable, false);
});

test('classifier: generated copy never contains OSINT/NUKEMAP and drafts stay draft', { skip: !has('b594e8a0') }, () => {
  const list = execFileSync('git', ['-C', REPO, 'rev-list', '--first-parent', '-n', '40', REF], { encoding: 'utf8' }).trim().split('\n');
  for (const sha of list) {
    const s = classifyCommit(REPO, sha);
    const gen = JSON.stringify([s.title, s.changelog_entry, s.catalog_diff_note, s.drafts]);
    assert.ok(!/\bosint\b/i.test(gen), 'OSINT in ' + sha);
    assert.ok(!/nukemap/i.test(gen), 'NUKEMAP in ' + sha);
    assert.equal(s.drafts.status, 'draft');
    assert.ok([...s.drafts.social_x].length <= 280);
    for (const a of s.apps) assert.ok(a.endsWith('.app'));
  }
});

test('cursor: backfill emits once, rerun is idempotent, cursor mode emits nothing new', { skip: !has('b594e8a0') }, async () => {
  const out = tmp();
  const a = await quiet(['--repo', REPO, '--ref', REF, '--out', out, '--backfill', '8']);
  assert.equal(a.emitted.length, 8);
  const b = await quiet(['--repo', REPO, '--ref', REF, '--out', out, '--backfill', '8']);
  assert.equal(b.emitted.length, 0);
  assert.equal(b.skipped_processed.length, 8);
  const c = await quiet(['--repo', REPO, '--ref', REF, '--out', out]);
  assert.equal(c.emitted.length, 0);
  const lines = fs.readFileSync(path.join(out, 'signals.jsonl'), 'utf8').trim().split('\n');
  assert.equal(lines.length, 8);
  const st = loadState(path.join(out, 'state.json'));
  assert.equal(st.cursor, execFileSync('git', ['-C', REPO, 'rev-parse', REF], { encoding: 'utf8' }).trim());
});

test('cursor: advancing from an older cursor emits only newer first-parent commits', { skip: !has('e74dc463') }, async () => {
  const out = tmp();
  await quiet(['--repo', REPO, '--ref', 'e74dc463', '--out', out, '--init']);
  const r = await quiet(['--repo', REPO, '--ref', REF, '--out', out]);
  const shas = r.emitted.map((e) => e.sha);
  assert.ok(shas.includes('b594e8a0'));
  assert.ok(!shas.includes('e74dc463'));
  // Inner PR commit c23deda3 is not a first-parent unit; the merge b594e8a0 represents it.
  assert.ok(!shas.includes('c23deda3'));
});

test('dry-run writes nothing', { skip: !has('b594e8a0') }, async () => {
  const out = tmp();
  const r = await quiet(['--repo', REPO, '--ref', REF, '--out', out, '--backfill', '3', '--dry-run']);
  assert.equal(r.emitted.length, 3);
  assert.ok(!fs.existsSync(path.join(out, 'signals.jsonl')));
  assert.ok(!fs.existsSync(path.join(out, 'state.json')));
});

test('github push and merged PR events map to commits; other branches ignored', { skip: !has('b594e8a0') }, () => {
  const full = (s) => execFileSync('git', ['-C', REPO, 'rev-parse', s], { encoding: 'utf8' }).trim();
  const push = { ref: 'refs/heads/feat/globalstatus-prod', before: full('e74dc463'), after: full('b594e8a0'), commits: [] };
  assert.deepEqual(commitsFromEvent(REPO, push, REF), [full('b594e8a0')]);
  assert.deepEqual(commitsFromEvent(REPO, { ...push, ref: 'refs/heads/other' }, REF), []);
  const merged = { action: 'closed', pull_request: { merged: true, merge_commit_sha: full('b594e8a0'), base: { ref: 'feat/globalstatus-prod' } } };
  assert.deepEqual(commitsFromEvent(REPO, merged, REF), [full('b594e8a0')]);
  assert.deepEqual(commitsFromEvent(REPO, { ...merged, pull_request: { ...merged.pull_request, merged: false } }, REF), []);
});

test('HMAC signature format matches GitHub X-Hub-Signature-256 style', () => {
  const body = '{"a":1}';
  const expect = 'sha256=' + crypto.createHmac('sha256', 's3cret').update(body).digest('hex');
  assert.equal(sign(body, 's3cret'), expect);
});
