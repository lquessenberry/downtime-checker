#!/usr/bin/env node
/**
 * Backfill historical daily news digests & wiki entries into CMS gs_digest.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { extractDigestItems } from './lib/digest.mjs';

function parseArgs(argv) {
  const o = { ref: 'origin/feat/globalstatus-prod', batchSize: 15, shas: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') o.repo = argv[++i];
    else if (a === '--ref') o.ref = argv[++i];
    else if (a === '--limit') o.limit = Number(argv[++i]);
    else if (a === '--all') o.all = true;
    else if (a === '--sha') o.shas.push(argv[++i]);
    else if (a === '--out-json') o.outJson = argv[++i];
    else if (a === '--cms-url') o.cmsUrl = argv[++i];
    else if (a === '--cms-secret-file') o.secretFile = argv[++i];
    else if (a === '--batch-size') o.batchSize = Number(argv[++i]);
    else if (a === '--dry-run') o.dryRun = true;
  }
  return o;
}

async function postBatch(cmsUrl, secret, items) {
  const body = JSON.stringify({ items });
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  const res = await fetch(cmsUrl.replace(/\/+$/, '') + '/api/digest/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-GS-Signature': sig },
    body,
  });
  const text = await res.text();
  if (!res.ok) throw new Error('HTTP ' + res.status + ': ' + text.slice(0, 400));
  return JSON.parse(text);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const repo = args.repo || process.cwd();
  let shas = args.shas;
  if (!shas.length) {
    const raw = execFileSync('git', ['-C', repo, 'rev-list', '--first-parent', '--reverse', args.ref], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    shas = raw.trim().split(/\r?\n/).filter(Boolean);
    if (args.limit && !args.all) shas = shas.slice(-args.limit);
  }
  console.error('Scanning ' + shas.length + ' first-parent commits on ' + args.ref + '...');
  const items = [];
  const byDomain = {};
  const daysByDomain = {};
  const wikiKeys = new Set();
  for (const sha of shas) {
    const extracted = extractDigestItems(repo, sha);
    for (const item of extracted) {
      items.push(item);
      for (const d of item.apps) {
        byDomain[d] = (byDomain[d] || 0) + 1;
        (daysByDomain[d] ||= new Set()).add(item.digest_date);
      }
      for (const w of item.wiki_entries) wikiKeys.add(w.slug);
    }
  }
  console.log(JSON.stringify({
    scanned_commits: shas.length,
    digest_worthy_items: items.length,
    unique_wiki_slugs: wikiKeys.size,
    by_domain: Object.fromEntries(Object.entries(byDomain).sort().map(([d, n]) => [d, { items: n, days: daysByDomain[d].size }])),
  }, null, 2));

  if (args.outJson) {
    fs.writeFileSync(args.outJson, JSON.stringify({ items }, null, 2));
    console.error('Wrote ' + args.outJson + ' (' + items.length + ' items)');
  }
  if (args.dryRun || !args.cmsUrl) return;
  const secret = args.secretFile ? fs.readFileSync(args.secretFile, 'utf8').trim() : (process.env.FEATURE_DROP_INGEST_SECRET || '').trim();
  if (!secret) throw new Error('Missing secret (--cms-secret-file or FEATURE_DROP_INGEST_SECRET)');

  let sent = 0;
  for (let i = 0; i < items.length; i += args.batchSize) {
    const batch = items.slice(i, i + args.batchSize);
    const resp = await postBatch(args.cmsUrl, secret, batch);
    sent += batch.length;
    console.error('Ingested batch ' + (Math.floor(i / args.batchSize) + 1) + ': ' + sent + '/' + items.length + ' (ok=' + resp.ok + ')');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
