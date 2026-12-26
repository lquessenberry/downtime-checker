#!/usr/bin/env node
/**
 * Fallback reconciliation command for Global Status daily digests & wiki.
 *
 * Scans recent first-parent commits on origin/feat/globalstatus-prod, ingests
 * any missing or updated items into CMS /api/digest/ingest (HMAC-signed with
 * retry), then triggers POST /api/digest/cron to wake auto-stopped CMS staging,
 * drain retry queues, reconcile stored gs_feature_drop signals (including
 * meaningful ui_ux updates), and finalize past-day digests (America/Chicago).
 *
 * Never sends email, posts externally, or touches .github/workflows.
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { extractDigestItems } from './lib/digest.mjs';

function parseArgs(argv) {
  const o = {
    ref: 'origin/feat/globalstatus-prod',
    sinceDays: 3,
    batchSize: 15,
    shas: [],
    fetch: false,
    skipCron: false,
    skipScreenshots: false,
    screenshotLimit: 25,
    dryRun: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') o.repo = argv[++i];
    else if (a === '--ref') o.ref = argv[++i];
    else if (a === '--since-days') o.sinceDays = Number(argv[++i]);
    else if (a === '--all') o.all = true;
    else if (a === '--sha') o.shas.push(argv[++i]);
    else if (a === '--cms-url') o.cmsUrl = argv[++i];
    else if (a === '--cms-secret-file') o.secretFile = argv[++i];
    else if (a === '--batch-size') o.batchSize = Number(argv[++i]);
    else if (a === '--fetch') o.fetch = true;
    else if (a === '--skip-cron') o.skipCron = true;
    else if (a === '--skip-screenshots') o.skipScreenshots = true;
    else if (a === '--screenshot-limit') o.screenshotLimit = Number(argv[++i]) || 25;
    else if (a === '--dry-run') o.dryRun = true;
    else if (a === '--json') o.json = true;
  }
  return o;
}

async function signedPost(url, secret, bodyObj, attempts = 3) {
  const body = JSON.stringify(bodyObj);
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-GS-Signature': sig },
        body,
      });
      const text = await res.text();
      if (!res.ok) {
        if ((res.status === 502 || res.status === 503 || res.status === 504) && i + 1 < attempts) {
          await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
          continue;
        }
        throw new Error('HTTP ' + res.status + ': ' + text.slice(0, 400));
      }
      return JSON.parse(text);
    } catch (e) {
      lastErr = e;
      if (i + 1 < attempts) {
        await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const repo = args.repo || process.cwd();
  const cmsUrl = (args.cmsUrl || process.env.FEATURE_DROP_CMS_URL || 'https://globalstatus-cms-stage.fly.dev').replace(/\/+$/, '');
  const secretFile = args.secretFile || process.env.FEATURE_DROP_INGEST_SECRET_FILE || '/workspace/feature-drop-signals/.ingest-secret';
  const secret = (fs.existsSync(secretFile) ? fs.readFileSync(secretFile, 'utf8') : (process.env.FEATURE_DROP_INGEST_SECRET || '')).trim();

  if (args.fetch) {
    execFileSync('git', ['-C', repo, 'fetch', '--quiet', 'origin'], { stdio: 'inherit' });
  }

  let shas = args.shas;
  if (!shas.length) {
    const gitArgs = ['-C', repo, 'rev-list', '--first-parent', '--reverse'];
    if (!args.all && args.sinceDays > 0) {
      gitArgs.push('--since=' + args.sinceDays + ' days ago');
    }
    gitArgs.push(args.ref);
    const raw = execFileSync('git', gitArgs, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    shas = raw.trim().split(/\r?\n/).filter(Boolean);
  }

  const items = [];
  for (const sha of shas) {
    for (const it of extractDigestItems(repo, sha)) {
      items.push(it);
    }
  }

  const summary = {
    repo,
    ref: args.ref,
    scanned_commits: shas.length,
    digest_items: items.length,
    ingested: 0,
    cron: null,
    dry_run: args.dryRun,
  };

  if (!args.dryRun) {
    if (!secret) throw new Error('Missing ingest secret at ' + secretFile);
    for (let i = 0; i < items.length; i += args.batchSize) {
      const batch = items.slice(i, i + args.batchSize);
      await signedPost(cmsUrl + '/api/digest/ingest', secret, { items: batch });
      summary.ingested += batch.length;
    }
    if (!args.skipCron) {
      summary.cron = await signedPost(cmsUrl + '/api/digest/cron', secret, { source: 'reconcile-digests.mjs' });
    }
    if (!args.skipScreenshots) {
      try {
        const scriptDir = new URL('.', import.meta.url).pathname;
        const manifestOut = '/tmp/gs-wiki-manifest-' + Date.now() + '.json';
        execFileSync('node', [
          scriptDir + 'export-wiki-manifest.mjs',
          '--cms-url', cmsUrl,
          '--secret-file', secretFile,
          '--out', manifestOut,
        ], { stdio: 'inherit', env: { ...process.env, FEATURE_DROP_INGEST_SECRET: secret } });
        // Apply any URL fixes (including bare links and Bigfoot Sightings -> on=bigfoot) before capturing.
        const manifestObj = JSON.parse(fs.readFileSync(manifestOut, 'utf8'));
        const urlFixes = Array.isArray(manifestObj.url_fixes)
          ? manifestObj.url_fixes.map((f) => ({ slug: f.slug, old_url: f.old_url, new_url: f.new_url, title: f.title }))
          : [];
        if (!urlFixes.length) {
          for (const c of (manifestObj.captures || [])) {
            for (const r of (c.references || [])) {
              if (r.changed && r.original_url !== r.globe_url && r.space === 'app_reference') {
                urlFixes.push({ slug: r.wiki_slug, old_url: r.original_url, new_url: r.globe_url, title: r.link_title });
              }
            }
          }
        }
        summary.url_fixes_found = urlFixes.length;
        for (let i = 0; i < urlFixes.length; i += 20) {
          await signedPost(cmsUrl + '/api/digest/references/sync', secret, { url_fixes: urlFixes.slice(i, i + 20) });
        }
        const capOut = execFileSync('node', [
          scriptDir + 'capture-wiki-screenshots.mjs',
          '--manifest', manifestOut,
          '--cms-url', cmsUrl,
          '--secret-file', secretFile,
          '--retry-failed',
          '--concurrency', '1',
          '--limit', String(args.screenshotLimit || 25),
        ], { encoding: 'utf8', env: { ...process.env, FEATURE_DROP_INGEST_SECRET: secret } });
        summary.screenshots = capOut.trim().split(/\r?\n/).slice(-3);
      } catch (e) {
        summary.screenshots_error = String(e.message || e).slice(0, 300);
      }
    }
  }

  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`reconcile-digests: scanned ${summary.scanned_commits} commits, ${summary.digest_items} digest items, ingested ${summary.ingested}${summary.dry_run ? ' (dry run)' : ''}`);
    if (summary.cron?.report) {
      const r = summary.cron.report;
      console.log(`  cron (${r.ran_at_ct}): retries=${r.retries?.processed ?? 0}, reconciled=${r.reconciled?.ingested ?? 0}, finalized=${r.finalized?.count ?? 0}, queue=${r.queue_depth ?? 0}`);
    }
  }
}

main().catch((e) => { console.error('reconcile-digests failed:', e.message || e); process.exit(1); });
