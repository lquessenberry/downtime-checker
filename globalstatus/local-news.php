<?php
// LOCAL NEWS: GPS-based breaking local news for in-app toasts and web push.
// Design and reasoning: docs/local-news-push.md.
//
//   GET  /api/local-news?lat=..&lon=..   (or ?area=c:05031)  -> ranked local items
//   GET  /api/push/key                   -> VAPID public key (or enabled:false)
//   POST /api/push/subscribe             -> store a subscription with a coarse area
//   POST /api/push/unsubscribe           -> forget it
//   POST /api/push/test                  -> one "notifications are on" message to that browser
//   php poll-runner.php localpush        -> sender (the loop runs it every 5 minutes)
//
// Privacy: the browser snaps its location to a 0.2 degree grid (about 20 km)
// before sending it, the server snaps again, then maps it to a US county (or a
// 0.5 degree grid cell outside the US). Only that area key is stored. No IP,
// user agent or precise coordinates are written anywhere.
//
// Sources (all free, no keys): Google News RSS search for the area's anchor town
// and county, NWS active alerts (the poller's space-nws cache, or the point
// query as a fallback), Will's GDELT news cache (gdelt-news.php), and USGS
// earthquakes (2.5+ past day). Each item carries its source for credit.

defined('GSA_LN_TTL') || define('GSA_LN_TTL', 600);          // per-area feed cache, seconds
defined('GSA_LN_GRID') || define('GSA_LN_GRID', 0.2);        // degrees, client and server snap
defined('GSA_LN_WORLD_GRID') || define('GSA_LN_WORLD_GRID', 0.5);
defined('GSA_LN_RADIUS_KM') || define('GSA_LN_RADIUS_KM', 120);
defined('GSA_LN_QUAKE_KM') || define('GSA_LN_QUAKE_KM', 250);
defined('GSA_LN_MAX_ITEMS') || define('GSA_LN_MAX_ITEMS', 40);
defined('GSA_LN_NEW_AREAS_PER_HOUR') || define('GSA_LN_NEW_AREAS_PER_HOUR', 120);
defined('GSA_LN_FORMAT') || define('GSA_LN_FORMAT', 1);
defined('GSA_LN_UA') || define('GSA_LN_UA', 'GlobalStatusApp/1.0 (globalstatus.app; local news cache)');

function gsa_ln_dir()
{
    global $dataDir;
    $d = $dataDir . '/localnews';
    if (!is_dir($d)) {
        @mkdir($d, 0755, true);
    }
    return $d;
}

function gsa_ln_read($file)
{
    if (!is_file($file)) {
        return null;
    }
    $v = json_decode((string) @file_get_contents($file), true);
    return is_array($v) ? $v : null;
}

function gsa_ln_write($file, $data)
{
    $tmp = $file . '.tmp.' . getmypid();
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || @file_put_contents($tmp, $json) === false) {
        @unlink($tmp);
        return false;
    }
    return @rename($tmp, $file);
}

function gsa_ln_km($lat1, $lon1, $lat2, $lon2)
{
    $r = M_PI / 180;
    $dlat = ($lat2 - $lat1) * $r;
    $dlon = ($lon2 - $lon1) * $r;
    $s = sin($dlat / 2) ** 2 + cos($lat1 * $r) * cos($lat2 * $r) * sin($dlon / 2) ** 2;
    return 2 * 6371 * asin(min(1, sqrt($s)));
}

function gsa_ln_snap($v, $step)
{
    return round(round($v / $step) * $step, 2) + 0.0 ?: 0.0; // never -0
}

function gsa_ln_state_names()
{
    return array(
        'AL' => 'Alabama', 'AK' => 'Alaska', 'AZ' => 'Arizona', 'AR' => 'Arkansas', 'CA' => 'California',
        'CO' => 'Colorado', 'CT' => 'Connecticut', 'DE' => 'Delaware', 'DC' => 'District of Columbia',
        'FL' => 'Florida', 'GA' => 'Georgia', 'HI' => 'Hawaii', 'ID' => 'Idaho', 'IL' => 'Illinois',
        'IN' => 'Indiana', 'IA' => 'Iowa', 'KS' => 'Kansas', 'KY' => 'Kentucky', 'LA' => 'Louisiana',
        'ME' => 'Maine', 'MD' => 'Maryland', 'MA' => 'Massachusetts', 'MI' => 'Michigan', 'MN' => 'Minnesota',
        'MS' => 'Mississippi', 'MO' => 'Missouri', 'MT' => 'Montana', 'NE' => 'Nebraska', 'NV' => 'Nevada',
        'NH' => 'New Hampshire', 'NJ' => 'New Jersey', 'NM' => 'New Mexico', 'NY' => 'New York',
        'NC' => 'North Carolina', 'ND' => 'North Dakota', 'OH' => 'Ohio', 'OK' => 'Oklahoma', 'OR' => 'Oregon',
        'PA' => 'Pennsylvania', 'RI' => 'Rhode Island', 'SC' => 'South Carolina', 'SD' => 'South Dakota',
        'TN' => 'Tennessee', 'TX' => 'Texas', 'UT' => 'Utah', 'VT' => 'Vermont', 'VA' => 'Virginia',
        'WA' => 'Washington', 'WV' => 'West Virginia', 'WI' => 'Wisconsin', 'WY' => 'Wyoming', 'PR' => 'Puerto Rico',
    );
}

// County centroids (api/county-centroids.json, the same file the NWS layer uses).
function gsa_ln_counties()
{
    global $root;
    static $rows = null;
    if ($rows !== null) {
        return $rows;
    }
    $rows = array();
    $decoded = json_decode((string) @file_get_contents($root . '/api/county-centroids.json'), true);
    foreach ((is_array($decoded) ? ($decoded['counties'] ?? array()) : array()) as $row) {
        if (!isset($row['geoid'], $row['lat'], $row['lon'])) {
            continue;
        }
        $rows[(string) $row['geoid']] = array(
            'lat' => round((float) $row['lat'], 3),
            'lon' => round((float) $row['lon'], 3),
            'county' => (string) ($row['name'] ?? ''),
            'st' => (string) ($row['usps'] ?? ''),
        );
    }
    return $rows;
}

// Largest Census place (2020 population) within 45 km of the county centroid,
// from layers-data/places/index.json. Cached per county in anchors.json, so the
// 1.5 MB index is read once per new county, not per request.
function gsa_ln_anchor_town($geoid, $c)
{
    global $root;
    $file = gsa_ln_dir() . '/anchors.json';
    $cache = gsa_ln_read($file) ?: array();
    if (array_key_exists($geoid, $cache)) {
        return $cache[$geoid];
    }
    $best = null;
    $idx = json_decode((string) @file_get_contents($root . '/layers-data/places/index.json'), true);
    if (is_array($idx) && isset($idx['places'], $idx['states'])) {
        $stIdx = null;
        foreach ($idx['states'] as $i => $s) {
            if (($s['ab'] ?? '') === $c['st']) {
                $stIdx = $i;
                break;
            }
        }
        $bestPop = -1;
        foreach ($idx['places'] as $p) {
            if ($stIdx === null || (int) $p[0] !== $stIdx) {
                continue;
            }
            $lat = $p[6] / 10000;
            $lon = $p[5] / 10000;
            if (abs($lat - $c['lat']) > 0.5 || abs($lon - $c['lon']) > 0.6) {
                continue;
            }
            if (gsa_ln_km($c['lat'], $c['lon'], $lat, $lon) > 45) {
                continue;
            }
            if ((int) $p[4] > $bestPop) {
                $bestPop = (int) $p[4];
                $best = (string) $p[2];
            }
        }
    }
    $cache[$geoid] = $best;
    gsa_ln_write($file, $cache);
    return $best;
}

// Coarse point -> area. US: nearest county centroid within 80 km. Elsewhere: a
// 0.5 degree grid cell. Returns null for bad input.
function gsa_ln_area_for_point($lat, $lon)
{
    if (!is_numeric($lat) || !is_numeric($lon)) {
        return null;
    }
    $lat = (float) $lat;
    $lon = (float) $lon;
    if (abs($lat) > 90 || abs($lon) > 180) {
        return null;
    }
    $lat = gsa_ln_snap($lat, GSA_LN_GRID);
    $lon = gsa_ln_snap($lon, GSA_LN_GRID);
    $best = null;
    $bestKm = 80.0;
    foreach (gsa_ln_counties() as $geoid => $c) {
        if (abs($c['lat'] - $lat) > 1.2 || abs($c['lon'] - $lon) > 1.6) {
            continue;
        }
        $km = gsa_ln_km($lat, $lon, $c['lat'], $c['lon']);
        if ($km < $bestKm) {
            $bestKm = $km;
            $best = $geoid;
        }
    }
    if ($best !== null) {
        return gsa_ln_area_from_key('c:' . $best);
    }
    $g = GSA_LN_WORLD_GRID;
    return gsa_ln_area_from_key('g:' . gsa_ln_snap($lat, $g) . ':' . gsa_ln_snap($lon, $g));
}

function gsa_ln_area_from_key($key)
{
    $key = (string) $key;
    if (preg_match('/^c:(\d{5})$/', $key, $m)) {
        $counties = gsa_ln_counties();
        if (!isset($counties[$m[1]])) {
            return null;
        }
        $c = $counties[$m[1]];
        $names = gsa_ln_state_names();
        $town = gsa_ln_anchor_town($m[1], $c);
        $countyLabel = $c['county'] . ', ' . $c['st'];
        return array(
            'key' => $key,
            'kind' => 'county',
            'fips' => $m[1],
            'name' => $town ? $town . ', ' . $c['st'] : $countyLabel,
            'county' => $countyLabel,
            'countyName' => $c['county'],
            'town' => $town,
            'st' => $c['st'],
            'state' => $names[$c['st']] ?? $c['st'],
            'lat' => $c['lat'],
            'lon' => $c['lon'],
        );
    }
    if (preg_match('/^g:(-?\d{1,2}(?:\.\d+)?):(-?\d{1,3}(?:\.\d+)?)$/', $key, $m)) {
        $lat = (float) $m[1];
        $lon = (float) $m[2];
        if (abs($lat) > 90 || abs($lon) > 180) {
            return null;
        }
        $lat = gsa_ln_snap($lat, GSA_LN_WORLD_GRID);
        $lon = gsa_ln_snap($lon, GSA_LN_WORLD_GRID);
        return array(
            'key' => 'g:' . $lat . ':' . $lon,
            'kind' => 'grid',
            'name' => sprintf('Area near %.1f, %.1f', $lat, $lon),
            'lat' => $lat,
            'lon' => $lon,
        );
    }
    return null;
}

function gsa_ln_get($url, $accept = '*/*', $timeout = 12)
{
    if (!empty($GLOBALS['GSA_LN_FETCH_STUB']) && is_callable($GLOBALS['GSA_LN_FETCH_STUB'])) {
        return call_user_func($GLOBALS['GSA_LN_FETCH_STUB'], $url);
    }
    if (!function_exists('curl_init')) {
        return null;
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => $timeout,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => GSA_LN_UA,
        CURLOPT_HTTPHEADER => array('Accept: ' . $accept),
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    ));
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return ($body !== false && $code >= 200 && $code < 300) ? (string) $body : null;
}

function gsa_ln_clean($s, $max = 220)
{
    $s = html_entity_decode(strip_tags((string) $s), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $s = trim(preg_replace('/\s+/u', ' ', $s));
    if (mb_strlen($s) > $max) {
        $s = rtrim(mb_substr($s, 0, $max - 1)) . '…';
    }
    return $s;
}

// Headlines that are not news about the place: obituaries, horoscopes, ads.
function gsa_ln_noise($h)
{
    return (bool) preg_match('/\b(obituar|obituary|obituaries|horoscope|sponsored|advertorial|coupon|promo code|deals? of the day|lottery numbers|crossword)/i', (string) $h);
}

// Never toasted or pushed (they stay in the list). Memorial tone only for
// Hiroshima and Nagasaki, and nothing nuclear is used as a teaser.
function gsa_ln_list_only($h)
{
    return (bool) preg_match('/\b(nuclear|nuke|nukes|atomic|hiroshima|nagasaki|memorial|radiation|fallout|mushroom cloud|thermonuclear|warhead)/i', (string) $h);
}

// Words that make a local headline "breaking" (eligible for push).
function gsa_ln_breaking_words($h)
{
    return (bool) preg_match('/\b(breaking|evacuat|shelter[- ]in[- ]place|lockdown|lock down|amber alert|silver alert|boil (water )?(notice|order|advisory)|active shooter|manhunt|standoff|road(s)? closed|highway closed|interstate closed|tornado|flash flood|wildfire|evacuation|explosion|derail|hazmat|chemical (leak|spill)|gas leak|power outage|missing child|fatal (crash|wreck|fire|shooting)|school (closed|closing|closure))/i', (string) $h);
}

// ---- Sources ----------------------------------------------------------------

function gsa_ln_google_query($area)
{
    if ($area['kind'] !== 'county') {
        return null;
    }
    $parts = array();
    if (!empty($area['town'])) {
        $parts[] = '"' . $area['town'] . '" ' . $area['st'];
    }
    $parts[] = '"' . $area['countyName'] . '" ' . $area['state'];
    return '(' . implode(') OR (', $parts) . ') when:1d';
}

function gsa_ln_parse_google($xml, $area, $now)
{
    $items = array();
    if (!is_string($xml) || $xml === '') {
        return $items;
    }
    $prev = libxml_use_internal_errors(true);
    $doc = simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOCDATA);
    libxml_use_internal_errors($prev);
    if (!$doc || !isset($doc->channel->item)) {
        return $items;
    }
    foreach ($doc->channel->item as $it) {
        $title = gsa_ln_clean((string) $it->title, 260);
        $outlet = gsa_ln_clean((string) $it->source, 80);
        if ($outlet !== '' && substr($title, -strlen(' - ' . $outlet)) === ' - ' . $outlet) {
            $title = trim(substr($title, 0, -strlen(' - ' . $outlet)));
        }
        $link = (string) $it->link;
        $t = strtotime((string) $it->pubDate) ?: 0;
        if ($title === '' || !preg_match('#^https://#', $link) || $t <= 0 || $t < $now - 36 * 3600 || gsa_ln_noise($title)) {
            continue;
        }
        $items[] = array(
            'id' => 'gn:' . substr(sha1($link), 0, 14),
            'src' => 'google-news',
            'kind' => 'news',
            'h' => gsa_ln_clean($title, 200),
            'o' => $outlet,
            'u' => $link,
            't' => min($t, $now),
            'lat' => $area['lat'],
            'lon' => $area['lon'],
            'km' => 0,
            'sev' => gsa_ln_breaking_words($title) ? 2 : 1,
            'where' => $area['name'],
        );
    }
    return $items;
}

function gsa_ln_google($area, $now)
{
    $q = gsa_ln_google_query($area);
    if ($q === null) {
        return array();
    }
    $url = 'https://news.google.com/rss/search?' . http_build_query(array('q' => $q, 'hl' => 'en-US', 'gl' => 'US', 'ceid' => 'US:en'));
    return gsa_ln_parse_google(gsa_ln_get($url, 'application/rss+xml, application/xml'), $area, $now);
}

function gsa_ln_point_in_ring($lat, $lon, $ring)
{
    // Ring points are [lat, lon] (gsa_space_ring).
    $in = false;
    $n = count($ring);
    for ($i = 0, $j = $n - 1; $i < $n; $j = $i++) {
        $yi = $ring[$i][0];
        $xi = $ring[$i][1];
        $yj = $ring[$j][0];
        $xj = $ring[$j][1];
        if ((($yi > $lat) !== ($yj > $lat)) && ($lon < ($xj - $xi) * ($lat - $yi) / (($yj - $yi) ?: 1e-12) + $xi)) {
            $in = !$in;
        }
    }
    return $in;
}

function gsa_ln_nws_sev($s)
{
    $s = strtolower((string) $s);
    return $s === 'extreme' ? 4 : ($s === 'severe' ? 3 : ($s === 'moderate' ? 2 : 1));
}

function gsa_ln_nws_item($a, $area, $now)
{
    $event = gsa_ln_clean($a['e'] ?? 'Alert', 80);
    $head = gsa_ln_clean($a['h'] ?? '', 200);
    $u = (string) ($a['u'] ?? '');
    $id = 'nws:' . substr(sha1($u !== '' ? $u : $event . $head), 0, 14);
    $sev = gsa_ln_nws_sev($a['s'] ?? '');
    $sent = isset($a['t']) ? (int) $a['t'] : 0;
    return array(
        'id' => $id,
        'src' => 'nws',
        'kind' => 'alert',
        'h' => $head !== '' ? $head : $event,
        'e' => $event,
        'o' => 'National Weather Service',
        'u' => preg_match('#^https://api\.weather\.gov/alerts/#', $u) ? 'https://alerts.weather.gov/' : '',
        't' => $sent > 0 ? min($sent, $now) : $now,
        'x' => (string) ($a['x'] ?? ''),
        'lat' => $area['lat'],
        'lon' => $area['lon'],
        'km' => 0,
        'sev' => $sev,
        'warning' => (bool) preg_match('/warning|emergency/i', $event),
        'where' => $area['name'],
    );
}

// NWS: Will's poller cache (data/space-nws.json) when it is fresh, matched to
// this county by FIPS centroid or by alert polygon. Fallback: the point query.
function gsa_ln_nws($area, $now)
{
    global $dataDir;
    if ($area['kind'] !== 'county') {
        return array();
    }
    $items = array();
    $cache = gsa_ln_read($dataDir . '/space-nws.json');
    $fresh = $cache && isset($cache['alerts']) && isset($cache['fetchedAt']) && ($now - (int) $cache['fetchedAt']) < 1800;
    if ($fresh) {
        $hit = array();
        foreach (($cache['points'] ?? array()) as $p) {
            if (abs($p['lat'] - $area['lat']) < 0.002 && abs($p['lon'] - $area['lon']) < 0.002) {
                foreach (($p['a'] ?? array()) as $i) {
                    $hit[$i] = true;
                }
            }
        }
        foreach (($cache['polygons'] ?? array()) as $poly) {
            if (!isset($hit[$poly['i']]) && gsa_ln_point_in_ring($area['lat'], $area['lon'], $poly['r'])) {
                $hit[$poly['i']] = true;
            }
        }
        $fetched = (int) $cache['fetchedAt'];
        foreach (array_keys($hit) as $i) {
            if (isset($cache['alerts'][$i])) {
                $a = $cache['alerts'][$i];
                $a['t'] = $fetched;
                $items[] = gsa_ln_nws_item($a, $area, $now);
            }
        }
        return $items;
    }
    $body = gsa_ln_get('https://api.weather.gov/alerts/active?point=' . $area['lat'] . ',' . $area['lon'], 'application/geo+json', 10);
    $raw = $body ? json_decode($body, true) : null;
    foreach ((is_array($raw) ? ($raw['features'] ?? array()) : array()) as $f) {
        $p = $f['properties'] ?? array();
        if (($p['status'] ?? '') !== 'Actual' || ($p['messageType'] ?? '') === 'Cancel') {
            continue;
        }
        $items[] = gsa_ln_nws_item(array(
            'e' => $p['event'] ?? 'Alert',
            's' => $p['severity'] ?? '',
            'h' => $p['headline'] ?? '',
            'x' => $p['expires'] ?? ($p['ends'] ?? ''),
            'u' => $p['@id'] ?? ($f['id'] ?? ''),
            't' => strtotime((string) ($p['sent'] ?? '')) ?: 0,
        ), $area, $now);
    }
    return $items;
}

// Will's GDELT cache (gdelt-news.php). Read only; never triggers a GDELT download.
function gsa_ln_gdelt($area, $now)
{
    $dir = function_exists('gsa_gn_dir') ? gsa_gn_dir() : null;
    $cache = $dir ? gsa_ln_read($dir . '/news.json') : null;
    $items = array();
    foreach (($cache['items'] ?? array()) as $it) {
        if (!isset($it['lat'], $it['lon'], $it['t']) || (int) $it['t'] < $now - 86400) {
            continue;
        }
        if (abs($it['lat'] - $area['lat']) > 1.5 || abs($it['lon'] - $area['lon']) > 2.0) {
            continue;
        }
        $km = gsa_ln_km($area['lat'], $area['lon'], (float) $it['lat'], (float) $it['lon']);
        if ($km > GSA_LN_RADIUS_KM) {
            continue;
        }
        $items[] = array(
            'id' => 'gd:' . $it['id'],
            'gid' => (string) $it['id'],
            'src' => 'gdelt',
            'kind' => 'news',
            'h' => gsa_ln_clean($it['h'] ?? '', 200),
            'o' => gsa_ln_clean($it['on'] ?? ($it['o'] ?? ''), 80),
            'u' => '',
            't' => (int) $it['t'],
            'lat' => (float) $it['lat'],
            'lon' => (float) $it['lon'],
            'km' => (int) round($km),
            'sev' => max(1, min(3, (int) ($it['s'] ?? 1))),
            'where' => gsa_ln_clean($it['p'] ?? '', 80),
        );
    }
    return $items;
}

// USGS 2.5+ past day, one shared copy refreshed at most every 5 minutes.
function gsa_ln_usgs_feed($now)
{
    $file = gsa_ln_dir() . '/usgs-2.5_day.json';
    $c = gsa_ln_read($file);
    if ($c && ($now - (int) ($c['at'] ?? 0)) < 300) {
        return $c['q'] ?? array();
    }
    $lock = @fopen($file . '.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        if ($lock) {
            fclose($lock);
        }
        return $c['q'] ?? array();
    }
    $q = array();
    $body = gsa_ln_get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', 'application/geo+json', 12);
    $raw = $body ? json_decode($body, true) : null;
    if (is_array($raw) && isset($raw['features'])) {
        foreach ($raw['features'] as $f) {
            $p = $f['properties'] ?? array();
            $xy = $f['geometry']['coordinates'] ?? null;
            if (!is_array($xy) || count($xy) < 2 || !isset($p['mag'], $p['time'])) {
                continue;
            }
            $q[] = array(
                'id' => (string) ($f['id'] ?? ''),
                'm' => round((float) $p['mag'], 1),
                'p' => gsa_ln_clean($p['place'] ?? '', 100),
                't' => (int) floor($p['time'] / 1000),
                'lat' => round((float) $xy[1], 3),
                'lon' => round((float) $xy[0], 3),
                'u' => (string) ($p['url'] ?? ''),
            );
        }
        gsa_ln_write($file, array('at' => $now, 'q' => $q));
    } else {
        $q = $c['q'] ?? array();
        gsa_ln_write($file, array('at' => $now - 180, 'q' => $q)); // retry in 2 minutes
    }
    flock($lock, LOCK_UN);
    fclose($lock);
    return $q;
}

function gsa_ln_quakes($area, $now)
{
    $items = array();
    foreach (gsa_ln_usgs_feed($now) as $q) {
        $km = gsa_ln_km($area['lat'], $area['lon'], $q['lat'], $q['lon']);
        // Small quakes only when close; M4.5+ out to the full radius.
        $limit = $q['m'] >= 4.5 ? GSA_LN_QUAKE_KM : ($q['m'] >= 3.5 ? 150 : 80);
        if ($km > $limit) {
            continue;
        }
        $items[] = array(
            'id' => 'eq:' . $q['id'],
            'src' => 'usgs',
            'kind' => 'quake',
            'h' => 'M' . number_format($q['m'], 1) . ' earthquake ' . ($q['p'] !== '' ? '- ' . $q['p'] : ''),
            'o' => 'USGS',
            'u' => preg_match('#^https://earthquake\.usgs\.gov/#', $q['u']) ? $q['u'] : '',
            't' => $q['t'],
            'lat' => $q['lat'],
            'lon' => $q['lon'],
            'km' => (int) round($km),
            'sev' => $q['m'] >= 5 ? 3 : ($q['m'] >= 4 ? 2 : 1),
            'mag' => $q['m'],
            'where' => $q['p'],
        );
    }
    return $items;
}

// ---- Merge, dedupe, rank ------------------------------------------------------

function gsa_ln_title_tokens($h)
{
    $h = strtolower(preg_replace('/[^a-z0-9 ]+/i', ' ', (string) $h));
    $stop = array('the' => 1, 'a' => 1, 'an' => 1, 'of' => 1, 'in' => 1, 'on' => 1, 'at' => 1, 'to' => 1, 'for' => 1, 'and' => 1, 'is' => 1, 'after' => 1, 'with' => 1, 'by' => 1, 'from' => 1);
    $out = array();
    foreach (preg_split('/\s+/', trim($h)) as $w) {
        if ($w !== '' && !isset($stop[$w])) {
            $out[$w] = true;
        }
    }
    return $out;
}

function gsa_ln_similar($a, $b)
{
    if (!$a || !$b) {
        return false;
    }
    $inter = count(array_intersect_key($a, $b));
    $union = count($a + $b);
    return $union > 0 && $inter / $union >= 0.6;
}

// Score: severity x recency (half-life ~4 h) x distance (half at ~40 km).
function gsa_ln_score($it, $now)
{
    $ageH = max(0, ($now - (int) $it['t']) / 3600);
    $sevW = array(1 => 1.0, 2 => 1.8, 3 => 3.0, 4 => 5.0);
    $w = $sevW[(int) $it['sev']] ?? 1.0;
    if ($it['src'] === 'nws' && !empty($it['warning'])) {
        $w *= 1.5;
    }
    return $w * pow(0.5, $ageH / 4) / (1 + ((int) $it['km']) / 40);
}

function gsa_ln_is_breaking($it, $now)
{
    if (gsa_ln_list_only($it['h'] . ' ' . ($it['e'] ?? ''))) {
        return false;
    }
    $age = $now - (int) $it['t'];
    switch ($it['src']) {
        case 'nws':
            return !empty($it['warning']) && (int) $it['sev'] >= 3;
        case 'usgs':
            return $age < 3 * 3600 && (float) ($it['mag'] ?? 0) >= 4.0 && (int) $it['km'] <= 150;
        case 'gdelt':
            return $age < 2 * 3600 && (int) $it['sev'] >= 3 && (int) $it['km'] <= 40;
        case 'google-news':
            return $age < 2 * 3600 && gsa_ln_breaking_words($it['h']);
    }
    return false;
}

function gsa_ln_merge($lists, $now)
{
    $all = array();
    foreach ($lists as $list) {
        foreach ($list as $it) {
            $all[] = $it;
        }
    }
    foreach ($all as $i => $it) {
        $all[$i]['score'] = round(gsa_ln_score($it, $now), 4);
    }
    usort($all, function ($a, $b) { return $b['score'] <=> $a['score']; });
    $kept = array();
    $seen = array();
    foreach ($all as $it) {
        if (isset($seen[$it['id']])) {
            continue;
        }
        $tok = gsa_ln_title_tokens($it['h']);
        $dup = false;
        foreach ($kept as $k => $prev) {
            if (gsa_ln_similar($tok, $prev['_tok'])) {
                $kept[$k]['also'] = (int) ($kept[$k]['also'] ?? 0) + 1;
                $dup = true;
                break;
            }
        }
        if ($dup) {
            continue;
        }
        $seen[$it['id']] = true;
        $it['_tok'] = $tok;
        $it['breaking'] = gsa_ln_is_breaking($it, $now);
        $it['listOnly'] = gsa_ln_list_only($it['h'] . ' ' . ($it['e'] ?? ''));
        $kept[] = $it;
        if (count($kept) >= GSA_LN_MAX_ITEMS) {
            break;
        }
    }
    foreach ($kept as $k => $it) {
        unset($kept[$k]['_tok']);
    }
    return $kept;
}

function gsa_ln_credits()
{
    return array(
        array('src' => 'google-news', 'name' => 'Google News', 'note' => 'Headlines and links from Google News RSS search; each story belongs to its outlet.'),
        array('src' => 'nws', 'name' => 'National Weather Service (NOAA)', 'note' => 'Active alerts, public domain.'),
        array('src' => 'gdelt', 'name' => 'The GDELT Project', 'note' => 'News events; locations are computer-derived and can be wrong.'),
        array('src' => 'usgs', 'name' => 'U.S. Geological Survey', 'note' => 'Earthquakes 2.5+ in the past day, public domain.'),
    );
}

// New areas cost one Google News request each; cap how many new areas can be
// built per hour so a script cannot turn us into a scraper.
function gsa_ln_area_budget_ok($now)
{
    $file = gsa_ln_dir() . '/area-budget.json';
    $b = gsa_ln_read($file) ?: array('hour' => 0, 'n' => 0);
    $hour = (int) floor($now / 3600);
    if ((int) $b['hour'] !== $hour) {
        $b = array('hour' => $hour, 'n' => 0);
    }
    if ($b['n'] >= GSA_LN_NEW_AREAS_PER_HOUR) {
        return false;
    }
    $b['n']++;
    gsa_ln_write($file, $b);
    return true;
}

function gsa_ln_feed_file($area)
{
    return gsa_ln_dir() . '/feed-' . preg_replace('/[^a-z0-9_.-]+/i', '_', $area['key']) . '.json';
}

// Cached per area for GSA_LN_TTL. One refresh per area at a time.
function gsa_ln_feed($area, $now = null, $force = false)
{
    $now = $now ?: time();
    $file = gsa_ln_feed_file($area);
    $cached = gsa_ln_read($file);
    $fresh = $cached && (int) ($cached['v'] ?? 0) === GSA_LN_FORMAT && ($now - (int) ($cached['updated'] ?? 0)) < GSA_LN_TTL;
    if ($fresh && !$force) {
        return $cached;
    }
    $lock = @fopen($file . '.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        if ($lock) {
            fclose($lock);
        }
        if ($cached) {
            return $cached;
        }
        $lock = @fopen($file . '.lock', 'c');
        if ($lock) {
            flock($lock, LOCK_EX); // first build for this area: wait for it
            flock($lock, LOCK_UN);
            fclose($lock);
        }
        return gsa_ln_read($file) ?: array('ok' => false, 'area' => $area, 'items' => array());
    }
    try {
        $google = array();
        if ($cached || gsa_ln_area_budget_ok($now)) {
            $google = gsa_ln_google($area, $now);
            if (!$google && $cached) {
                // Keep the last good Google items for a while if a fetch fails.
                foreach (($cached['items'] ?? array()) as $it) {
                    if (($it['src'] ?? '') === 'google-news' && (int) $it['t'] > $now - 36 * 3600) {
                        $google[] = $it;
                    }
                }
            }
        }
        $items = gsa_ln_merge(array(
            gsa_ln_nws($area, $now),
            gsa_ln_quakes($area, $now),
            gsa_ln_gdelt($area, $now),
            $google,
        ), $now);
        $payload = array(
            'ok' => true,
            'v' => GSA_LN_FORMAT,
            'area' => array('key' => $area['key'], 'name' => $area['name'], 'county' => $area['county'] ?? null, 'lat' => $area['lat'], 'lon' => $area['lon']),
            'updated' => $now,
            'count' => count($items),
            'items' => $items,
            'credits' => gsa_ln_credits(),
        );
        gsa_ln_write($file, $payload);
        return $payload;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function gsa_ln_area_from_request($src)
{
    if (isset($src['area']) && is_string($src['area'])) {
        return gsa_ln_area_from_key($src['area']);
    }
    if (isset($src['lat'], $src['lon'])) {
        return gsa_ln_area_for_point($src['lat'], $src['lon']);
    }
    return null;
}

function gsa_ln_route_feed()
{
    $area = gsa_ln_area_from_request($_GET);
    if (!$area) {
        json_out(400, array('ok' => false, 'error' => 'Send a coarse lat and lon, or an area key.'));
    }
    $feed = gsa_ln_feed($area);
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=120, stale-while-revalidate=600');
    echo json_encode($feed, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
