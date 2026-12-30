#!/usr/bin/env node
/**
 * Build a deduplicated screenshot capture manifest from either:
 *   --sqlite /path/to/cp2.sqlite
 *   --cms-url https://... --secret-file /path/to/secret
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolveWikiReference, PYRATERADIO_DOMAIN_BY_SLUG } from './lib/wiki-ref-rules.mjs';

function parseArgs(argv) {
  const out = {
    sqlite: '',
    cmsUrl: '',
    secretFile: '/data/private/feature-drop-ingest.secret',
    out: '/workspace/wiki-screenshots/manifest.json',
    includePyrateradio: true,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--sqlite') out.sqlite = argv[++i];
    else if (a === '--cms-url') out.cmsUrl = argv[++i].replace(/\/$/, '');
    else if (a === '--secret-file') out.secretFile = argv[++i];
    else if (a === '--out') out.out = argv[++i];
    else if (a === '--no-pyrateradio') out.includePyrateradio = false;
  }
  return out;
}

async function fetchFromCms(cmsUrl, secretFile) {
  const secret = (process.env.FEATURE_DROP_INGEST_SECRET || fs.readFileSync(secretFile, 'utf8')).trim();
  const body = JSON.stringify({ include_pyrateradio: true, limit: 1000 });
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  const res = await fetch(cmsUrl + '/api/digest/references/list', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-GS-Signature': sig },
    body,
  });
  if (!res.ok) throw new Error('CMS list failed: ' + res.status + ' ' + await res.text());
  return res.json();
}

function fetchFromSqlite(sqlitePath) {
  const py = [
    'import sqlite3, json',
    'from collections import defaultdict',
    'con = sqlite3.connect(' + JSON.stringify(sqlitePath) + ')',
    'con.row_factory = sqlite3.Row',
    'cur = con.cursor()',
    'pages = cur.execute("SELECT n.nid, n.title, m.field_machine_name_value as slug, ws.field_wiki_space_value as space, lk.field_editorial_locked_value as locked FROM node_field_data n LEFT JOIN node__field_machine_name m ON m.entity_id=n.nid LEFT JOIN node__field_wiki_space ws ON ws.entity_id=n.nid LEFT JOIN node__field_editorial_locked lk ON lk.entity_id=n.nid WHERE n.type=\'gs_wiki_page\' AND n.status=1 ORDER BY n.nid").fetchall()',
    'links = defaultdict(list)',
    'for r in cur.execute("SELECT entity_id, delta, field_globe_links_uri as uri, field_globe_links_title as title FROM node__field_globe_links ORDER BY entity_id, delta"):',
    '    links[r["entity_id"]].append({"uri": r["uri"], "title": r["title"]})',
    'out = [{"nid": p["nid"], "slug": p["slug"] or "", "title": p["title"] or "", "space": p["space"] or "", "locked": bool(p["locked"]), "globe_links": links[p["nid"]]} for p in pages]',
    'print(json.dumps({"pages": out}))',
  ].join('\n');
  const raw = execFileSync('python3', ['-c', py], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(raw);
}

async function main() {
  const args = parseArgs(process.argv);
  const data = args.sqlite
    ? fetchFromSqlite(args.sqlite)
    : await fetchFromCms(args.cmsUrl, args.secretFile);

  const captures = new Map();
  const urlFixes = [];
  let totalRefs = 0;
  let fixedUrls = 0;
  let pyrateradioRefs = 0;
  let skippedOps = 0;
  const skippedNoLink = [];

  for (const page of data.pages || []) {
    if (page.space === 'operations') {
      skippedOps++;
      continue;
    }
    let gls = Array.isArray(page.globe_links) ? page.globe_links.slice() : [];
    if (page.space === 'pyrateradio') {
      if (!args.includePyrateradio) continue;
      if (!gls.length && PYRATERADIO_DOMAIN_BY_SLUG[page.slug]) {
        const pr = PYRATERADIO_DOMAIN_BY_SLUG[page.slug];
        gls = [{ uri: pr.url, title: pr.title }];
      }
      pyrateradioRefs += gls.length;
    }
    if (!gls.length) {
      skippedNoLink.push({ slug: page.slug, space: page.space, title: page.title });
      continue;
    }
    gls.forEach((gl, idx) => {
      const resolved = resolveWikiReference({
        slug: page.slug,
        title: page.title,
        uri: gl.uri,
        linkTitle: gl.title,
      });
      if (!resolved) return;
      if (resolved.changed) {
        fixedUrls++;
        if (resolved.original_url !== resolved.globe_url && page.space === 'app_reference') {
          urlFixes.push({ slug: resolved.wiki_slug, old_url: resolved.original_url, new_url: resolved.globe_url, title: resolved.link_title, reason: resolved.reason });
        }
      }
      const refItem = {
        nid: page.nid,
        wiki_slug: resolved.wiki_slug,
        wiki_title: page.title,
        space: page.space,
        locked: !!page.locked,
        app_domain: resolved.app_domain,
        globe_url: resolved.globe_url,
        original_url: resolved.original_url,
        link_title: resolved.link_title,
        capture_mode: resolved.capture_mode,
        toggle_key: resolved.toggle_key,
        sort_delta: idx,
        changed: resolved.changed,
        reason: resolved.reason,
      };
      if (!captures.has(resolved.capture_key)) {
        captures.set(resolved.capture_key, {
          capture_key: resolved.capture_key,
          app_domain: resolved.app_domain,
          globe_url: resolved.globe_url,
          capture_url: resolved.capture_url,
          capture_mode: resolved.capture_mode,
          toggle_key: resolved.toggle_key,
          alt_hint: page.title + ' on ' + resolved.app_domain,
          references: [],
        });
      }
      const capRefs = captures.get(resolved.capture_key).references;
      if (!capRefs.some((x) => x.wiki_slug === refItem.wiki_slug)) {
        capRefs.push(refItem);
        totalRefs++;
      }
    });
  }

  const manifest = {
    generated_at: new Date().toISOString(),
    source: args.sqlite || args.cmsUrl,
    stats: {
      total_pages: (data.pages || []).length,
      skipped_ops_pages: skippedOps,
      skipped_no_link_pages: skippedNoLink.length,
      pyrateradio_refs: pyrateradioRefs,
      total_references: totalRefs,
      fixed_urls: fixedUrls,
      unique_captures: captures.size,
    },
    url_fixes: urlFixes,
    skipped_no_link: skippedNoLink,
    captures: [...captures.values()],
  };

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest.stats, null, 2));
}

main().catch((e) => {
  console.error('export-wiki-manifest failed:', e.message || e);
  process.exit(1);
});
