<?php
// TRANSPORTATION > GLOBAL AIRPORT WEATHER.
// NOAA Aviation Weather Center METAR and TAF. No key.
// The page asks for the box on screen. This file caches 5-degree cells so a
// pan does not call the public feed again, and it stays under their request cap.

function gsa_awx_dir()
{
    global $dataDir;
    $dir = rtrim((string) $dataDir, '/') . '/airport-wx';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    return $dir;
}

function gsa_awx_wrap_lon($lon)
{
    $lon = fmod((float) $lon + 180.0, 360.0);
    if ($lon < 0) {
        $lon += 360.0;
    }
    return $lon - 180.0;
}

function gsa_awx_lon_span($w, $e)
{
    $w = gsa_awx_wrap_lon($w);
    $e = gsa_awx_wrap_lon($e);
    $span = $e - $w;
    if ($span < 0) {
        $span += 360.0;
    }
    return $span;
}

// A view of the whole Earth is clipped to the center. The free feed is meant
// for a few hundred airports at a time, not every station on the planet.
function gsa_awx_clip($s, $w, $n, $e)
{
    $s = max(-85.0, min(85.0, (float) $s));
    $n = max(-85.0, min(85.0, (float) $n));
    if ($s > $n) {
        $tmp = $s;
        $s = $n;
        $n = $tmp;
    }
    $w = gsa_awx_wrap_lon($w);
    $e = gsa_awx_wrap_lon($e);
    $latSpan = $n - $s;
    $lonSpan = gsa_awx_lon_span($w, $e);
    $clipped = false;
    if ($latSpan > 10.0) {
        $mid = ($s + $n) / 2.0;
        $s = max(-85.0, $mid - 5.0);
        $n = min(85.0, $mid + 5.0);
        $clipped = true;
    }
    if ($lonSpan > 12.0) {
        $mid = $e >= $w ? ($w + $e) / 2.0 : gsa_awx_wrap_lon($w + $lonSpan / 2.0);
        $w = gsa_awx_wrap_lon($mid - 6.0);
        $e = gsa_awx_wrap_lon($mid + 6.0);
        $clipped = true;
    }
    return array($s, $w, $n, $e, $clipped);
}

function gsa_awx_parts($s, $w, $n, $e)
{
    if ($w <= $e) {
        return array(array($s, $w, $n, $e));
    }
    return array(array($s, $w, $n, 180.0), array($s, -180.0, $n, $e));
}

function gsa_awx_cells($s, $w, $n, $e)
{
    $cells = array();
    foreach (gsa_awx_parts($s, $w, $n, $e) as $part) {
        $lat0 = (int) floor($part[0] / 5.0);
        $lat1 = (int) floor(($part[2] - 0.0001) / 5.0);
        $lon0 = (int) floor($part[1] / 5.0);
        $lon1 = (int) floor(($part[3] - 0.0001) / 5.0);
        for ($lat = $lat0; $lat <= $lat1; $lat++) {
            for ($lon = $lon0; $lon <= $lon1; $lon++) {
                $key = $lat . '_' . $lon;
                $cells[$key] = array(
                    'key' => $key,
                    's' => $lat * 5.0,
                    'w' => $lon * 5.0,
                    'n' => $lat * 5.0 + 5.0,
                    'e' => $lon * 5.0 + 5.0,
                );
            }
        }
    }
    return $cells;
}

function gsa_awx_inside($lat, $lon, $s, $w, $n, $e)
{
    if ($lat < $s - 0.25 || $lat > $n + 0.25) {
        return false;
    }
    if ($w <= $e) {
        return $lon >= $w - 0.25 && $lon <= $e + 0.25;
    }
    return $lon >= $w - 0.25 || $lon <= $e + 0.25;
}

function gsa_awx_num($value)
{
    return is_numeric($value) ? (float) $value : null;
}

function gsa_awx_vis_miles($value)
{
    if ($value === null || $value === '') {
        return null;
    }
    $text = trim((string) $value);
    if ($text === '') {
        return null;
    }
    if (preg_match('/^(\d+(?:\.\d+)?)\s*\+$/', $text, $match)) {
        return (float) $match[1];
    }
    if (preg_match('/^(\d+)\s+(\d+)\/(\d+)$/', $text, $match) && (int) $match[3] !== 0) {
        return (float) $match[1] + ((float) $match[2] / (float) $match[3]);
    }
    if (preg_match('/^(\d+)\/(\d+)$/', $text, $match) && (int) $match[2] !== 0) {
        return (float) $match[1] / (float) $match[2];
    }
    return is_numeric($text) ? (float) $text : null;
}

function gsa_awx_vis_text($value)
{
    if ($value === null || $value === '') {
        return '';
    }
    $text = trim((string) $value);
    if ($text === '') {
        return '';
    }
    $miles = gsa_awx_vis_miles($text);
    $unit = ($miles !== null && $miles < 2.0 && strpos($text, '+') === false) ? ' mile' : ' miles';
    return $text . $unit;
}

function gsa_awx_ceiling($clouds)
{
    if (!is_array($clouds)) {
        return 'No ceiling';
    }
    $best = null;
    $cover = '';
    foreach ($clouds as $cloud) {
        if (!is_array($cloud)) {
            continue;
        }
        $kind = strtoupper((string) ($cloud['cover'] ?? ''));
        if (!in_array($kind, array('BKN', 'OVC', 'VV'), true)) {
            continue;
        }
        $base = gsa_awx_num($cloud['base'] ?? null);
        if ($base === null) {
            continue;
        }
        if ($best === null || $base < $best) {
            $best = $base;
            $cover = $kind;
        }
    }
    if ($best === null) {
        return 'No ceiling';
    }
    $word = $cover === 'OVC' ? 'Overcast' : ($cover === 'VV' ? 'Vertical visibility' : 'Broken');
    return $word . ' at ' . number_format((int) round($best)) . ' ft';
}

function gsa_awx_clouds_text($clouds)
{
    if (!is_array($clouds)) {
        return '';
    }
    $words = array('FEW' => 'Few', 'SCT' => 'Scattered', 'BKN' => 'Broken', 'OVC' => 'Overcast', 'VV' => 'Vertical visibility');
    $parts = array();
    foreach ($clouds as $cloud) {
        if (!is_array($cloud) || count($parts) >= 4) {
            continue;
        }
        $kind = strtoupper((string) ($cloud['cover'] ?? ''));
        if ($kind === '' || $kind === 'CLR' || $kind === 'SKC' || $kind === 'CAVOK') {
            continue;
        }
        $base = gsa_awx_num($cloud['base'] ?? null);
        $label = $words[$kind] ?? $kind;
        $parts[] = $base === null ? $label : $label . ' at ' . number_format((int) round($base)) . ' ft';
    }
    return implode(', ', $parts);
}

function gsa_awx_category($row)
{
    $given = strtoupper(trim((string) ($row['fltCat'] ?? '')));
    if (in_array($given, array('VFR', 'MVFR', 'IFR', 'LIFR'), true)) {
        return $given;
    }
    $ceiling = null;
    if (is_array($row['clouds'] ?? null)) {
        foreach ($row['clouds'] as $cloud) {
            if (!is_array($cloud)) {
                continue;
            }
            $kind = strtoupper((string) ($cloud['cover'] ?? ''));
            if (!in_array($kind, array('BKN', 'OVC', 'VV'), true)) {
                continue;
            }
            $base = gsa_awx_num($cloud['base'] ?? null);
            if ($base !== null && ($ceiling === null || $base < $ceiling)) {
                $ceiling = $base;
            }
        }
    }
    $vis = gsa_awx_vis_miles($row['visib'] ?? null);
    if (($ceiling !== null && $ceiling < 500) || ($vis !== null && $vis < 1)) {
        return 'LIFR';
    }
    if (($ceiling !== null && $ceiling < 1000) || ($vis !== null && $vis < 3)) {
        return 'IFR';
    }
    if (($ceiling !== null && $ceiling <= 3000) || ($vis !== null && $vis <= 5)) {
        return 'MVFR';
    }
    if ($ceiling !== null || $vis !== null) {
        return 'VFR';
    }
    return '';
}

function gsa_awx_rules($cat)
{
    if ($cat === 'VFR') {
        return 'Clear (VFR)';
    }
    if ($cat === 'MVFR') {
        return 'Marginal (MVFR)';
    }
    if ($cat === 'IFR') {
        return 'Instrument (IFR)';
    }
    if ($cat === 'LIFR') {
        return 'Low instrument (LIFR)';
    }
    return 'Unknown';
}

function gsa_awx_wind_text($dir, $spd, $gst)
{
    if ($spd === null) {
        return '';
    }
    $speed = (int) round($spd);
    if ($speed <= 0) {
        return 'Calm';
    }
    if (is_string($dir) && strtoupper($dir) === 'VRB') {
        $from = 'Variable';
    } elseif (is_numeric($dir)) {
        $from = ((int) round((float) $dir)) . '°';
    } else {
        $from = 'Variable';
    }
    $text = $from . ' at ' . $speed . ' kt';
    if ($gst !== null && (int) round($gst) > $speed) {
        $text .= ', gusting ' . (int) round($gst) . ' kt';
    }
    return $text;
}

function gsa_awx_time_text($value)
{
    $stamp = null;
    if (is_numeric($value)) {
        $stamp = (int) $value;
    } elseif (is_string($value) && $value !== '') {
        $parsed = strtotime($value);
        if ($parsed !== false) {
            $stamp = $parsed;
        }
    }
    if (!$stamp) {
        return '';
    }
    return gmdate('j M Y, H:i', $stamp) . ' UTC';
}

function gsa_awx_altimeter($hpa)
{
    $value = gsa_awx_num($hpa);
    if ($value === null || $value < 800 || $value > 1100) {
        return '';
    }
    $inches = $value * 0.029529983;
    return number_format($inches, 2) . ' inHg (' . (int) round($value) . ' hPa)';
}

function gsa_awx_temp($temp, $dewp)
{
    $parts = array();
    if (gsa_awx_num($temp) !== null) {
        $parts[] = (string) (int) round((float) $temp) . '°C';
    }
    if (gsa_awx_num($dewp) !== null) {
        $parts[] = 'dewpoint ' . (string) (int) round((float) $dewp) . '°C';
    }
    return implode(', ', $parts);
}

function gsa_awx_taf_line($fcst)
{
    if (!is_array($fcst)) {
        return '';
    }
    $bits = array();
    $wind = gsa_awx_wind_text($fcst['wdir'] ?? null, gsa_awx_num($fcst['wspd'] ?? null), gsa_awx_num($fcst['wgst'] ?? null));
    if ($wind !== '') {
        $bits[] = $wind;
    }
    $vis = gsa_awx_vis_text($fcst['visib'] ?? '');
    if ($vis !== '') {
        $bits[] = 'visibility ' . $vis;
    }
    $sky = gsa_awx_clouds_text($fcst['clouds'] ?? null);
    if ($sky !== '') {
        $bits[] = $sky;
    } elseif (gsa_awx_num($fcst['vertVis'] ?? null) !== null) {
        $bits[] = 'Vertical visibility at ' . number_format((int) round((float) $fcst['vertVis'])) . ' ft';
    }
    $when = gsa_awx_time_text($fcst['timeFrom'] ?? null);
    $line = implode(', ', $bits);
    if ($when !== '' && $line !== '') {
        return 'From ' . $when . ': ' . $line;
    }
    return $line;
}

function gsa_awx_plain($value)
{
    $text = trim(preg_replace('/\s+/', ' ', (string) $value));
    if (stripos($text, 'http://') !== false || stripos($text, 'https://') !== false) {
        return '';
    }
    return $text;
}

function gsa_awx_dedupe_metar($rows)
{
    $best = array();
    foreach ($rows as $row) {
        if (!is_array($row)) {
            continue;
        }
        $id = strtoupper(trim((string) ($row['icaoId'] ?? '')));
        if ($id === '' || gsa_awx_num($row['lat'] ?? null) === null || gsa_awx_num($row['lon'] ?? null) === null) {
            continue;
        }
        $obs = is_numeric($row['obsTime'] ?? null) ? (int) $row['obsTime'] : 0;
        if (!isset($best[$id]) || $obs >= (int) ($best[$id]['obsTime'] ?? 0)) {
            $best[$id] = $row;
        }
    }
    return $best;
}

function gsa_awx_dedupe_taf($rows)
{
    $best = array();
    foreach ($rows as $row) {
        if (!is_array($row)) {
            continue;
        }
        $id = strtoupper(trim((string) ($row['icaoId'] ?? '')));
        if ($id === '') {
            continue;
        }
        $issue = is_numeric($row['issueTime'] ?? null) ? (int) $row['issueTime'] : 0;
        $prev = $best[$id] ?? null;
        $recent = !empty($row['mostRecent']);
        if (!$prev || ($recent && empty($prev['mostRecent'])) || $issue >= (int) ($prev['issueTime'] ?? 0)) {
            $best[$id] = $row;
        }
    }
    return $best;
}

function gsa_awx_station($metar, $taf)
{
    $id = strtoupper(trim((string) ($metar['icaoId'] ?? '')));
    $cat = gsa_awx_category($metar);
    $lines = array();
    if (is_array($taf) && is_array($taf['fcsts'] ?? null)) {
        foreach ($taf['fcsts'] as $fcst) {
            $line = gsa_awx_taf_line($fcst);
            if ($line !== '') {
                $lines[] = $line;
            }
            if (count($lines) >= 4) {
                break;
            }
        }
    }
    $rawTaf = is_array($taf) ? gsa_awx_plain($taf['rawTAF'] ?? ($metar['rawTaf'] ?? '')) : gsa_awx_plain($metar['rawTaf'] ?? '');
    return array(
        'id' => $id,
        'name' => gsa_awx_plain($metar['name'] ?? '') ?: $id,
        'lat' => (float) $metar['lat'],
        'lon' => (float) $metar['lon'],
        'cat' => $cat,
        'rules' => gsa_awx_rules($cat),
        'wind' => gsa_awx_wind_text($metar['wdir'] ?? null, gsa_awx_num($metar['wspd'] ?? null), gsa_awx_num($metar['wgst'] ?? null)),
        'vis' => gsa_awx_vis_text($metar['visib'] ?? ''),
        'ceiling' => gsa_awx_ceiling($metar['clouds'] ?? null),
        'clouds' => gsa_awx_clouds_text($metar['clouds'] ?? null),
        'temp' => gsa_awx_temp($metar['temp'] ?? null, $metar['dewp'] ?? null),
        'altimeter' => gsa_awx_altimeter($metar['altim'] ?? null),
        'obs' => gsa_awx_time_text($metar['reportTime'] ?? ($metar['obsTime'] ?? null)),
        'metar' => gsa_awx_plain($metar['rawOb'] ?? ''),
        'tafFrom' => is_array($taf) ? gsa_awx_time_text($taf['validTimeFrom'] ?? null) : '',
        'tafTo' => is_array($taf) ? gsa_awx_time_text($taf['validTimeTo'] ?? null) : '',
        'tafLines' => $lines,
        'taf' => $rawTaf,
    );
}

function gsa_awx_build($metars, $tafs)
{
    $byMetar = gsa_awx_dedupe_metar($metars);
    $byTaf = gsa_awx_dedupe_taf($tafs);
    $stations = array();
    foreach ($byMetar as $id => $metar) {
        $stations[] = gsa_awx_station($metar, $byTaf[$id] ?? null);
    }
    usort($stations, function ($a, $b) {
        return strcmp($a['id'], $b['id']);
    });
    return $stations;
}

function gsa_awx_write($file, $text)
{
    $tmp = $file . '.' . getmypid() . '.tmp';
    if (file_put_contents($tmp, $text) === false) {
        return false;
    }
    return rename($tmp, $file);
}

function gsa_awx_cache_read($key)
{
    if (!preg_match('/^-?\d+_-?\d+$/', $key)) {
        return null;
    }
    $file = gsa_awx_dir() . '/' . $key . '.json';
    if (!is_file($file)) {
        return null;
    }
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data) || !isset($data['fetched']) || !is_array($data['stations'] ?? null)) {
        return null;
    }
    return $data;
}

function gsa_awx_allow_fetch()
{
    $file = gsa_awx_dir() . '/rate.json';
    $handle = fopen($file, 'c+');
    if (!$handle) {
        return false;
    }
    flock($handle, LOCK_EX);
    $raw = stream_get_contents($handle);
    $times = json_decode($raw !== false && $raw !== '' ? $raw : '[]', true);
    if (!is_array($times)) {
        $times = array();
    }
    $now = time();
    $fresh = array();
    foreach ($times as $stamp) {
        if (is_numeric($stamp) && (int) $stamp > $now - 60) {
            $fresh[] = (int) $stamp;
        }
    }
    $ok = count($fresh) < 40;
    if ($ok) {
        $fresh[] = $now;
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($fresh));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    return $ok;
}

function gsa_awx_get($url)
{
    $header = "Accept: application/json\r\nUser-Agent: GlobalStatusApp/1.0 (+https://globalstatus.app)\r\n";
    $body = false;
    $code = 0;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => array('Accept: application/json', 'User-Agent: GlobalStatusApp/1.0 (+https://globalstatus.app)'),
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
    } else {
        $context = stream_context_create(array('http' => array('timeout' => 20, 'header' => $header)));
        $body = @file_get_contents($url, false, $context);
        if (isset($http_response_header) && is_array($http_response_header)) {
            foreach ($http_response_header as $line) {
                if (preg_match('/^HTTP\/\S+\s+(\d+)/', $line, $match)) {
                    $code = (int) $match[1];
                }
            }
        }
    }
    if ($body === false || $code < 200 || $code >= 300) {
        return null;
    }
    $decoded = json_decode((string) $body, true);
    if (!is_array($decoded)) {
        return null;
    }
    if ($decoded === array()) {
        return array();
    }
    return array_keys($decoded) === range(0, count($decoded) - 1) ? $decoded : null;
}

function gsa_awx_load_cell($cell)
{
    $cached = gsa_awx_cache_read($cell['key']);
    if ($cached && time() - (int) $cached['fetched'] < 600) {
        return array('stations' => $cached['stations'], 'fetched' => (int) $cached['fetched'], 'stale' => false);
    }
    if (!gsa_awx_allow_fetch()) {
        if ($cached) {
            return array('stations' => $cached['stations'], 'fetched' => (int) $cached['fetched'], 'stale' => true);
        }
        return null;
    }
    $bbox = $cell['s'] . ',' . $cell['w'] . ',' . $cell['n'] . ',' . $cell['e'];
    $metar = gsa_awx_get('https://aviationweather.gov/api/data/metar?format=json&hours=2&bbox=' . $bbox);
    if (!is_array($metar)) {
        if ($cached) {
            return array('stations' => $cached['stations'], 'fetched' => (int) $cached['fetched'], 'stale' => true);
        }
        return null;
    }
    $taf = gsa_awx_allow_fetch()
        ? gsa_awx_get('https://aviationweather.gov/api/data/taf?format=json&bbox=' . $bbox)
        : null;
    $stations = gsa_awx_build($metar, is_array($taf) ? $taf : array());
    $fetched = time();
    gsa_awx_write(gsa_awx_dir() . '/' . $cell['key'] . '.json', json_encode(array('fetched' => $fetched, 'stations' => $stations)));
    return array('stations' => $stations, 'fetched' => $fetched, 'stale' => false);
}

function gsa_awx_query($query)
{
    $s = gsa_awx_num($query['s'] ?? null);
    $w = gsa_awx_num($query['w'] ?? null);
    $n = gsa_awx_num($query['n'] ?? null);
    $e = gsa_awx_num($query['e'] ?? null);
    if ($s === null || $w === null || $n === null || $e === null) {
        return array('ok' => false, 'error' => 'bad box', 'stations' => array());
    }
    list($s, $w, $n, $e, $clipped) = gsa_awx_clip($s, $w, $n, $e);
    $cells = gsa_awx_cells($s, $w, $n, $e);
    if (count($cells) > 12) {
        $cells = array_slice($cells, 0, 12, true);
        $clipped = true;
    }
    $byId = array();
    $updated = 0;
    $stale = false;
    $okCells = 0;
    foreach ($cells as $cell) {
        $loaded = gsa_awx_load_cell($cell);
        if ($loaded === null) {
            continue;
        }
        $okCells++;
        if (!empty($loaded['stale'])) {
            $stale = true;
        }
        if ((int) $loaded['fetched'] > $updated) {
            $updated = (int) $loaded['fetched'];
        }
        foreach ($loaded['stations'] as $station) {
            if (!gsa_awx_inside($station['lat'], $station['lon'], $s, $w, $n, $e)) {
                continue;
            }
            $byId[$station['id']] = $station;
        }
    }
    if ($okCells === 0) {
        return array('ok' => false, 'error' => 'unavailable', 'stations' => array(), 'clipped' => $clipped);
    }
    $stations = array_values($byId);
    usort($stations, function ($a, $b) {
        return strcmp($a['id'], $b['id']);
    });
    return array(
        'ok' => true,
        'clipped' => $clipped,
        'stale' => $stale,
        'updated' => $updated,
        'stations' => $stations,
    );
}
