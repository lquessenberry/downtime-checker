#!/usr/bin/env node
/**
 * Playwright batch screenshot capture for Global Status wiki references.
 *
 * Reads a deduplicated manifest.json (from export-wiki-manifest.mjs or CMS API),
 * renders each unique view once with embed=1 + splash skip, retries "No loader
 * for this layer type" by toggling layers off/on, restores camera via
 * GsaMapLink.applyCamera(GsaLiveCams.viewer()), saves WebP (~40-80 KB each),
 * and optionally uploads to CMS HMAC endpoints (sequential, low-rate).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const PLAYWRIGHT_PATHS = [
  '/workspace/plexplay-browser/node_modules/playwright/index.mjs',
  'playwright',
];
const CHROME_PATHS = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const LAUNCH_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--enable-unsafe-swiftshader',
  '--no-sandbox',
  '--disable-dev-shm-usage',
];

function parseArgs(argv) {
  const out = {
    manifest: '/workspace/wiki-screenshots/manifest.json',
    outDir: '/workspace/wiki-screenshots/captures',
    results: '/workspace/wiki-screenshots/results.jsonl',
    concurrency: 2,
    limit: 0,
    offset: 0,
    onlyKeys: '',
    onlyKeysFile: '',
    onlyDomain: '',
    archiveDir: '',
    retryFailed: false,
    force: false,
    cmsUrl: '',
    secretFile: process.env.FEATURE_DROP_INGEST_SECRET_FILE || '/workspace/feature-drop-signals/.ingest-secret',
    uploadOnly: false,
    uploadDelayMs: 600,
    waitMs: 9000,
    timeoutMs: 65000,
    webpQuality: 78,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--manifest') out.manifest = argv[++i];
    else if (a === '--out-dir') out.outDir = argv[++i];
    else if (a === '--results') out.results = argv[++i];
    else if (a === '--concurrency') out.concurrency = Math.max(1, Number(argv[++i]) || 2);
    else if (a === '--limit') out.limit = Number(argv[++i]) || 0;
    else if (a === '--offset') out.offset = Number(argv[++i]) || 0;
    else if (a === '--only-keys') out.onlyKeys = argv[++i] || '';
    else if (a === '--only-keys-file') out.onlyKeysFile = argv[++i] || '';
    else if (a === '--only-domain') out.onlyDomain = (argv[++i] || '').toLowerCase();
    else if (a === '--archive-dir') out.archiveDir = argv[++i] || '';
    else if (a === '--retry-failed') out.retryFailed = true;
    else if (a === '--force') out.force = true;
    else if (a === '--cms-url') out.cmsUrl = (argv[++i] || '').replace(/\/$/, '');
    else if (a === '--secret-file') out.secretFile = argv[++i];
    else if (a === '--upload-only') out.uploadOnly = true;
    else if (a === '--upload-delay-ms') out.uploadDelayMs = Number(argv[++i]) || 600;
    else if (a === '--wait-ms') out.waitMs = Number(argv[++i]) || 9000;
    else if (a === '--timeout-ms') out.timeoutMs = Number(argv[++i]) || 65000;
    else if (a === '--quality') out.webpQuality = Number(argv[++i]) || 78;
  }
  return out;
}

async function loadPlaywright() {
  for (const p of PLAYWRIGHT_PATHS) {
    try {
      const mod = await import(p);
      if (mod.chromium) return mod;
    } catch {}
  }
  try {
    const req = createRequire(import.meta.url);
    const mod = req('playwright');
    if (mod.chromium) return mod;
  } catch {}
  return null;
}

function findChrome() {
  for (const p of CHROME_PATHS) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}

function pngToWebpAndCheck(pngPath, webpPath, quality) {
  const py = [
    'import sys, json, hashlib',
    'from PIL import Image, ImageStat',
    'png_p, webp_p, q = sys.argv[1], sys.argv[2], int(sys.argv[3])',
    'im = Image.open(png_p).convert("RGB")',
    'stat = ImageStat.Stat(im)',
    'avg_std = sum(stat.stddev) / 3.0',
    'avg_mean = sum(stat.mean) / 3.0',
    'if im.width > 1280:',
    '    im = im.resize((1280, round(im.height * 1280 / im.width)), Image.Resampling.LANCZOS)',
    'im.save(webp_p, "WEBP", quality=q, method=4)',
    'with open(webp_p, "rb") as f: data = f.read()',
    'print(json.dumps({"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "avg_std": round(avg_std, 2), "avg_mean": round(avg_mean, 2), "w": im.width, "h": im.height}))',
  ].join('\n');
  const raw = execFileSync('python3', ['-c', py, pngPath, webpPath, String(quality)], { encoding: 'utf8' });
  return JSON.parse(raw);
}

function loadPreviousResults(resultsPath) {
  const map = new Map();
  if (!fs.existsSync(resultsPath)) return map;
  for (const line of fs.readFileSync(resultsPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line);
      if (obj.capture_key) map.set(obj.capture_key, obj);
    } catch {}
  }
  return map;
}

async function uploadOne(cmsUrl, secret, entry, webpPath, status, error, sha256) {
  const payload = {
    capture_key: entry.capture_key,
    app_domain: entry.app_domain,
    globe_url: entry.globe_url,
    capture_url: entry.capture_url,
    capture_mode: entry.capture_mode,
    toggle_key: entry.toggle_key || '',
    status,
    error: error || '',
    alt: entry.alt_hint || (entry.app_domain + ' map view'),
    sha256: sha256 || '',
    image_ext: 'webp',
    references: (entry.references || []).map((r) => ({
      wiki_slug: r.wiki_slug,
      app_domain: r.app_domain,
      globe_url: r.globe_url,
      link_title: r.link_title,
      capture_mode: r.capture_mode || entry.capture_mode,
      toggle_key: r.toggle_key || entry.toggle_key || '',
      sort_delta: r.sort_delta ?? 0,
      locked: !!r.locked,
    })),
  };
  if (status === 'captured' && webpPath && fs.existsSync(webpPath)) {
    payload.image_base64 = fs.readFileSync(webpPath).toString('base64');
  }
  const body = JSON.stringify(payload);
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  const res = await fetch(cmsUrl + '/api/digest/references/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-GS-Signature': sig },
    body,
  });
  const text = await res.text();
  if (!res.ok) throw new Error('upload HTTP ' + res.status + ': ' + text.slice(0, 300));
  return JSON.parse(text);
}

async function captureOne(browser, entry, args) {
  const t0 = Date.now();
  const webpPath = path.join(args.outDir, entry.capture_key + '.webp');
  const pngPath = path.join(args.outDir, entry.capture_key + '.tmp.png');
  let ctx;
  const errors = [];

  try {
    ctx = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      ignoreHTTPSErrors: false,
    });
    // Suppress GeoIP auto-lookup so no visitor approximate-location pin appears in wiki screenshots.
    await ctx.route(/https?:\/\/(ipwho\.is|get\.geojs\.io|ipapi\.co|ipinfo\.io)(\/|$)/i, (route) => route.abort());
    const page = await ctx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 220));
    });

    const navUrl = new URL(entry.capture_url);
    if (!navUrl.searchParams.has('splash')) navUrl.searchParams.set('splash', '0');
    if (!navUrl.searchParams.has('welcome')) navUrl.searchParams.set('welcome', '0');
    await page.goto(navUrl.toString(), { waitUntil: 'domcontentloaded', timeout: args.timeoutMs });

    await page.waitForTimeout(2500);
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(() => {
      const btns = [...document.querySelectorAll('[data-welcome-skip], .welcome-skip, .intro-skip, button')];
      for (const b of btns) {
        const txt = (b.textContent || '').trim().toLowerCase();
        if (txt === 'skip' || txt === 'skip intro' || txt === 'enter map') {
          b.click();
          break;
        }
      }
      for (const v of document.querySelectorAll('video')) {
        try { v.pause(); v.currentTime = v.duration || 999; } catch {}
      }
      const overlays = document.querySelectorAll('#welcome-overlay, .welcome-overlay, #intro-video, .intro-video, #splash, .splash');
      for (const el of overlays) {
        if (el && el.style) el.style.display = 'none';
      }
    }).catch(() => {});

    await page.waitForFunction(
      () => !!document.querySelector('canvas') && (!!window.GsaMapLink || !!window.GsaExtraLayers || !!window.GsaMap),
      { timeout: 25000 }
    ).catch(() => {});

    await page.waitForTimeout(3500);

    const urlObj = new URL(entry.capture_url);
    const hasCoords = urlObj.searchParams.has('lat') && urlObj.searchParams.has('lon');
    const isFlat = urlObj.searchParams.get('flat') === '1';
    const onParam = urlObj.searchParams.get('on') || '';
    const requestedLayers = onParam ? onParam.split(',').map((x) => x.trim()).filter(Boolean) : [];
    const extraKeys = requestedLayers.filter((k) => k.startsWith('x:')).map((k) => k.slice(2));
    const builtinKeys = requestedLayers.filter((k) => !k.includes(':'));

    const diag = await page.evaluate(async ({ extraKeys, builtinKeys, captureMode, toggleKey, hasCoords, isFlat }) => {
      const notes = [];
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const X = window.GsaExtraLayers;

      // Close first-launch "Choose your first view" drawer if open (unless sim/sdr needs panel).
      if (captureMode !== 'sim_toggle' && captureMode !== 'sdr_toggle') {
        const closeBtns = [...document.querySelectorAll('button[aria-label*="Close" i], .first-view-close, .drawer-close')];
        for (const b of closeBtns) {
          const rect = b.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.left < 420 && rect.top < 200) {
            b.click();
            notes.push('close_first_launch');
            await sleep(250);
            break;
          }
        }
        // Fallback: click the × button next to "Choose your first view" heading.
        if (!notes.includes('close_first_launch')) {
          const hdr = [...document.querySelectorAll('h1,h2,h3,div,span')].find((el) => /choose your first view/i.test((el.textContent || '').trim()) && (el.textContent || '').length < 40);
          if (hdr) {
            const p = hdr.closest('section,aside,div');
            const xBtn = p && [...p.querySelectorAll('button')].find((b) => /^×|✕|x$/i.test((b.textContent || '').trim()));
            if (xBtn) { xBtn.click(); notes.push('close_first_launch_x'); await sleep(250); }
          }
        }
      }

      // If no explicit lat/lon camera is requested (and not flat map), zoom out to a clean global view.
      if (!hasCoords && !isFlat) {
        const globalBtn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Global');
        if (globalBtn && globalBtn.getBoundingClientRect().width > 0) {
          globalBtn.click();
          notes.push('clicked_global');
          await sleep(600);
        } else {
          try {
            const viewer = window.GsaLiveCams && typeof window.GsaLiveCams.viewer === 'function' ? window.GsaLiveCams.viewer() : null;
            if (viewer && window.Cesium) {
              viewer.camera.setView({ destination: window.Cesium.Cartesian3.fromDegrees(-25, 22, 18500000) });
              notes.push('zoomed_global_cam');
            }
          } catch {}
        }
      }

      if (extraKeys.length && X && typeof X.setOn === 'function') {
        for (const k of extraKeys) {
          const isOn = typeof X.isOn === 'function' ? X.isOn(k) : false;
          if (!isOn) {
            try {
              X.setOn(k, false);
              await sleep(250);
              X.setOn(k, true);
              notes.push('retoggled_extra:' + k);
            } catch (e) {
              notes.push('extra_err:' + k);
            }
          }
        }
      }

      if (builtinKeys.length) {
        for (const k of builtinKeys) {
          const btn = document.querySelector('[data-layer-toggle="' + k + '"]');
          if (btn && btn.getAttribute('aria-pressed') !== 'true') {
            btn.click();
            notes.push('clicked_builtin:' + k);
          }
        }
      }

      if (captureMode === 'sim_toggle' && toggleKey) {
        const btn = document.querySelector('[data-sim-toggle="' + toggleKey + '"]');
        if (btn) {
          if (btn.getAttribute('aria-pressed') !== 'true') btn.click();
          notes.push('clicked_sim:' + toggleKey);
        } else {
          notes.push('missing_sim_btn:' + toggleKey);
        }
      } else if (captureMode === 'sdr_toggle' && toggleKey) {
        const btn = document.querySelector('[data-sdr-toggle="' + toggleKey + '"]');
        if (btn) {
          if (btn.getAttribute('aria-pressed') !== 'true') btn.click();
          notes.push('clicked_sdr:' + toggleKey);
        } else {
          notes.push('missing_sdr_btn:' + toggleKey);
        }
      } else if (captureMode === 'cam_toggle') {
        const btn = document.querySelector('[data-live-cams-toggle], #live-cams-toggle, button[aria-label*="camera" i]');
        if (btn) { btn.click(); notes.push('clicked_cam'); }
      }

      try {
        if (window.GsaOrigin && typeof window.GsaOrigin.clear === 'function') {
          window.GsaOrigin.clear();
          notes.push('cleared_origin');
        }
      } catch {}

      if (hasCoords) {
        try {
          const viewer = window.GsaLiveCams && typeof window.GsaLiveCams.viewer === 'function'
            ? window.GsaLiveCams.viewer()
            : null;
          if (viewer && window.GsaMapLink && typeof window.GsaMapLink.applyCamera === 'function') {
            window.GsaMapLink.applyCamera(viewer);
            notes.push('restored_camera');
          }
        } catch (e) {
          notes.push('camera_restore_err');
        }
      }

      return {
        extraCount: X && X.state ? Object.keys(X.state).length : 0,
        notes,
        title: document.title,
      };
    }, { extraKeys, builtinKeys, captureMode: entry.capture_mode, toggleKey: entry.toggle_key || '', hasCoords, isFlat });

    await page.waitForTimeout(args.waitMs);

    await page.evaluate(({ hasCoords, isFlat }) => {
      try {
        if (window.GsaOrigin && typeof window.GsaOrigin.clear === 'function') {
          window.GsaOrigin.clear();
        }
      } catch {}
      try {
        const viewer = window.GsaLiveCams && typeof window.GsaLiveCams.viewer === 'function'
          ? window.GsaLiveCams.viewer()
          : null;
        if (viewer && hasCoords && window.GsaMapLink && typeof window.GsaMapLink.applyCamera === 'function') {
          window.GsaMapLink.applyCamera(viewer);
        } else if (viewer && !hasCoords && !isFlat && window.Cesium) {
          viewer.camera.setView({ destination: window.Cesium.Cartesian3.fromDegrees(-25, 22, 18500000) });
        }
      } catch {}
    }, { hasCoords, isFlat }).catch(() => {});
    await page.waitForTimeout(1200);

    if (errors.some((e) => /no loader for this layer type/i.test(e)) && extraKeys.length) {
      await page.evaluate(async (keys) => {
        const X = window.GsaExtraLayers;
        if (!X || typeof X.setOn !== 'function') return;
        for (const k of keys) {
          try {
            X.setOn(k, false);
            await new Promise((r) => setTimeout(r, 300));
            X.setOn(k, true);
          } catch {}
        }
      }, extraKeys).catch(() => {});
      await page.waitForTimeout(3500);
    }

    await page.screenshot({ path: pngPath, type: 'png', timeout: 30000 });
    if (fs.existsSync(webpPath)) {
      const archDir = args.archiveDir || (args.outDir.replace(/\/$/, '') + '-old');
      fs.mkdirSync(archDir, { recursive: true });
      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      fs.renameSync(webpPath, path.join(archDir, entry.capture_key + '-' + ts + '.webp'));
    }
    const meta = pngToWebpAndCheck(pngPath, webpPath, args.webpQuality);
    try { fs.unlinkSync(pngPath); } catch {}

    if (meta.avg_std < 4 && meta.avg_mean < 12) {
      throw new Error('blank/black canvas detected (mean=' + meta.avg_mean + ', std=' + meta.avg_std + ')');
    }

    return {
      capture_key: entry.capture_key,
      status: 'captured',
      webp_path: webpPath,
      bytes: meta.bytes,
      sha256: meta.sha256,
      avg_std: meta.avg_std,
      avg_mean: meta.avg_mean,
      duration_ms: Date.now() - t0,
      diag,
      error: '',
      captured_at: new Date().toISOString(),
    };
  } catch (e) {
    try { if (fs.existsSync(pngPath)) fs.unlinkSync(pngPath); } catch {}
    return {
      capture_key: entry.capture_key,
      status: 'failed',
      webp_path: '',
      bytes: 0,
      sha256: '',
      duration_ms: Date.now() - t0,
      error: String(e?.message || e).slice(0, 300),
      console_errors: errors.slice(0, 5),
      captured_at: new Date().toISOString(),
    };
  } finally {
    if (ctx) await ctx.close().catch(() => {});
  }
}

async function main() {
  const args = parseArgs(process.argv);
  if (!fs.existsSync(args.manifest)) {
    throw new Error('Manifest not found: ' + args.manifest);
  }
  const manifest = JSON.parse(fs.readFileSync(args.manifest, 'utf8'));
  fs.mkdirSync(args.outDir, { recursive: true });
  fs.mkdirSync(path.dirname(args.results), { recursive: true });

  const prev = loadPreviousResults(args.results);
  let targets = (manifest.captures || []).slice();
  if (args.onlyKeysFile && fs.existsSync(args.onlyKeysFile)) {
    const raw = fs.readFileSync(args.onlyKeysFile, 'utf8').trim();
    const list = raw.startsWith('[') ? JSON.parse(raw) : raw.split(/[\r\n,]+/);
    const set = new Set(list.map((s) => String(s).trim()).filter(Boolean));
    targets = targets.filter((t) => set.has(t.capture_key));
  }
  if (args.onlyKeys) {
    const set = new Set(args.onlyKeys.split(',').map((s) => s.trim()).filter(Boolean));
    targets = targets.filter((t) => set.has(t.capture_key));
  }
  if (args.onlyDomain) {
    targets = targets.filter((t) => t.app_domain === args.onlyDomain);
  }
  // Apply offset/limit here only for --upload-only; for capture mode apply after filtering already-captured items.

  if (args.uploadOnly) {
    if (!args.cmsUrl) throw new Error('--upload-only requires --cms-url');
    const secret = (process.env.FEATURE_DROP_INGEST_SECRET || fs.readFileSync(args.secretFile, 'utf8')).trim();
    let uploaded = 0, failed = 0, skipped = 0;
    let upTargets = targets;
    if (args.offset > 0) upTargets = upTargets.slice(args.offset);
    if (args.limit > 0) upTargets = upTargets.slice(0, args.limit);
    for (const entry of upTargets) {
      const webpPath = path.join(args.outDir, entry.capture_key + '.webp');
      const r = prev.get(entry.capture_key);
      if (fs.existsSync(webpPath)) {
        try {
          await uploadOne(args.cmsUrl, secret, entry, webpPath, 'captured', '', r?.sha256 || '');
          uploaded++;
        } catch (e) {
          failed++;
          console.error('upload fail', entry.capture_key, e.message);
        }
        if (args.uploadDelayMs > 0) await new Promise((res) => setTimeout(res, args.uploadDelayMs));
      } else if (r?.status === 'failed') {
        try {
          await uploadOne(args.cmsUrl, secret, entry, '', 'failed', r.error || 'capture failed', '');
          uploaded++;
        } catch (e) {
          failed++;
        }
      } else {
        skipped++;
      }
    }
    console.log(JSON.stringify({ uploaded, failed, skipped, total: targets.length }));
    return;
  }

  const todo = targets.filter((entry) => {
    if (args.force) return true;
    const webpPath = path.join(args.outDir, entry.capture_key + '.webp');
    if (fs.existsSync(webpPath) && fs.statSync(webpPath).size > 1000) return false;
    const p = prev.get(entry.capture_key);
    if (p?.status === 'failed' && !args.retryFailed) return false;
    return true;
  });

  const todoAll = todo;
  let todoSlice = todoAll;
  if (args.offset > 0) todoSlice = todoSlice.slice(args.offset);
  if (args.limit > 0) todoSlice = todoSlice.slice(0, args.limit);
  todo.length = 0;
  todo.push(...todoSlice);
  if (!todo.length) {
    console.log(JSON.stringify({ ok: true, todo: 0, already_captured: targets.length }));
    return;
  }

  const pw = await loadPlaywright();
  if (!pw) {
    console.log(JSON.stringify({ ok: false, skipped: true, reason: 'playwright_not_installed', todo: todo.length }));
    return;
  }
  const executablePath = findChrome();
  const browser = await pw.chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: LAUNCH_ARGS,
  });

  const secret = args.cmsUrl
    ? (process.env.FEATURE_DROP_INGEST_SECRET || fs.readFileSync(args.secretFile, 'utf8')).trim()
    : '';
  const outStream = fs.createWriteStream(args.results, { flags: 'a' });
  let idx = 0, okCount = 0, failCount = 0;

  async function worker(wid) {
    while (true) {
      const i = idx++;
      if (i >= todo.length) break;
      const entry = todo[i];
      const res = await captureOne(browser, entry, args);
      outStream.write(JSON.stringify(res) + '\n');
      if (res.status === 'captured') okCount++;
      else failCount++;
      const refSlug = entry.references?.[0]?.wiki_slug || entry.capture_key;
      console.log('[w' + wid + ' ' + (i + 1) + '/' + todo.length + '] ' + res.status + ' ' + entry.app_domain + ' ' + refSlug + ' (' + res.bytes + 'B, ' + res.duration_ms + 'ms)' + (res.error ? ' ERR: ' + res.error : ''));
      if (args.cmsUrl && secret) {
        try {
          await uploadOne(args.cmsUrl, secret, entry, res.webp_path, res.status, res.error, res.sha256);
          if (args.uploadDelayMs > 0) await new Promise((r) => setTimeout(r, args.uploadDelayMs));
        } catch (e) {
          console.error('  upload failed:', e.message);
        }
      }
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.min(args.concurrency, todo.length) }, (_, wid) => worker(wid)));
  } finally {
    outStream.end();
    await browser.close().catch(() => {});
  }
  console.log(JSON.stringify({ ok: true, captured: okCount, failed: failCount, total_todo: todo.length }));
}

main().catch((e) => {
  console.error('capture-wiki-screenshots failed:', e.message || e);
  process.exit(1);
});
