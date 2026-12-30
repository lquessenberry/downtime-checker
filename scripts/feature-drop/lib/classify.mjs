/**
 * Feature & layer diff classifier.
 * Input: one first-parent commit (single/squash commit or PR merge) with its changed
 * files and unified diff. Output: a structured feature-drop signal with drafts.
 */
import { execFileSync } from 'node:child_process';
import { APPS, GLOBALSTATUS, QUIETEARTH, QE_TOPICS, lint, blocked, scrub, pyrateKept } from './guardrails.mjs';

export const SCHEMA = 'gs.feature-drop.v1';

const FOLDER_TO_APP = Object.fromEntries(Object.entries(APPS).map(([d, a]) => [a.folder, d]));

function git(repo, args, opts = {}) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opts });
}

function gitMaybe(repo, args) {
  try { return git(repo, args, { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; }
}

/** Commit metadata. */
export function commitInfo(repo, sha) {
  const raw = git(repo, ['show', '-s', '--format=%H%x00%P%x00%an%x00%ae%x00%aI%x00%cI%x00%s%x00%b', sha]);
  const [full, parents, author, email, adate, cdate, subject, body] = raw.split('\0');
  const ps = parents.trim() ? parents.trim().split(/\s+/) : [];
  const msg = subject + '\n' + (body || '');
  let pr = null;
  let m = subject.match(/^Merge pull request #(\d+)/);
  if (m) pr = Number(m[1]);
  else if ((m = subject.match(/\(#(\d+)\)\s*$/))) pr = Number(m[1]);
  return {
    sha: full, short: full.slice(0, 8), parents: ps, is_merge: ps.length > 1,
    author, email, authored_at: adate, committed_at: cdate, subject: subject.trim(),
    body: (body || '').trim(), message: msg, pr,
  };
}

function parseJson(s) { try { return s == null ? null : JSON.parse(s); } catch { return null; } }

/** Layer entries added/removed in sites/site-layers.json between parent and commit. */
export function siteLayerDelta(repo, base, sha) {
  const before = parseJson(base ? gitMaybe(repo, ['show', base + ':sites/site-layers.json']) : '{}') || {};
  const after = parseJson(gitMaybe(repo, ['show', sha + ':sites/site-layers.json'])) || {};
  const key = (e) => (e.attrs || '') + '|' + (e.name || '');
  const added = [], removed = [];
  for (const site of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const b = new Map((before[site] || []).map((e) => [key(e), e]));
    const a = new Map((after[site] || []).map((e) => [key(e), e]));
    for (const [k, e] of a) if (!b.has(k)) added.push({ site, name: e.name, group: e.group, id: toggleId(e.attrs) });
    for (const [k, e] of b) if (!a.has(k)) removed.push({ site, name: e.name, group: e.group, id: toggleId(e.attrs) });
  }
  return { added, removed };
}
const toggleId = (attrs) => ((attrs || '').match(/data-xl-toggle=([^\s]+)/) || [])[1] || null;

/** Layer keys added in globalstatus/extra-layers-registry.js (shared registry). */
export function registryDelta(repo, base, sha, path) {
  const keys = (txt) => new Set([...(txt || '').matchAll(/"key"\s*:\s*"([^"]+)"/g)].map((m) => m[1]));
  const names = (txt) => Object.fromEntries([...(txt || '').matchAll(/"key"\s*:\s*"([^"]+)"[^{}]*?"name"\s*:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const b = keys(base ? gitMaybe(repo, ['show', base + ':' + path]) : '');
  const afterTxt = gitMaybe(repo, ['show', sha + ':' + path]);
  const a = keys(afterTxt);
  const nm = names(afterTxt);
  return [...a].filter((k) => !b.has(k)).map((k) => ({ id: k, name: nm[k] || k }));
}

/** Which sites got a cache-bust bump in sites/sites.json. */
export function sitesJsonBumps(repo, base, sha) {
  const v = (txt) => Object.fromEntries((parseJson(txt) || []).map((s) => [s.folder, s.v]));
  const b = v(base ? gitMaybe(repo, ['show', base + ':sites/sites.json']) : '[]');
  const a = v(gitMaybe(repo, ['show', sha + ':sites/sites.json']));
  return Object.keys(a).filter((f) => b[f] !== a[f]);
}

function sitesForSitesPath(p) {
  const m = p.match(/^sites\/([^/]+)/);
  if (!m) return [];
  const top = m[1];
  if (top.startsWith('bible-')) return ['globalbiblehistory.app'];
  if (top.startsWith('bigfoot-')) return ['globalbigfootsightings.app'];
  if (top.startsWith('sims-')) return ['globalsims.app'];
  if (top.startsWith('sdrmesh-')) return ['sdr-mesh.app'];
  return [];
}

/** Apps affected by a commit. */
export function affectedApps(info, files, layerAdds, bumps) {
  const apps = new Set();
  const subj = info.subject.toLowerCase();
  for (const [domain, a] of Object.entries(APPS)) {
    const f = a.folder.replace('-', '[- ]?');
    if (new RegExp('\\b' + domain.replace('.', '\\.') + '\\b').test(subj) || new RegExp('^(\\w+\\()?' + f + '\\b').test(subj)) apps.add(domain);
  }
  let shared = false, noglobe = false, gs = false;
  for (const f of files) {
    const p = f.path;
    if (p.startsWith('noglobe/')) noglobe = true;
    else if (p.startsWith('globalstatus/')) gs = true;
    else if (p.startsWith('sites/')) for (const d of sitesForSitesPath(p)) apps.add(d);
  }
  for (const l of layerAdds) if (FOLDER_TO_APP[l.site]) apps.add(FOLDER_TO_APP[l.site]);
  if (noglobe) apps.add('noglobe.app');
  if (gs) {
    apps.add('globalstatus.app');
    // globalstatus/ is the source copied into every domain site by sites/build.py.
    if (!apps.size || apps.has('globalstatus.app')) {
      shared = bumps.length >= 3;
      if (shared) for (const f of bumps) if (FOLDER_TO_APP[f]) apps.add(FOLDER_TO_APP[f]);
    }
  }
  if (!apps.size) {
    for (const f of bumps) if (FOLDER_TO_APP[f]) apps.add(FOLDER_TO_APP[f]);
  }
  return { apps: [...apps].sort(), shared_globe_source: shared };
}

const CHORE_PATH = /^(\.github\/|docs\/|cms\/|tests?\/|deploy\/|.*\.(md|txt)$)|(^|\/)(test_[^/]*|[^/]*\.test\.[a-z]+|[^/]*\.spec\.[a-z]+)$|^scripts\/(fly_sync|deploy)/;
const DATA_PATH = /(^|\/)(layers-data|data)\/|\.(geo)?json\.gz$|\.csv$/;

/** Classify the kind of change. */
export function classifyKind(info, files, layersAdded, registryAdded, diffText) {
  const subj = info.subject;
  const s = subj.toLowerCase();
  const paths = files.map((f) => f.path);
  const codePaths = paths.filter((p) => !/^(sites\/sites\.json|sites\/\.gitignore|\.gitignore)$/.test(p));
  const reasons = [];
  if (codePaths.length && codePaths.every((p) => CHORE_PATH.test(p)) || /^(ci|chore|build|docs|test)(\(|:)/.test(s) || /\bci\b.*deploy|workflow/.test(s)) {
    return { kind: 'internal_chore', reasons: ['only CI/docs/test/deploy files or chore subject'] };
  }
  const addedDirs = new Set(files.filter((f) => f.status === 'A' && /^sites\/[^/]+\//.test(f.path)).map((f) => f.path.split('/')[1]));
  const parentDirs = info._parentSiteDirs || new Set();
  const newDirs = [...addedDirs].filter((d) => !parentDirs.has(d));
  const isFix = /\bfix(es|ed)?\b|\bbug\b|prevent|restore|cleanup|race condition|infinite loop/.test(s) && !/\badd(s|ed)?\b/.test(s);
  if ((layersAdded.length || registryAdded.length) && !isFix) {
    reasons.push(layersAdded.length ? layersAdded.length + ' new site-layers.json entries' : registryAdded.length + ' new registry keys');
    if (newDirs.length) reasons.push('new feature folder(s): ' + newDirs.join(', '));
    return { kind: 'new_layer', reasons };
  }
  if (isFix) return { kind: 'ui_ux', subkind: 'fix', reasons: ['fix/bug subject; not announced as a new feature'] };
  if (/\bupgrades?\b/.test(s)) return { kind: 'new_feature', reasons: ['subject announces upgrades'] };
  if (newDirs.length && /\blayers?\b/.test(s)) return { kind: 'new_layer', reasons: ['subject announces a layer; new folder(s): ' + newDirs.join(', ')] };
  if (newDirs.length && newDirs.every((d) => /splash$/.test(d))) return { kind: 'ui_ux', reasons: ['new splash folder: ' + newDirs.join(', ')] };
  if (newDirs.length) return { kind: 'new_feature', reasons: ['new feature folder(s): ' + newDirs.join(', ')] };
  if (/\b(add|adds|added|new|introduc|release \d|launch)/.test(s)) return { kind: 'new_feature', reasons: ['subject announces an addition'] };
  if (files.some((f) => f.status === 'A' && /^(globalstatus|noglobe|sites)\/.+\.(js|php)$/.test(f.path) && !CHORE_PATH.test(f.path))) return { kind: 'new_feature', reasons: ['new script/endpoint file(s): ' + files.filter((f) => f.status === 'A' && /\.(js|php)$/.test(f.path)).map((f) => f.path).slice(0, 4).join(', ')] };
  if (paths.some((p) => DATA_PATH.test(p)) && /data|feed|source|dataset|update[sd]? /.test(s)) return { kind: 'data_source', reasons: ['data files changed'] };
  if (/whitelist|enable|menu|layers list/.test(s) && layersAdded.length) return { kind: 'new_layer', reasons: ['layers newly listed'] };
  if (codePaths.length && codePaths.every((p) => /^(sites\/sites\.json|sites\/build\.py)$/.test(p))) return { kind: 'internal_chore', reasons: ['only cache-bust/build bookkeeping'] };
  if (codePaths.length) return { kind: 'ui_ux', reasons: ['changes existing UI/code without a new layer or announced addition'] };
  return { kind: 'internal_chore', reasons: ['no product files changed'] };
}

function cleanTitle(subject) {
  let t = subject
    .replace(/^Merge pull request #\d+ from \S+\s*/, '')
    .replace(/\s*\(#\d+\)\s*$/, '')
    .replace(/^(feat|fix|ci|chore|docs)(\([^)]*\))?:\s*/i, '')
    .replace(/^fix\s+/i, '')
    .trim();
  // Raw domain prefix followed by a colon ("globalbiblehistory: ..." / "globalbiblehistory.app: ..."): drop it.
  t = t.replace(/^(globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)(\.app)?:\s*/i, '')
    .replace(/\.app:\s*/i, ': ');
  // Raw domain prefix followed by a space ("globalbiblehistory.app Release 5: ..."): use the clean brand name.
  t = t.replace(/^(?:www\.)?(globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)\.app\s+(?=\S)/i,
    (m, name) => (APPS[name.toLowerCase() + '.app']?.label || name) + ' ');
  return scrub(t
    .replace(/\s*\((GS-\d+|bh\d+[a-z]?-\d+)\)\s*/gi, ' ')
    .trim());
}

function appNames(apps) { return apps.map((d) => APPS[d]?.label || d); }

function brandRoute(apps, text) {
  const brands = new Set(apps.map((d) => APPS[d]?.brand).filter(Boolean));
  const edgy = QE_TOPICS.test(text);
  let brand = brands.size === 1 ? [...brands][0] : brands.size > 1 ? 'mixed' : GLOBALSTATUS;
  let placement = 'public';
  if (edgy) {
    if (brand === GLOBALSTATUS) brand = QUIETEARTH;
    placement = 'quietearth_or_subscriber_drip';
  }
  if (brand === QUIETEARTH && placement === 'public') placement = 'quietearth';
  return { brand, placement, edgy_topic: edgy };
}

function trimX(s) { const a = [...s]; return a.length <= 280 ? s : a.slice(0, 279).join('').replace(/\s+\S*$/, '') + '…'; }

/** Build marketing payloads (all drafts). */
export function buildPayloads(sig) {
  const names = appNames(sig.apps);
  const where = names.length ? names.join(', ') : 'Global Status';
  const urls = sig.apps.map((d) => 'https://' + d + '/');
  const layerNames = [...new Set(sig.layers.added.map((l) => l.name))];
  const feature = sig.title;
  const kindLabel = { new_layer: 'New layer', new_feature: 'New feature', data_source: 'Data update', ui_ux: 'Update', internal_chore: 'Internal change' }[sig.kind] || 'Update';
  const prRef = sig.pr ? ' (PR #' + sig.pr + ')' : '';
  const changelog = '- **' + kindLabel + '** on ' + where + ': ' + feature + prRef + ' · ' + sig.short + ' · ' + sig.committed_at
    + (layerNames.length ? '\n' + layerNames.map((n) => '  - ' + n).join('\n') : '');
  const catalog = {
    action: sig.kind === 'new_layer' ? 'add_catalog_entries' : 'note_update',
    apps: sig.apps,
    entries: layerNames.map((n) => ({ name: n, apps: sig.apps })),
    note: kindLabel + ' detected from ' + sig.short + prRef + ': ' + feature,
  };
  const x = trimX(kindLabel + ' on ' + where + ': ' + feature + '.' + (urls[0] ? ' ' + urls[0] : ''));
  const email = 'Subject: ' + kindLabel + ': ' + feature + '\n\n' + feature + ' is now on ' + where + '.'
    + (layerNames.length ? '\n\nIn the Layers list:\n' + layerNames.map((n) => '- ' + n).join('\n') : '')
    + (urls.length ? '\n\n' + urls.join('\n') : '');
  const press = '- ' + where + ': ' + kindLabel.toLowerCase() + ', ' + feature + '.';
  return {
    changelog_entry: changelog,
    catalog_diff_note: catalog,
    drafts: {
      status: 'draft',
      approval: "needs Lee's approval before any external send",
      social_x: x,
      email_bullet: email,
      press_bullet: press,
    },
  };
}

/** Classify one commit into a signal. */
export function classifyCommit(repo, sha) {
  const info = commitInfo(repo, sha);
  const base = info.parents[0] || null;
  const range = base ? [base, info.sha] : [info.sha];
  const ns = git(repo, ['diff', '--name-status', '-M', ...range]).trim();
  const files = ns ? ns.split('\n').map((l) => { const [st, ...rest] = l.split('\t'); return { status: st[0], path: rest[rest.length - 1] }; }) : [];
  const numstat = git(repo, ['diff', '--numstat', ...range]).trim();
  let ins = 0, del = 0;
  for (const l of numstat ? numstat.split('\n') : []) { const [a, b] = l.split('\t'); ins += Number(a) || 0; del += Number(b) || 0; }
  const diffText = git(repo, ['diff', '--unified=0', ...range, '--', '.', ':!*.gz', ':!*.png', ':!*.jpg', ':!*.mp4', ':!*.webm']);
  const paths = new Set(files.map((f) => f.path));
  const sl = paths.has('sites/site-layers.json') ? siteLayerDelta(repo, base, info.sha) : { added: [], removed: [] };
  const reg = [];
  for (const rp of ['globalstatus/extra-layers-registry.js', 'noglobe/extra-layers-registry.js']) {
    if (paths.has(rp)) for (const r of registryDelta(repo, base, info.sha, rp)) reg.push({ ...r, site: rp.split('/')[0] });
  }
  const bumps = paths.has('sites/sites.json') ? sitesJsonBumps(repo, base, info.sha) : [];
  if (base) {
    const listing = gitMaybe(repo, ['ls-tree', '--name-only', base + ':sites/']) || '';
    info._parentSiteDirs = new Set(listing.split('\n').map((s) => s.trim()).filter(Boolean));
  }
  const { apps, shared_globe_source } = affectedApps(info, files, sl.added, bumps);
  const k = classifyKind(info, files, sl.added, reg, diffText);
  let headline = info.subject;
  if (/^Merge pull request #\d+/.test(info.subject)) {
    const first = info.body.split('\n').map((l) => l.trim()).find(Boolean);
    if (first) headline = first;
    else {
      // Merge with an empty body: use the PR branch commits' subject.
      const inner = info.parents[1] ? gitMaybe(repo, ['log', '-1', '--format=%s', info.parents[1]]) : null;
      if (inner) headline = inner.trim();
    }
  }
  const title = cleanTitle(headline) || info.short;
  const routeText = info.subject + ' ' + sl.added.map((l) => l.name).join(' ');
  const route = brandRoute(apps, routeText);
  const marketable = ['new_layer', 'new_feature', 'data_source'].includes(k.kind)
    || (k.kind === 'ui_ux' && !k.subkind && /splash|video|animat|welcome|timeline/.test(info.subject.toLowerCase()) && ins > 150);
  const sig = {
    schema: SCHEMA,
    signal_id: 'gh:' + info.sha,
    event: info.is_merge ? 'pr_merge' : 'commit',
    sha: info.sha, short: info.short, pr: info.pr,
    parents: info.parents,
    author: info.author, committed_at: info.committed_at,
    subject: info.subject,
    title,
    kind: k.kind, subkind: k.subkind || null, reasons: k.reasons,
    marketable,
    apps, shared_globe_source,
    brand: route.brand, placement: route.placement,
    layers: { added: sl.added, removed: sl.removed, registry_added: reg },
    layer_ids: [...new Set([...sl.added.map((l) => l.id).filter(Boolean), ...reg.map((r) => r.id)])],
    files: { count: files.length, insertions: ins, deletions: del, paths: files.map((f) => (f.status + ' ' + f.path)).slice(0, 60) },
    status: 'draft',
    delivery: { sent: false, note: 'Drafts only. Nothing is posted, emailed or published automatically.' },
  };
  Object.assign(sig, buildPayloads(sig));
  // Guardrail lint over every generated field.
  const fields = {
    title: sig.title,
    changelog_entry: sig.changelog_entry,
    catalog_note: sig.catalog_diff_note.note + ' ' + sig.catalog_diff_note.entries.map((e) => e.name).join(' '),
    social_x: sig.drafts.social_x,
    email_bullet: sig.drafts.email_bullet,
    press_bullet: sig.drafts.press_bullet,
  };
  const issues = [];
  for (const [field, text] of Object.entries(fields)) {
    const channel = field === 'social_x' ? 'x' : field;
    for (const i of lint(text, { brand: sig.brand === 'mixed' ? undefined : sig.brand, channel, field, sourceText: info.message })) issues.push(i);
    if (['title', 'social_x', 'press_bullet'].includes(field) && /nukemap/i.test(text)) { /* already caught */ }
  }
  const generatedAll = Object.values(fields).join('\n');
  if (!pyrateKept(info.message, generatedAll + ' ' + sig.title)) issues.push({ level: 'block', code: 'pyrateradio', message: 'PyrateRadio mention from the source was dropped.', field: 'all' });
  if (route.edgy_topic && sig.brand !== QUIETEARTH && sig.placement !== 'quietearth_or_subscriber_drip') issues.push({ level: 'block', code: 'brand', message: 'Edgy topic not routed to QuietEarth.', field: 'routing' });
  sig.guardrails = { ok: !blocked(issues), issues };
  if (!sig.guardrails.ok) sig.review_state = 'blocked_by_guardrails';
  else if (issues.length) sig.review_state = 'needs_review';
  else sig.review_state = 'draft';
  return sig;
}
