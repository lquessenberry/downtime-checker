#!/usr/bin/env node
/**
 * Feature-drop watcher / collector.
 *
 * Monitors Will Casey's prod branch (origin/feat/globalstatus-prod by default), walks
 * first-parent history (so PR merge commits and squash commits are each one unit),
 * classifies every new commit, and emits structured feature-drop signals to:
 *   - a durable local feed: <out>/signals.jsonl, <out>/signals/<sha>.json, <out>/CHANGELOG.md
 *   - the Drupal CMS marketing stack: POST /api/feature-drops/ingest (HMAC signed), if configured
 *   - optional fan-out webhooks (Slack/Discord/etc.), dry-run unless --fanout-live
 *
 * Idempotent: a durable cursor + processed-SHA ledger in <out>/state.json means a
 * commit is never emitted twice. Drafts only; nothing is ever posted or emailed.
 *
 * Usage:
 *   node scripts/feature-drop/watch.mjs [options]
 *     --repo PATH          git repo (default: repo containing this script)
 *     --ref REF            branch to watch (default: origin/feat/globalstatus-prod)
 *     --fetch              git fetch origin before reading the ref
 *     --out DIR            feed/state directory (default: /workspace/feature-drop-signals)
 *     --since SHA          start after SHA (only when no cursor exists, or with --reset-cursor)
 *     --backfill N         process the last N first-parent commits (does not move cursor backwards)
 *     --sha SHA            process specific commit(s) (repeatable); ignores cursor, still idempotent
 *     --event FILE         GitHub webhook payload (push / pull_request) to trigger from
 *     --init               set the cursor to the current ref head without emitting
 *     --dry-run            classify and print; write nothing, send nothing
 *     --force              re-emit already processed commits
 *     --cms-url URL        CMS base URL (or env FEATURE_DROP_CMS_URL)
 *     --cms-secret-file F  HMAC secret file (or env FEATURE_DROP_INGEST_SECRET)
 *     --fanout-config F    fan-out config JSON (default: none)
 *     --fanout-live        actually POST to fan-out targets (default dry-run)
 *     --json               print a JSON summary
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { classifyCommit } from './lib/classify.mjs';
import { extractDigestItems } from './lib/digest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function parseArgs(argv) {
  const o = { sha: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case '--repo': o.repo = next(); break;
      case '--ref': o.ref = next(); break;
      case '--fetch': o.fetch = true; break;
      case '--out': o.out = next(); break;
      case '--since': o.since = next(); break;
      case '--backfill': o.backfill = Number(next()); break;
      case '--sha': o.sha.push(next()); break;
      case '--event': o.event = next(); break;
      case '--init': o.init = true; break;
      case '--dry-run': o.dryRun = true; break;
      case '--force': o.force = true; break;
      case '--cms-url': o.cmsUrl = next(); break;
      case '--cms-secret-file': o.cmsSecretFile = next(); break;
      case '--fanout-config': o.fanoutConfig = next(); break;
      case '--fanout-live': o.fanoutLive = true; break;
      case '--json': o.json = true; break;
      case '--reset-cursor': o.resetCursor = true; break;
      case '-h': case '--help': o.help = true; break;
      default: throw new Error('unknown option ' + a);
    }
  }
  return o;
}

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

export function loadState(file) {
  if (!fs.existsSync(file)) return { version: 1, cursor: null, processed: {}, runs: [] };
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeAtomic(file, data) {
  const tmp = file + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

export function saveState(file, state) {
  writeAtomic(file, JSON.stringify(state, null, 2) + '\n');
}

/** First-parent commits to process, oldest first. */
export function planCommits(repo, ref, state, o) {
  const head = git(repo, ['rev-parse', ref]);
  if (o.sha.length) return { head, commits: o.sha.map((s) => git(repo, ['rev-parse', s])), mode: 'sha' };
  if (o.event) {
    const ev = JSON.parse(fs.readFileSync(o.event, 'utf8'));
    return { head, commits: commitsFromEvent(repo, ev, ref), mode: 'event' };
  }
  if (o.backfill) {
    const list = git(repo, ['rev-list', '--first-parent', '-n', String(o.backfill), head]).split('\n').filter(Boolean);
    return { head, commits: list.reverse(), mode: 'backfill' };
  }
  const cursor = o.resetCursor ? null : state.cursor;
  const start = cursor || (o.since ? git(repo, ['rev-parse', o.since]) : null);
  if (!start) return { head, commits: [], mode: 'no-cursor' };
  // If history was rewritten and the cursor is no longer an ancestor, fall back to ledger only.
  let range;
  try {
    git(repo, ['merge-base', '--is-ancestor', start, head]);
    range = git(repo, ['rev-list', '--first-parent', '--reverse', start + '..' + head]);
  } catch {
    range = git(repo, ['rev-list', '--first-parent', '-n', '50', head]);
  }
  return { head, commits: range ? range.split('\n').filter(Boolean) : [], mode: 'cursor' };
}

/** Map a GitHub push or pull_request webhook payload to local commit SHAs. */
export function commitsFromEvent(repo, ev, ref) {
  const branch = (ref || '').replace(/^origin\//, '');
  if (ev.pull_request) {
    if (ev.action !== 'closed' || !ev.pull_request.merged) return [];
    if (ev.pull_request.base?.ref && branch && ev.pull_request.base.ref !== branch) return [];
    const sha = ev.pull_request.merge_commit_sha;
    return sha ? [git(repo, ['rev-parse', sha])] : [];
  }
  if (ev.ref) {
    if (branch && ev.ref !== 'refs/heads/' + branch) return [];
    const headSha = ev.after;
    if (!headSha || /^0+$/.test(headSha)) return [];
    const before = ev.before && !/^0+$/.test(ev.before) ? ev.before : null;
    const head = git(repo, ['rev-parse', headSha]);
    if (before) {
      try {
        const r = git(repo, ['rev-list', '--first-parent', '--reverse', git(repo, ['rev-parse', before]) + '..' + head]);
        return r ? r.split('\n').filter(Boolean) : [];
      } catch { /* before unknown locally */ }
    }
    return [head];
  }
  return [];
}

export function sign(body, secret) {
  return 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
}

async function postDigest(url, secret, repo, sha) {
  try {
    const item = extractDigestItem(repo, sha);
    if (!item) return { status: null, result: 'skipped' };
    const body = JSON.stringify({ items: [item] });
    const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
    const res = await fetch(url.replace(/\/$/, '') + '/api/digest/ingest', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-GS-Signature': sig },
      body,
    });
    return { status: res.status, result: res.ok ? 'ok' : 'http_' + res.status };
  } catch (e) {
    return { status: 0, result: String(e.message || e) };
  }
}

async function postCms(url, secret, payload) {
  const body = JSON.stringify(payload);
  const res = await fetch(url.replace(/\/$/, '') + '/api/feature-drops/ingest', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-gs-signature': sign(body, secret), 'user-agent': 'gs-feature-drop-watch/1' },
    body,
  });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* html error */ }
  return { status: res.status, json, text: text.slice(0, 300) };
}

async function fanout(config, signals, live) {
  const results = [];
  for (const t of config.targets || []) {
    if (t.enabled === false) continue;
    const marketable = signals.filter((s) => s.marketable);
    if (!marketable.length) continue;
    const text = marketable.map((s) => '[' + s.kind + '] ' + s.apps.join(', ') + ': ' + s.title + ' (' + s.short + (s.pr ? ', PR #' + s.pr : '') + ')').join('\n');
    const payload = t.format === 'discord' ? { content: text } : { text };
    if (!live || t.dry_run !== false) { results.push({ target: t.name, dry_run: true, would_send: payload }); continue; }
    const url = process.env[t.url_env || ''];
    if (!url) { results.push({ target: t.name, skipped: 'no url in env ' + t.url_env }); continue; }
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    results.push({ target: t.name, status: res.status });
  }
  return results;
}

function appendChangelog(out, signals) {
  const file = path.join(out, 'CHANGELOG.md');
  if (!fs.existsSync(file)) fs.writeFileSync(file, '# Feature-drop changelog (draft)\n\nGenerated by scripts/feature-drop/watch.mjs. Drafts only; nothing is sent automatically.\n\n');
  const lines = signals.filter((s) => s.marketable).map((s) => s.changelog_entry + (s.guardrails.ok ? '' : ' · ⚠ blocked by guardrails'));
  if (lines.length) fs.appendFileSync(file, lines.join('\n') + '\n');
}

export async function run(argv, env = process.env) {
  const o = parseArgs(argv);
  if (o.help) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]); return { help: true }; }
  const repo = path.resolve(o.repo || path.join(HERE, '..', '..'));
  const ref = o.ref || 'origin/feat/globalstatus-prod';
  const out = path.resolve(o.out || env.FEATURE_DROP_OUT || '/workspace/feature-drop-signals');
  if (o.fetch) execFileSync('git', ['-C', repo, 'fetch', '--quiet', 'origin'], { stdio: 'inherit' });
  fs.mkdirSync(path.join(out, 'signals'), { recursive: true });
  const stateFile = path.join(out, 'state.json');
  const lockFile = path.join(out, '.watch.lock');
  let lockFd;
  try { lockFd = fs.openSync(lockFile, 'wx'); }
  catch {
    const age = Date.now() - fs.statSync(lockFile).mtimeMs;
    if (age < 30 * 60 * 1000) throw new Error('another watch run holds ' + lockFile);
    fs.unlinkSync(lockFile); // stale lock from a crashed run (our own lock file)
    lockFd = fs.openSync(lockFile, 'wx');
  }
  try {
    const state = loadState(stateFile);
    const head = git(repo, ['rev-parse', ref]);
    if (o.init) {
      state.cursor = head; state.ref = ref;
      if (!o.dryRun) saveState(stateFile, state);
      return { initialized: head };
    }
    const plan = planCommits(repo, ref, state, o);
    const summary = { ref, head: plan.head, mode: plan.mode, planned: plan.commits.length, emitted: [], skipped_processed: [], cms: [], fanout: [], dry_run: !!o.dryRun };
    if (plan.mode === 'no-cursor') summary.note = 'No cursor yet: run with --init, --since SHA, --backfill N, --sha SHA or --event FILE.';
    const fresh = [];
    for (const sha of plan.commits) {
      if (state.processed[sha] && !o.force) { summary.skipped_processed.push(sha.slice(0, 8)); continue; }
      fresh.push(classifyCommit(repo, sha));
    }
    const cmsUrl = o.cmsUrl || env.FEATURE_DROP_CMS_URL;
    const secretFile = o.cmsSecretFile || env.FEATURE_DROP_INGEST_SECRET_FILE;
    const secret = secretFile && fs.existsSync(secretFile) ? fs.readFileSync(secretFile, 'utf8').trim() : env.FEATURE_DROP_INGEST_SECRET;
    const delivered = [];
    for (const sig of fresh) {
      sig.detected_at = new Date().toISOString();
      let cmsResult = null;
      if (cmsUrl && secret && !o.dryRun) {
        let digestResult = null;
        try {
          cmsResult = await postCms(cmsUrl, secret, sig);
        } catch (e) {
          cmsResult = { status: 0, text: String(e.message || e) };
        }
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            digestResult = await postDigest(cmsUrl, secret, repo, sig.sha);
            if (!digestResult || (digestResult.status >= 200 && digestResult.status < 300)) break;
          } catch (e) {
            digestResult = { status: 0, text: String(e.message || e) };
          }
          if (attempt === 0) await new Promise((r) => setTimeout(r, 2500));
        }
        summary.cms.push({ sha: sig.short, status: cmsResult.status, result: cmsResult.json?.result || cmsResult.text, digest: digestResult ? { status: digestResult.status, ok: digestResult.json?.ok ?? null } : null });
      }
      sig.delivery.cms = cmsResult ? { status: cmsResult.status, result: cmsResult.json?.result || null } : { status: null, result: cmsUrl ? 'dry-run or no secret' : 'not configured' };
      if (!o.dryRun) {
        writeAtomic(path.join(out, 'signals', sig.sha + '.json'), JSON.stringify(sig, null, 2) + '\n');
        fs.appendFileSync(path.join(out, 'signals.jsonl'), JSON.stringify(sig) + '\n');
        state.processed[sig.sha] = { at: sig.detected_at, kind: sig.kind, marketable: sig.marketable, pr: sig.pr, cms: sig.delivery.cms.status };
      }
      delivered.push(sig);
      summary.emitted.push({ sha: sig.short, pr: sig.pr, event: sig.event, kind: sig.kind, marketable: sig.marketable, apps: sig.apps, brand: sig.brand, title: sig.title, guardrails_ok: sig.guardrails.ok, layers_added: sig.layers.added.map((l) => l.name), cms: sig.delivery.cms });
    }
    if (!o.dryRun) {
      appendChangelog(out, delivered);
      // Advance the cursor only in cursor/backfill/init modes; never backwards.
      if (['cursor', 'backfill', 'event'].includes(plan.mode)) {
        const advance = plan.mode !== 'event' || plan.commits.includes(plan.head);
        if (advance && (!state.cursor || isAncestor(repo, state.cursor, plan.head))) state.cursor = plan.head;
      }
      state.ref = ref;
      state.runs = [...(state.runs || []), { at: new Date().toISOString(), mode: plan.mode, emitted: delivered.length }].slice(-50);
      saveState(stateFile, state);
    }
    if (o.fanoutConfig && fs.existsSync(o.fanoutConfig)) summary.fanout = await fanout(JSON.parse(fs.readFileSync(o.fanoutConfig, 'utf8')), delivered, !!o.fanoutLive && !o.dryRun);
    return summary;
  } finally {
    fs.closeSync(lockFd);
    fs.unlinkSync(lockFile);
  }
}

function isAncestor(repo, a, b) {
  try { git(repo, ['merge-base', '--is-ancestor', a, b]); return true; } catch { return false; }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).then((s) => {
    if (s.help) return;
    const json = process.argv.includes('--json');
    if (json) { console.log(JSON.stringify(s, null, 2)); return; }
    if (s.initialized) { console.log('cursor initialized at ' + s.initialized.slice(0, 8)); return; }
    console.log('feature-drop watch: ref ' + s.ref + ' @ ' + s.head.slice(0, 8) + ', mode ' + s.mode + ', planned ' + s.planned + ', emitted ' + s.emitted.length + ', already processed ' + s.skipped_processed.length + (s.dry_run ? ' (dry run)' : ''));
    if (s.note) console.log('  ' + s.note);
    for (const e of s.emitted) console.log('  ' + e.sha + (e.pr ? ' #' + e.pr : '') + ' ' + e.event + ' ' + e.kind + (e.marketable ? '' : ' (not marketable)') + ' [' + e.apps.join(', ') + '] ' + e.brand + ' :: ' + e.title + (e.layers_added.length ? ' | layers: ' + e.layers_added.join('; ') : '') + (e.guardrails_ok ? '' : ' | GUARDRAIL BLOCK') + (e.cms.status ? ' | cms ' + e.cms.status + ' ' + (e.cms.result || '') : ''));
  }).catch((e) => { console.error('feature-drop watch failed: ' + (e.message || e)); process.exit(1); });
}
