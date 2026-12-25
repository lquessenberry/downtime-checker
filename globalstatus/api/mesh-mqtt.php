<?php
// Public Meshtastic MQTT Mesh Feed (opt-in only).
// Fetches and caches real public Meshtastic MQTT node snapshots from meshmap.net
// (with Liam Cottle's public map API as fallback). Never synthesizes fake nodes.

if (!defined('GSA_MQTT_CACHE_TTL')) {
    define('GSA_MQTT_CACHE_TTL', 120);
}

function gsa_mqtt_cache_path()
{
    global $dataDir;
    $dir = isset($dataDir) && is_string($dataDir) && $dataDir !== ''
        ? rtrim($dataDir, '/')
        : dirname(__DIR__) . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir . '/mesh-mqtt-cache.json';
}

function gsa_mqtt_http_get($url, $timeout = 10)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_ENCODING => '',
            CURLOPT_HTTPHEADER => array(
                'Accept: application/json',
                'User-Agent: GlobalStatus-SDR-Mesh/1.0 (+https://sdr-mesh.app)',
            ),
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if (is_string($body) && $code >= 200 && $code < 300) {
            return array('ok' => true, 'code' => $code, 'body' => $body);
        }
        return array('ok' => false, 'code' => $code, 'body' => null);
    }
    $ctx = stream_context_create(array(
        'http' => array(
            'timeout' => $timeout,
            'header' => "Accept: application/json
User-Agent: GlobalStatus-SDR-Mesh/1.0
",
        ),
    ));
    $body = @file_get_contents($url, false, $ctx);
    return is_string($body)
        ? array('ok' => true, 'code' => 200, 'body' => $body)
        : array('ok' => false, 'code' => 0, 'body' => null);
}

function gsa_mqtt_clean_str($v, $max = 48)
{
    if (!is_string($v) && !is_numeric($v)) {
        return '';
    }
    $s = trim(preg_replace('/[\x00-\x1f\x7f]+/', ' ', (string) $v));
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $max, 'UTF-8');
    }
    return substr($s, 0, $max);
}

function gsa_mqtt_node_id($num)
{
    if (is_string($num) && strncmp($num, '!', 1) === 0) {
        return strtolower(substr($num, 0, 12));
    }
    $n = (int) $num;
    if ($n <= 0) {
        return '';
    }
    return '!' . str_pad(dechex($n & 0xffffffff), 8, '0', STR_PAD_LEFT);
}

function gsa_mqtt_parse_meshmap($body)
{
    $raw = json_decode($body, true);
    if (!is_array($raw)) {
        return null;
    }
    $out = array();
    $now = time();
    foreach ($raw as $key => $n) {
        if (!is_array($n)) {
            continue;
        }
        $latRaw = isset($n['latitude']) ? $n['latitude'] : null;
        $lonRaw = isset($n['longitude']) ? $n['longitude'] : null;
        if (!is_numeric($latRaw) || !is_numeric($lonRaw)) {
            continue;
        }
        $lat = abs((float) $latRaw) > 90 ? ((float) $latRaw) / 1e7 : (float) $latRaw;
        $lon = abs((float) $lonRaw) > 180 ? ((float) $lonRaw) / 1e7 : (float) $lonRaw;
        if ($lat < -85 || $lat > 85 || $lon < -180 || $lon > 180 || (abs($lat) < 0.0001 && abs($lon) < 0.0001)) {
            continue;
        }
        $lastHeard = 0;
        $topic = '';
        if (isset($n['seenBy']) && is_array($n['seenBy'])) {
            foreach ($n['seenBy'] as $tp => $ts) {
                $t = (int) $ts;
                if ($t > $lastHeard) {
                    $lastHeard = $t;
                    $topic = gsa_mqtt_clean_str((string) $tp, 64);
                }
            }
        }
        if ($lastHeard <= 0 && isset($n['lastDeviceMetrics']) && is_numeric($n['lastDeviceMetrics'])) {
            $lastHeard = (int) $n['lastDeviceMetrics'];
        }
        if ($lastHeard > $now + 3600) {
            $lastHeard = $now;
        }
        $id = gsa_mqtt_node_id($key);
        if ($id === '') {
            continue;
        }
        $item = array(
            'id' => $id,
            'lat' => round($lat, 5),
            'lon' => round($lon, 5),
            'longName' => gsa_mqtt_clean_str($n['longName'] ?? '', 40),
            'shortName' => gsa_mqtt_clean_str($n['shortName'] ?? '', 8),
            'hw' => gsa_mqtt_clean_str($n['hwModel'] ?? '', 32),
            'role' => gsa_mqtt_clean_str($n['role'] ?? '', 24),
            'lastHeard' => $lastHeard,
        );
        if (isset($n['altitude']) && is_numeric($n['altitude'])) {
            $item['alt'] = (int) round((float) $n['altitude']);
        }
        if (isset($n['batteryLevel']) && is_numeric($n['batteryLevel'])) {
            $item['battery'] = (int) round((float) $n['batteryLevel']);
        }
        if (isset($n['voltage']) && is_numeric($n['voltage'])) {
            $item['voltage'] = round((float) $n['voltage'], 2);
        }
        if (isset($n['chUtil']) && is_numeric($n['chUtil'])) {
            $item['chUtil'] = round((float) $n['chUtil'], 1);
        }
        if (isset($n['airUtilTx']) && is_numeric($n['airUtilTx'])) {
            $item['airUtilTx'] = round((float) $n['airUtilTx'], 2);
        }
        if ($topic !== '') {
            $item['topic'] = $topic;
        }
        $out[] = $item;
    }
    usort($out, function ($a, $b) {
        return ($b['lastHeard'] ?? 0) <=> ($a['lastHeard'] ?? 0);
    });
    return $out;
}

function gsa_mqtt_parse_liam($body)
{
    $raw = json_decode($body, true);
    if (!is_array($raw) || !isset($raw['nodes']) || !is_array($raw['nodes'])) {
        return null;
    }
    $out = array();
    foreach ($raw['nodes'] as $n) {
        if (!is_array($n)) {
            continue;
        }
        if (!isset($n['latitude'], $n['longitude']) || !is_numeric($n['latitude']) || !is_numeric($n['longitude'])) {
            continue;
        }
        $lat = abs((float) $n['latitude']) > 90 ? ((float) $n['latitude']) / 1e7 : (float) $n['latitude'];
        $lon = abs((float) $n['longitude']) > 180 ? ((float) $n['longitude']) / 1e7 : (float) $n['longitude'];
        if ($lat < -85 || $lat > 85 || $lon < -180 || $lon > 180 || (abs($lat) < 0.0001 && abs($lon) < 0.0001)) {
            continue;
        }
        $id = gsa_mqtt_node_id($n['node_id'] ?? '');
        if ($id === '') {
            continue;
        }
        $ts = 0;
        if (!empty($n['updated_at'])) {
            $parsed = strtotime((string) $n['updated_at']);
            if ($parsed !== false) {
                $ts = $parsed;
            }
        }
        $item = array(
            'id' => $id,
            'lat' => round($lat, 5),
            'lon' => round($lon, 5),
            'longName' => gsa_mqtt_clean_str($n['long_name'] ?? '', 40),
            'shortName' => gsa_mqtt_clean_str($n['short_name'] ?? '', 8),
            'hw' => gsa_mqtt_clean_str((string) ($n['hardware_model'] ?? ''), 32),
            'role' => gsa_mqtt_clean_str((string) ($n['role'] ?? ''), 24),
            'lastHeard' => $ts,
        );
        if (isset($n['altitude']) && is_numeric($n['altitude'])) {
            $item['alt'] = (int) round((float) $n['altitude']);
        }
        if (isset($n['battery_level']) && is_numeric($n['battery_level'])) {
            $item['battery'] = (int) round((float) $n['battery_level']);
        }
        if (isset($n['voltage']) && is_numeric($n['voltage'])) {
            $item['voltage'] = round((float) $n['voltage'], 2);
        }
        if (isset($n['channel_utilization']) && is_numeric($n['channel_utilization'])) {
            $item['chUtil'] = round((float) $n['channel_utilization'], 1);
        }
        if (isset($n['air_util_tx']) && is_numeric($n['air_util_tx'])) {
            $item['airUtilTx'] = round((float) $n['air_util_tx'], 2);
        }
        $out[] = $item;
    }
    usort($out, function ($a, $b) {
        return ($b['lastHeard'] ?? 0) <=> ($a['lastHeard'] ?? 0);
    });
    return $out;
}

function gsa_mqtt_load_all($fetcher = null)
{
    $cacheFile = gsa_mqtt_cache_path();
    $now = time();
    $stale = null;
    if (is_file($cacheFile)) {
        $raw = @file_get_contents($cacheFile);
        if (is_string($raw)) {
            $cached = json_decode($raw, true);
            if (is_array($cached) && isset($cached['nodes']) && is_array($cached['nodes'])) {
                $stale = $cached;
                $age = $now - (int) ($cached['fetchedAt'] ?? 0);
                if ($age >= 0 && $age < GSA_MQTT_CACHE_TTL) {
                    $cached['cached'] = true;
                    return $cached;
                }
            }
        }
    }

    $get = is_callable($fetcher) ? $fetcher : 'gsa_mqtt_http_get';
    $source = '';
    $nodes = null;

    $r1 = $get('https://meshmap.net/nodes.json', 12);
    if (!empty($r1['ok']) && is_string($r1['body'])) {
        $nodes = gsa_mqtt_parse_meshmap($r1['body']);
        if (is_array($nodes) && count($nodes) > 0) {
            $source = 'meshmap.net (Public Meshtastic MQTT)';
        }
    }

    if (!is_array($nodes) || count($nodes) === 0) {
        $r2 = $get('https://meshtastic.liamcottle.net/api/v1/nodes', 12);
        if (!empty($r2['ok']) && is_string($r2['body'])) {
            $nodes = gsa_mqtt_parse_liam($r2['body']);
            if (is_array($nodes) && count($nodes) > 0) {
                $source = 'meshtastic.liamcottle.net (Public Meshtastic MQTT)';
            }
        }
    }

    if (is_array($nodes) && count($nodes) > 0) {
        // Cap cached archive to top 3000 most recently heard nodes for fast reads.
        if (count($nodes) > 3000) {
            $nodes = array_slice($nodes, 0, 3000);
        }
        $payload = array(
            'ok' => true,
            'source' => $source,
            'fetchedAt' => $now,
            'totalAvailable' => count($nodes),
            'nodes' => $nodes,
        );
        $tmp = $cacheFile . '.tmp.' . getmypid();
        if (@file_put_contents($tmp, json_encode($payload)) !== false) {
            @rename($tmp, $cacheFile);
        }
        $payload['cached'] = false;
        return $payload;
    }

    if ($stale !== null) {
        $stale['cached'] = true;
        $stale['stale'] = true;
        return $stale;
    }

    return array(
        'ok' => false,
        'source' => '',
        'fetchedAt' => $now,
        'totalAvailable' => 0,
        'nodes' => array(),
        'error' => 'Public Meshtastic MQTT feed is temporarily unreachable.',
    );
}

function gsa_mqtt_filter_query($snapshot, $query)
{
    $nodes = isset($snapshot['nodes']) && is_array($snapshot['nodes']) ? $snapshot['nodes'] : array();
    $limit = isset($query['limit']) && is_numeric($query['limit']) ? (int) $query['limit'] : 250;
    if ($limit < 10) {
        $limit = 10;
    } elseif ($limit > 500) {
        $limit = 500;
    }

    $hasBbox = isset($query['minLat'], $query['maxLat'], $query['minLon'], $query['maxLon'])
        && is_numeric($query['minLat']) && is_numeric($query['maxLat'])
        && is_numeric($query['minLon']) && is_numeric($query['maxLon']);

    if ($hasBbox) {
        $minLat = (float) $query['minLat'];
        $maxLat = (float) $query['maxLat'];
        $minLon = (float) $query['minLon'];
        $maxLon = (float) $query['maxLon'];
        $filtered = array();
        foreach ($nodes as $n) {
            $lat = (float) $n['lat'];
            $lon = (float) $n['lon'];
            if ($lat < $minLat || $lat > $maxLat) {
                continue;
            }
            $inLon = $minLon <= $maxLon
                ? ($lon >= $minLon && $lon <= $maxLon)
                : ($lon >= $minLon || $lon <= $maxLon);
            if ($inLon) {
                $filtered[] = $n;
                if (count($filtered) >= $limit) {
                    break;
                }
            }
        }
        $nodes = $filtered;
    } else {
        $nodes = array_slice($nodes, 0, $limit);
    }

    return array(
        'ok' => !empty($snapshot['ok']),
        'source' => $snapshot['source'] ?? '',
        'fetchedAt' => $snapshot['fetchedAt'] ?? time(),
        'cached' => !empty($snapshot['cached']),
        'stale' => !empty($snapshot['stale']),
        'totalAvailable' => (int) ($snapshot['totalAvailable'] ?? count($nodes)),
        'count' => count($nodes),
        'nodes' => $nodes,
        'error' => $snapshot['error'] ?? null,
    );
}

function gsa_mesh_mqtt_route()
{
    $snapshot = gsa_mqtt_load_all();
    $out = gsa_mqtt_filter_query($snapshot, $_GET);
    if (function_exists('json_out')) {
        json_out($out['ok'] ? 200 : 502, $out);
    }
    http_response_code($out['ok'] ? 200 : 502);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=60');
    echo json_encode($out);
    exit;
}

if (PHP_SAPI !== 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    gsa_mesh_mqtt_route();
}
