<?php
// SPACE > GLOBAL UPCOMING LAUNCHES.
// The Space Devs Launch Library 2, version 2.3.0. Free, no key, 15 requests an
// hour per IP. Visitors call /api/launches only. This file keeps the list in
// data/launches-cache.json (gitignored) and refreshes it at most every 30
// minutes, one or two requests each time, so the public limit is never close.
// mode=normal is used because it carries the pad latitude and longitude, the
// rocket, the provider, the pad name and the net time. mode=list does not.

function gsa_ll_base()
{
    return 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/';
}

function gsa_ll_dir()
{
    global $dataDir;
    $dir = rtrim((string) $dataDir, '/');
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir;
}

function gsa_ll_url($now)
{
    return gsa_ll_base() . '?' . http_build_query(array(
        'mode' => 'normal',
        'limit' => 100,
        'ordering' => 'net',
        'net__lte' => gmdate('Y-m-d\TH:i:s\Z', $now + 30 * 86400),
    ));
}

// One page from the public API. Returns ok, code and body. $fetcher is only
// replaced by the offline test.
function gsa_ll_fetch($url)
{
    if (!function_exists('curl_init')) {
        return array('ok' => false, 'code' => 0, 'body' => null);
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_HTTPHEADER => array('Accept: application/json'),
        CURLOPT_USERAGENT => 'GlobalStatusApp/1.0 (+https://globalstatus.app)',
    ));
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($body === false || $code !== 200) {
        return array('ok' => false, 'code' => $code, 'body' => null);
    }
    return array('ok' => true, 'code' => $code, 'body' => (string) $body);
}

function gsa_ll_num($value)
{
    if (is_string($value) && is_numeric($value)) {
        $value = $value + 0;
    }
    if (!is_int($value) && !is_float($value)) {
        return null;
    }
    return is_finite((float) $value) ? (float) $value : null;
}

// Turns one decoded page into launches. A launch that is already over (success,
// failure, partial failure) or whose net time is more than a day old is left
// out. A pad with no usable coordinates is counted in noCoords and not drawn.
// Returns array('launches' => [...], 'noCoords' => n, 'next' => url|null, 'ok' => bool).
function gsa_ll_parse($body, $now)
{
    $out = array('ok' => false, 'launches' => array(), 'noCoords' => 0, 'next' => null);
    $data = is_string($body) ? json_decode($body, true) : null;
    if (!is_array($data) || !isset($data['results']) || !is_array($data['results'])) {
        return $out;
    }
    $out['ok'] = true;
    $next = $data['next'] ?? null;
    // Only follow a next link that stays on the 2.3.0 launches endpoint.
    if (is_string($next) && strpos($next, gsa_ll_base() . '?') === 0) {
        $out['next'] = $next;
    }
    $over = array(3, 4, 7);
    $latest = $now + 30 * 86400;
    foreach ($data['results'] as $row) {
        if (!is_array($row)) {
            continue;
        }
        $statusId = (int) ($row['status']['id'] ?? 0);
        if (in_array($statusId, $over, true)) {
            continue;
        }
        $net = is_string($row['net'] ?? null) ? strtotime($row['net']) : false;
        if ($net === false || $net < $now - 86400 || $net > $latest) {
            continue;
        }
        $name = trim((string) ($row['name'] ?? ''));
        if ($name === '') {
            continue;
        }
        $pad = is_array($row['pad'] ?? null) ? $row['pad'] : array();
        $lat = gsa_ll_num($pad['latitude'] ?? null);
        $lon = gsa_ll_num($pad['longitude'] ?? null);
        if ($lat === null || $lon === null || $lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) {
            $out['noCoords']++;
            continue;
        }
        $config = $row['rocket']['configuration'] ?? array();
        $rocket = trim((string) (($config['full_name'] ?? '') !== '' ? $config['full_name'] : ($config['name'] ?? '')));
        $out['launches'][] = array(
            'id' => (string) ($row['id'] ?? $name),
            'name' => $name,
            'rocket' => $rocket,
            'provider' => trim((string) ($row['launch_service_provider']['name'] ?? '')),
            'pad' => trim((string) ($pad['name'] ?? '')),
            'lat' => $lat,
            'lon' => $lon,
            'net' => gmdate('Y-m-d\TH:i:s\Z', $net),
            'status' => trim((string) ($row['status']['abbrev'] ?? '')),
        );
    }
    return $out;
}

// Pulls up to $maxPages pages and builds the payload. A failure on the first
// page returns null. A failure on a later page keeps what was already read.
function gsa_ll_build($now, $fetcher, $maxPages = 3)
{
    $url = gsa_ll_url($now);
    $byId = array();
    $noCoords = 0;
    $calls = 0;
    $failCode = 0;
    for ($page = 0; $page < $maxPages && $url !== null; $page++) {
        $calls++;
        $result = $fetcher($url);
        if (!is_array($result) || empty($result['ok'])) {
            $failCode = is_array($result) ? (int) ($result['code'] ?? 0) : 0;
            if ($page === 0) {
                return array('payload' => null, 'calls' => $calls, 'code' => $failCode);
            }
            break;
        }
        $parsed = gsa_ll_parse($result['body'] ?? '', $now);
        if (!$parsed['ok']) {
            if ($page === 0) {
                return array('payload' => null, 'calls' => $calls, 'code' => 0);
            }
            break;
        }
        $noCoords += $parsed['noCoords'];
        foreach ($parsed['launches'] as $launch) {
            $byId[$launch['id']] = $launch;
        }
        $url = $parsed['next'];
    }
    $launches = array_values($byId);
    usort($launches, function ($a, $b) {
        return strcmp($a['net'], $b['net']);
    });
    return array(
        'payload' => array(
            'ok' => true,
            'fetchedAt' => $now,
            'noCoords' => $noCoords,
            'count' => count($launches),
            'launches' => $launches,
        ),
        'calls' => $calls,
        'code' => 200,
    );
}

function gsa_ll_read($file)
{
    if (!is_file($file)) {
        return null;
    }
    $data = json_decode((string) @file_get_contents($file), true);
    return is_array($data) ? $data : null;
}

function gsa_ll_write($file, $data)
{
    $tmp = $file . '.' . getmypid() . '.tmp';
    if (@file_put_contents($tmp, json_encode($data)) !== false) {
        @rename($tmp, $file);
    }
}

// What /api/launches returns. $fetcher and $now are only replaced by the test.
// - Fresh cache (under 30 minutes old): returned with no upstream call.
// - Otherwise one refresh of 1 to 3 requests, never more than 12 requests in
//   any hour. If the refresh fails, the old list is served with stale = true,
//   and no new try starts for 10 minutes (30 minutes after a 429).
// - Nothing cached and the refresh failed: a clean empty list with a note.
function gsa_launches_snapshot($fetcher = null, $now = null)
{
    $now = $now === null ? time() : (int) $now;
    if ($fetcher === null) {
        $fetcher = 'gsa_ll_fetch';
    }
    $ttl = 30 * 60;
    $dir = gsa_ll_dir();
    $cacheFile = $dir . '/launches-cache.json';
    $stateFile = $dir . '/launches-state.json';
    $cache = gsa_ll_read($cacheFile);
    $hasCache = is_array($cache) && isset($cache['launches']) && is_array($cache['launches']);
    if ($hasCache && $now - (int) ($cache['fetchedAt'] ?? 0) < $ttl && (int) ($cache['fetchedAt'] ?? 0) <= $now) {
        $cache['stale'] = false;
        return $cache;
    }

    $lock = @fopen($dir . '/launches.lock', 'c');
    if ($lock) {
        @flock($lock, LOCK_EX);
        // Another visitor may have refreshed while this one waited.
        $cache = gsa_ll_read($cacheFile);
        $hasCache = is_array($cache) && isset($cache['launches']) && is_array($cache['launches']);
        if ($hasCache && $now - (int) ($cache['fetchedAt'] ?? 0) < $ttl && (int) ($cache['fetchedAt'] ?? 0) <= $now) {
            @flock($lock, LOCK_UN);
            fclose($lock);
            $cache['stale'] = false;
            return $cache;
        }
    }

    $state = gsa_ll_read($stateFile);
    $calls = is_array($state) && isset($state['calls']) && is_array($state['calls']) ? $state['calls'] : array();
    $calls = array_values(array_filter($calls, function ($t) use ($now) {
        return is_int($t) && $t > $now - 3600 && $t <= $now;
    }));
    $retryAfter = is_array($state) ? (int) ($state['retryAfter'] ?? 0) : 0;
    $blocked = $now < $retryAfter || count($calls) + 3 > 12;

    $fresh = null;
    if (!$blocked) {
        $built = gsa_ll_build($now, $fetcher);
        for ($i = 0; $i < $built['calls']; $i++) {
            $calls[] = $now;
        }
        if ($built['payload'] !== null) {
            $fresh = $built['payload'];
            gsa_ll_write($cacheFile, $fresh);
            $retryAfter = 0;
        } else {
            $retryAfter = $now + ($built['code'] === 429 ? 1800 : 600);
        }
        gsa_ll_write($stateFile, array('calls' => $calls, 'retryAfter' => $retryAfter));
    }
    if ($lock) {
        @flock($lock, LOCK_UN);
        fclose($lock);
    }

    if ($fresh !== null) {
        $fresh['stale'] = false;
        return $fresh;
    }
    if ($hasCache) {
        $cache['stale'] = true;
        return $cache;
    }
    return array(
        'ok' => false,
        'stale' => false,
        'fetchedAt' => 0,
        'noCoords' => 0,
        'count' => 0,
        'launches' => array(),
        'note' => 'The launch schedule is not available right now.',
    );
}
