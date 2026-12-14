<?php
// Hash, write-only-on-change, cadence, and the layer manifest (phase 2).
// Loaded from poll-lib.php. Visitors never include this file directly.

if (PHP_SAPI !== 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Not found\n";
    exit;
}

function gsa_hash_algo()
{
    static $algo = null;
    if ($algo === null) {
        $algos = hash_algos();
        if (in_array('xxh128', $algos, true)) {
            $algo = 'xxh128';
        } elseif (in_array('xxh3', $algos, true)) {
            $algo = 'xxh3';
        } else {
            $algo = 'sha1';
        }
    }
    return $algo;
}

// Canonical payload for change detection. Drops poll clocks so a no-op
// refresh does not look like new data. Points are keyed by id/hex and
// sorted once so hash order is stable.
function gsa_normalize_for_hash($payload)
{
    if (!is_array($payload)) {
        return $payload;
    }
    if (isset($payload['points']) && is_array($payload['points'])) {
        $core = array();
        foreach ($payload['points'] as $point) {
            if (!is_array($point)) {
                continue;
            }
            $row = $point;
            unset($row['ts'], $row['seen_pos'], $row['fetchedAt'], $row['ageSec'], $row['stale'], $row['hash']);
            $id = (string) ($row['hex'] ?? $row['id'] ?? (($row['lat'] ?? '') . ',' . ($row['lon'] ?? '') . ',' . ($row['name'] ?? '')));
            $core[$id] = $row;
        }
        ksort($core, SORT_STRING);
        return $core;
    }
    if (isset($payload['results']) && is_array($payload['results'])) {
        $core = array();
        foreach ($payload['results'] as $row) {
            if (!is_array($row)) {
                continue;
            }
            $addr = (string) ($row['address'] ?? $row['index'] ?? '');
            $core[$addr] = array(
                'address' => $addr,
                'status' => $row['status'] ?? '',
            );
        }
        ksort($core, SORT_STRING);
        return $core;
    }
    $copy = $payload;
    unset($copy['fetchedAt'], $copy['updated'], $copy['stale'], $copy['ageSec'], $copy['at'], $copy['hash']);
    return $copy;
}

function gsa_payload_hash($payload)
{
    $norm = gsa_normalize_for_hash($payload);
    $body = json_encode($norm, JSON_UNESCAPED_SLASHES);
    if ($body === false) {
        $body = serialize($norm);
    }
    return hash(gsa_hash_algo(), $body);
}

function gsa_source_from_file($file)
{
    $base = basename($file);
    $map = array(
        'scan-cache.json' => 'grid',
        'aircraft-cache.json' => 'aircraft',
        'jamming-cache.json' => 'jamming',
        'mil-cache.json' => 'mil',
        'outages-cache.json' => 'outages',
        'outages-uk-cache.json' => 'outages-uk',
        'outages-ca-cache.json' => 'outages-ca',
        'outages-au-cache.json' => 'outages-au',
        'ioda-cache.json' => 'ioda',
        'ripe-atlas-cache.json' => 'ripe',
        'tfr-cache.json' => 'tfr',
        'flight-delays-cache.json' => 'delays',
        'airquality-cache.json' => 'airquality',
        'mesh-cache.json' => 'mesh',
        'disease-cache.json' => 'disease',
        'animal-cache.json' => 'animal',
        'gdelt-news-cache.json' => 'gdelt',
        'space-nws.json' => 'space-nws',
        'space-hurricanes.json' => 'space-hurricanes',
        'space-wildfires.json' => 'space-wildfires',
        'space-tsunami.json' => 'space-tsunami',
        'space-rivers.json' => 'space-rivers',
        'space-coastal.json' => 'space-coastal',
        'poll-status.json' => 'poll-status',
        'manifest.json' => 'manifest',
    );
    if (isset($map[$base])) {
        return $map[$base];
    }
    if (preg_match('/^space-([a-z]+)\.json$/', $base, $m)) {
        return 'space-' . $m[1];
    }
    return preg_replace('/(-cache)?\.json$/', '', $base);
}

function gsa_source_base_ttl($name)
{
    static $ttls = array(
        'aircraft' => 180,
        'jamming' => 900,
        'mil' => 900,
        'outages' => 600,
        'outages-uk' => 600,
        'outages-ca' => 600,
        'outages-au' => 600,
        'ioda' => 600,
        'ripe' => 600,
        'tfr' => 600,
        'delays' => 300,
        'airquality' => 900,
        'mesh' => 300,
        'disease' => 300,
        'animal' => 600,
        'gdelt' => 900,
        'localpush' => 300,
        'space-nws' => 300,
        'space-hurricanes' => 900,
        'space-wildfires' => 10800,
        'space-tsunami' => 300,
        'space-rivers' => 900,
        'space-coastal' => 900,
        'grid' => 600,
    );
    $base = $ttls[$name] ?? 300;
    // Editors set cadences in the CMS (gs_wiring job "poll-<name>"). Slower is
    // always allowed; never faster than the floor (gsa_source_floor).
    $cms = gsa_cms_job_cadences();
    if (isset($cms['poll-' . $name])) {
        return min(86400, max(gsa_source_floor($name), (int) $cms['poll-' . $name]));
    }
    return max(gsa_source_floor($name), $base);
}

// Fastest any source may poll (Lee, 30 Nov 2026): aircraft every 3 minutes
// (adsb.lol stays under its daily budget, see GSA_ADSB_DAILY_BUDGET), military
// aircraft and GPS jamming every 15 minutes, everything else every 5 minutes.
function gsa_source_floor($name)
{
    if ($name === 'aircraft') {
        return 180;
    }
    if ($name === 'mil' || $name === 'jamming') {
        return 900;
    }
    return 300;
}

// Job cadences from the CMS static export (runtime.json), stage only: set
// GS_CMS_RUNTIME to the export base (for example
// https://globalstatus-cms-stage.fly.dev/api/v1/). Only the poller (CLI)
// fetches, every GS_CMS_RUNTIME_TTL seconds (default 6 h, so the CMS can stay
// asleep); web requests only read the poller's cache file in the temp dir
// (never the public data dir). Unset, unreachable or invalid means the
// built-in table above; a failed fetch keeps the last good copy and retries
// after 30 minutes.
function gsa_cms_job_cadences()
{
    static $mem = null;
    static $memAt = 0;
    $now = time();
    if ($mem !== null && $now - $memAt < 300) {
        return $mem;
    }
    $ttl = max(600, (int) (getenv('GS_CMS_RUNTIME_TTL') ?: 21600));
    $cache = rtrim(sys_get_temp_dir(), '/') . '/gs-cms-cadences.json';
    $cached = is_file($cache) ? json_decode((string) @file_get_contents($cache), true) : null;
    $have = is_array($cached) && isset($cached['at'], $cached['jobs']) && is_array($cached['jobs']);
    $base = trim((string) getenv('GS_CMS_RUNTIME'));
    $mem = array();
    $memAt = $now;
    if (PHP_SAPI !== 'cli') {
        if ($have && $now - (int) $cached['at'] < 2 * $ttl) {
            $mem = $cached['jobs'];
        }
        return $mem;
    }
    if ($base === '' || !preg_match('#^(https://|http://127\.0\.0\.1[:/])#', $base)) {
        return $mem;
    }
    $retryAt = $have ? (int) ($cached['retry'] ?? 0) : 0;
    if ($have && $now - (int) $cached['at'] < $ttl) {
        $mem = $cached['jobs'];
        return $mem;
    }
    $fresh = $have && $now - (int) $cached['at'] < 2 * $ttl;
    if ($retryAt > $now) {
        $mem = $fresh ? $cached['jobs'] : array();
        return $mem;
    }
    $jobs = gsa_cms_fetch_cadences(rtrim($base, '/') . '/');
    if ($jobs === null) {
        $keep = $have ? $cached : array('at' => 0, 'jobs' => array());
        $keep['retry'] = $now + 1800;
        @file_put_contents($cache . '.tmp', json_encode($keep));
        @rename($cache . '.tmp', $cache);
        $mem = $fresh ? $keep['jobs'] : array();
        return $mem;
    }
    @file_put_contents($cache . '.tmp', json_encode(array('at' => $now, 'jobs' => $jobs)));
    @rename($cache . '.tmp', $cache);
    $mem = $jobs;
    return $mem;
}

// runtime.json from the local CMS export mirror (see gsa_cms_mirror below).
// Reads only files on this volume, never the network, so web requests can
// use it. Missing, partial or invalid mirror = null (callers keep built-ins).
function gsa_cms_mirror_runtime()
{
    global $dataDir;
    static $memo = array();
    $dir = $dataDir . '/cms/v1';
    $cfgFile = $dir . '/app-config.json';
    $mtime = @filemtime($cfgFile);
    if ($mtime === false) {
        return null;
    }
    if (isset($memo[$cfgFile]) && $memo[$cfgFile][0] === $mtime) {
        return $memo[$cfgFile][1];
    }
    $cfg = json_decode((string) @file_get_contents($cfgFile), true);
    $path = is_array($cfg) ? ($cfg['files']['runtime']['path'] ?? '') : '';
    $rt = null;
    if (is_string($path) && preg_match('/^runtime\.[a-f0-9]{16}\.json$/', $path)) {
        $raw = @file_get_contents($dir . '/' . $path);
        $dec = is_string($raw) ? json_decode($raw, true) : null;
        $rt = is_array($dec) ? $dec : null;
    }
    $memo[$cfgFile] = array($mtime, $rt);
    return $rt;
}

// Grid-scanner targets after Drupal edits (runtime.hidden.grid drops a domain,
// runtime.labels.grid renames it). Rows without a matching domain pass through.
function gsa_cms_apply_grid($rows, $rt)
{
    if (!is_array($rt) || !is_array($rows)) {
        return $rows;
    }
    $isDomain = function ($d) {
        return is_string($d) && strlen($d) <= 253 && preg_match('/^([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/', $d);
    };
    $hidden = array();
    foreach ((array) ($rt['hidden']['grid'] ?? array()) as $d) {
        if ($isDomain($d)) {
            $hidden[$d] = true;
        }
    }
    $labels = array();
    foreach ((array) ($rt['labels']['grid'] ?? array()) as $d => $label) {
        if ($isDomain($d) && is_string($label) && $label !== '' && strlen($label) <= 480) {
            $labels[$d] = $label;
        }
    }
    if (!$hidden && !$labels) {
        return $rows;
    }
    $out = array();
    foreach ($rows as $row) {
        $d = is_array($row) ? strtolower(trim((string) ($row['address'] ?? ''))) : '';
        if ($d !== '' && isset($hidden[$d])) {
            continue;
        }
        if ($d !== '' && isset($labels[$d])) {
            $row['name'] = $labels[$d];
        }
        $out[] = $row;
    }
    return $out;
}

// Mirror of the CMS static export on this app's volume (stage only), so the
// globe reads its CMS catalogs same-origin from /cms/v1/ (Caddyfile) and never
// waits on the CMS machine waking up. Only the CLI poller fetches, at most
// every GS_CMS_MIRROR_TTL seconds (default 1 h; min 5 min). Every file is
// checked against its xxh128 hash from app-config.json before it is kept, and
// app-config.json is written last, so a half-finished mirror is never served.
// A failed run keeps the last good mirror and retries after 30 minutes.
// Unset GS_CMS_RUNTIME = no mirror; the loader then keeps its bundled data.
function gsa_cms_mirror($force = false)
{
    global $dataDir;
    $base = trim((string) getenv('GS_CMS_RUNTIME'));
    if ($base === '' || !preg_match('#^(https://|http://127\.0\.0\.1[:/])#', $base)) {
        return array('ok' => false, 'skipped' => 'GS_CMS_RUNTIME unset');
    }
    $base = rtrim($base, '/') . '/';
    $dir = $dataDir . '/cms/v1';
    $stateFile = $dataDir . '/cms/state.json';
    $now = time();
    $state = is_file($stateFile) ? json_decode((string) @file_get_contents($stateFile), true) : null;
    $state = is_array($state) ? $state : array();
    $ttl = max(300, (int) (getenv('GS_CMS_MIRROR_TTL') ?: 3600));
    if (!$force) {
        if ((int) ($state['retry'] ?? 0) > $now) {
            return array('ok' => false, 'skipped' => 'retry later');
        }
        if ($now - (int) ($state['at'] ?? 0) < $ttl) {
            return array('ok' => true, 'skipped' => 'fresh', 'revision' => $state['revision'] ?? null);
        }
    }
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) {
        return array('ok' => false, 'error' => 'Could not create mirror dir');
    }
    $fail = function ($why) use ($state, $stateFile, $now) {
        $state['retry'] = $now + 1800;
        $state['error'] = $why;
        @file_put_contents($stateFile . '.tmp', json_encode($state));
        @rename($stateFile . '.tmp', $stateFile);
        return array('ok' => false, 'error' => $why);
    };
    $get = function ($url) {
        $ctx = stream_context_create(array('http' => array('timeout' => 25, 'ignore_errors' => false)));
        $raw = @file_get_contents($url, false, $ctx);
        return $raw === false ? null : $raw;
    };
    $rawCfg = $get($base . 'app-config.json');
    $cfg = $rawCfg === null ? null : json_decode($rawCfg, true);
    if (!is_array($cfg) || ($cfg['api'] ?? '') !== 'v1' || !isset($cfg['files']) || !is_array($cfg['files']) || !isset($cfg['files']['registry'])) {
        return $fail('Bad or missing app-config.json');
    }
    $keep = array('app-config.json' => true);
    $fetched = 0;
    foreach ($cfg['files'] as $f) {
        $path = (string) ($f['path'] ?? '');
        $hash = strtolower((string) ($f['hash'] ?? ''));
        if (!preg_match('#^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)?\.[0-9a-f]{16}\.(json|geojson)$#', $path)
            || strpos($path, '..') !== false || !preg_match('/^[0-9a-f]{32}$/', $hash)
            || strpos($path, substr($hash, 0, 16)) === false) {
            return $fail('Unexpected file entry in app-config.json');
        }
        $keep[$path] = true;
        $dest = $dir . '/' . $path;
        if (is_file($dest)) {
            continue;
        }
        $body = $get($base . $path);
        if ($body === null || hash('xxh128', $body) !== $hash) {
            return $fail('Download or hash check failed: ' . $path);
        }
        if (!is_dir(dirname($dest))) {
            @mkdir(dirname($dest), 0755, true);
        }
        if (@file_put_contents($dest . '.tmp', $body) === false || !@rename($dest . '.tmp', $dest)) {
            return $fail('Could not write ' . $path);
        }
        $fetched++;
    }
    if (@file_put_contents($dir . '/app-config.json.tmp', $rawCfg) === false || !@rename($dir . '/app-config.json.tmp', $dir . '/app-config.json')) {
        return $fail('Could not write app-config.json');
    }
    // Drop files no longer listed once they are two days old (a page that
    // loaded the previous revision can still fetch what it needs).
    $pruned = 0;
    foreach (array_merge(glob($dir . '/*.*') ?: array(), glob($dir . '/*/*.*') ?: array()) as $file) {
        $rel = substr($file, strlen($dir) + 1);
        if (!isset($keep[$rel]) && $now - (int) @filemtime($file) > 172800 && @unlink($file)) {
            $pruned++;
        }
    }
    $state = array('at' => $now, 'revision' => (string) ($cfg['revision'] ?? ''), 'files' => count($keep), 'fetched' => $fetched);
    @file_put_contents($stateFile . '.tmp', json_encode($state));
    @rename($stateFile . '.tmp', $stateFile);
    return array('ok' => true, 'revision' => $state['revision'], 'fetched' => $fetched, 'pruned' => $pruned, 'files' => count($keep));
}

function gsa_cms_fetch_cadences($base)
{
    $get = function ($url) {
        $ctx = stream_context_create(array('http' => array('timeout' => 25, 'ignore_errors' => false, 'header' => "Accept: application/json\r\n")));
        $raw = @file_get_contents($url, false, $ctx);
        return $raw === false ? null : json_decode($raw, true);
    };
    $cfg = $get($base . 'app-config.json');
    $path = is_array($cfg) ? (string) ($cfg['files']['runtime']['path'] ?? '') : '';
    if ($path === '' || !preg_match('#^runtime\.[0-9a-f]+\.json$#', $path)) {
        return null;
    }
    $rt = $get($base . $path);
    if (!is_array($rt) || !isset($rt['jobs']) || !is_array($rt['jobs'])) {
        return null;
    }
    $out = array();
    foreach ($rt['jobs'] as $job) {
        $key = (string) ($job['key'] ?? '');
        $sec = $job['cadence_seconds'] ?? null;
        if (strpos($key, 'poll-') === 0 && is_int($sec) && $sec > 0 && ($job['enabled'] ?? true) !== false) {
            $out[$key] = $sec;
        }
    }
    return $out;
}

// Visitors should not sit on data more than about 10 minutes for 5-minute
// sources. Stretch slowly when a source keeps the same hash; never go
// faster than the base ttl.
function gsa_source_ttl_cap($name, $base)
{
    if ($name === 'grid' || $base >= 900) {
        return $base;
    }
    if ($base <= 300) {
        return 600;
    }
    if ($base <= 600) {
        return 1200;
    }
    return $base;
}

function gsa_cadence_file()
{
    global $dataDir;
    return $dataDir . '/cadence-state.json';
}

function gsa_cadence_lock_file()
{
    global $dataDir;
    return $dataDir . '/cadence-state.lock';
}

function gsa_cadence_all()
{
    $file = gsa_cadence_file();
    if (!is_file($file)) {
        return array();
    }
    $decoded = json_decode((string) file_get_contents($file), true);
    return is_array($decoded) ? $decoded : array();
}

function gsa_cadence_read($name)
{
    $all = gsa_cadence_all();
    return isset($all[$name]) && is_array($all[$name]) ? $all[$name] : array();
}

function gsa_cadence_note($name, $hash, $changed, $extra = array())
{
    global $dataDir;
    if (!is_dir($dataDir)) {
        mkdir($dataDir, 0755, true);
    }
    $lock = fopen(gsa_cadence_lock_file(), 'c');
    if ($lock) {
        flock($lock, LOCK_EX);
    }
    try {
        $all = gsa_cadence_all();
        $row = isset($all[$name]) && is_array($all[$name]) ? $all[$name] : array(
            'hash' => '',
            'fetchedAt' => 0,
            'changedAt' => 0,
            'unchangedStreak' => 0,
            'history' => array(),
        );
        $now = time();
        $row['hash'] = $hash;
        $row['fetchedAt'] = $now;
        $row['algo'] = gsa_hash_algo();
        if ($changed) {
            $row['changedAt'] = $now;
            $row['unchangedStreak'] = 0;
        } else {
            $row['unchangedStreak'] = (int) ($row['unchangedStreak'] ?? 0) + 1;
        }
        foreach ($extra as $k => $v) {
            $row[$k] = $v;
        }
        $hist = isset($row['history']) && is_array($row['history']) ? $row['history'] : array();
        $hist[] = array(
            'at' => gmdate('Y-m-d\TH:i:s\Z', $now),
            'hash' => $hash,
            'changed' => (bool) $changed,
        );
        if (count($hist) > 12) {
            $hist = array_slice($hist, -12);
        }
        $row['history'] = $hist;
        $all[$name] = $row;
        gsa_atomic_write(gsa_cadence_file(), json_encode($all));
        gsa_manifest_rebuild(true);
        return $row;
    } finally {
        if ($lock) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}

function gsa_adaptive_ttl($name)
{
    $base = max(gsa_source_floor($name), gsa_source_base_ttl($name));
    if ($name === 'grid') {
        return $base;
    }
    $cap = gsa_source_ttl_cap($name, $base);
    $streak = (int) (gsa_cadence_read($name)['unchangedStreak'] ?? 0);
    if ($streak < 3) {
        return $base;
    }
    if ($streak >= 5) {
        return $cap;
    }
    return (int) round(($base + $cap) / 2);
}

function gsa_manifest_file()
{
    global $dataDir;
    return $dataDir . '/manifest.json';
}

function gsa_manifest_paths()
{
    return array(
        'aircraft' => array('file' => 'aircraft-cache.json', 'path' => '/api/aircraft'),
        'jamming' => array('file' => 'jamming-cache.json', 'path' => '/api/jamming'),
        'mil' => array('file' => 'mil-cache.json', 'path' => '/api/mil'),
        'outages' => array('file' => 'outages-cache.json', 'path' => '/api/outages'),
        'outages-uk' => array('file' => 'outages-uk-cache.json', 'path' => '/api/outages-uk'),
        'outages-ca' => array('file' => 'outages-ca-cache.json', 'path' => '/api/outages-ca'),
        'outages-au' => array('file' => 'outages-au-cache.json', 'path' => '/api/outages-au'),
        'ioda' => array('file' => 'ioda-cache.json', 'path' => '/api/internet-outages'),
        'ripe' => array('file' => 'ripe-atlas-cache.json', 'path' => '/api/internet-probes'),
        'tfr' => array('file' => 'tfr-cache.json', 'path' => '/api/faa-tfr'),
        'delays' => array('file' => 'flight-delays-cache.json', 'path' => '/api/flight-delays'),
        'airquality' => array('file' => 'airquality-cache.json', 'path' => '/api/air-quality'),
        'mesh' => array('file' => 'mesh-cache.json', 'path' => '/api/mesh'),
        'disease' => array('file' => 'disease-cache.json', 'path' => '/api/disease'),
        'animal' => array('file' => 'animal-cache.json', 'path' => '/api/animal'),
        'gdelt' => array('file' => 'gdelt-news-cache.json', 'path' => '/api/gdelt-news'),
        'space-nws' => array('file' => 'space-nws.json', 'path' => '/api/space/nws'),
        'space-hurricanes' => array('file' => 'space-hurricanes.json', 'path' => '/api/space/hurricanes'),
        'space-wildfires' => array('file' => 'space-wildfires.json', 'path' => '/api/space/wildfires'),
        'space-tsunami' => array('file' => 'space-tsunami.json', 'path' => '/api/space/tsunami'),
        'space-rivers' => array('file' => 'space-rivers.json', 'path' => '/api/space/rivers'),
        'space-coastal' => array('file' => 'space-coastal.json', 'path' => '/api/space/coastal'),
        'grid' => array('file' => 'scan-cache.json', 'path' => '/api/scan-state'),
        'poll-status' => array('file' => 'poll-status.json', 'path' => '/api/poll-status'),
    );
}

function gsa_manifest_rebuild($locked = false)
{
    global $dataDir;
    if (!is_dir($dataDir)) {
        return;
    }
    $lock = null;
    if (!$locked) {
        $lock = fopen(gsa_cadence_lock_file(), 'c');
        if ($lock) {
            flock($lock, LOCK_EX);
        }
    }
    try {
    $cadence = gsa_cadence_all();
    $layers = array();
    foreach (gsa_manifest_paths() as $name => $spec) {
        $file = $dataDir . '/' . $spec['file'];
        $row = isset($cadence[$name]) && is_array($cadence[$name]) ? $cadence[$name] : array();
        $fetched = (int) ($row['fetchedAt'] ?? 0);
        if ($fetched <= 0 && is_file($file)) {
            $fetched = (int) filemtime($file);
        }
        $changed = (int) ($row['changedAt'] ?? 0);
        $hash = (string) ($row['hash'] ?? '');
        if ($hash === '' && is_file($file . '.hash')) {
            $hash = trim((string) file_get_contents($file . '.hash'));
        }
        $layers[$name] = array(
            'hash' => $hash,
            'ts' => $fetched > 0 ? gmdate('Y-m-d\TH:i:s\Z', $fetched) : null,
            'changedAt' => $changed > 0 ? gmdate('Y-m-d\TH:i:s\Z', $changed) : null,
            'count' => isset($row['count']) ? $row['count'] : null,
            'bytes' => is_file($file) ? filesize($file) : 0,
            'ttlSec' => gsa_source_base_ttl($name),
            'pollSec' => gsa_adaptive_ttl($name),
            'path' => $spec['path'],
        );
    }
    $body = array(
        'updated' => gmdate('Y-m-d\TH:i:s\Z'),
        'hashAlgo' => gsa_hash_algo(),
        'layers' => $layers,
    );
    gsa_atomic_write(gsa_manifest_file(), json_encode($body, JSON_UNESCAPED_SLASHES));
    } finally {
        if ($lock) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}

function gsa_mil_cache_file()
{
    global $dataDir;
    return $dataDir . '/mil-cache.json';
}

function gsa_write_mil_from_aircraft($layer)
{
    $points = array();
    foreach (($layer['points'] ?? array()) as $point) {
        if (is_array($point) && !empty($point['mil'])) {
            $points[] = $point;
        }
    }
    $mil = $layer;
    $mil['points'] = $points;
    $mil['count'] = count($points);
    $mil['sourceUrl'] = 'https://api.adsb.lol/v2/mil';
    return gsa_snapshot_put(gsa_mil_cache_file(), $mil, 'mil');
}

// Write the snapshot only when the normalized hash changes. Always records
// the poll in cadence-state and refreshes the manifest.
function gsa_snapshot_put($file, $payload, $source)
{
    if (!is_array($payload)) {
        return array('changed' => false, 'error' => 'Bad payload', 'bytes' => 0, 'hash' => '');
    }
    $hash = gsa_payload_hash($payload);
    $prevHash = '';
    if (is_file($file . '.hash')) {
        $prevHash = trim((string) file_get_contents($file . '.hash'));
    } elseif (is_file($file)) {
        $prev = json_decode((string) file_get_contents($file), true);
        if (is_array($prev)) {
            $prevHash = (string) ($prev['hash'] ?? gsa_payload_hash($prev));
        }
    }
    $changed = ($hash !== $prevHash);
    $count = 0;
    if (isset($payload['points']) && is_array($payload['points'])) {
        $count = count($payload['points']);
    } elseif (isset($payload['results']) && is_array($payload['results'])) {
        $count = count($payload['results']);
    } elseif (isset($payload['count'])) {
        $count = (int) $payload['count'];
    }
    $bytes = is_file($file) ? filesize($file) : 0;
    if ($changed) {
        $payload['fetchedAt'] = time();
        $payload['stale'] = false;
        $payload['hash'] = $hash;
        if (empty($payload['updated'])) {
            $payload['updated'] = gmdate('Y-m-d\TH:i:s\Z');
        }
        $body = json_encode($payload, JSON_UNESCAPED_SLASHES);
        if ($body === false || !gsa_atomic_write($file, $body)) {
            return array('changed' => false, 'error' => 'Could not save ' . basename($file), 'bytes' => 0, 'hash' => $hash);
        }
        @file_put_contents($file . '.hash', $hash);
        $bytes = strlen($body);
    }
    gsa_cadence_note($source, $hash, $changed, array('count' => $count, 'bytes' => $bytes));
    return array(
        'changed' => $changed,
        'bytes' => $bytes,
        'fingerprint' => $hash,
        'hash' => $hash,
        'count' => $count,
    );
}

function gsa_manifest_read()
{
    $file = gsa_manifest_file();
    if (!is_file($file)) {
        return array('updated' => null, 'hashAlgo' => gsa_hash_algo(), 'layers' => array(), 'error' => 'Awaiting poller');
    }
    $decoded = json_decode((string) file_get_contents($file), true);
    if (!is_array($decoded)) {
        return array('updated' => null, 'hashAlgo' => gsa_hash_algo(), 'layers' => array(), 'error' => 'Awaiting poller');
    }
    return $decoded;
}
