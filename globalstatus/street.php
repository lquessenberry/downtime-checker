<?php
// Street photos for the bottom map button. The browser asks /api/street.
// The client secret is not in this file. Direct requests are refused by .htaccess.

function gsa_street_token()
{
    return 'MLY|29404286552563002|1c9ec56103285e359ad79f609ee33ee5';
}

function gsa_street_http($url)
{
    $ua = 'GlobalStatusApp/1.0 (+https://globalstatus.app)';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 2,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_USERAGENT => $ua,
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($body === false || $code < 200 || $code >= 300) return null;
        return $body;
    }
    $ctx = stream_context_create(array('http' => array(
        'timeout' => 12,
        'header' => "User-Agent: " . $ua . "\r\n",
    )));
    $body = @file_get_contents($url, false, $ctx);
    return $body === false ? null : $body;
}

function gsa_street_pick($data)
{
    $fallback = null;
    foreach ($data as $item) {
        if (!is_array($item)) continue;
        $url = '';
        if (!empty($item['thumb_2048_url']) && is_string($item['thumb_2048_url'])) $url = $item['thumb_2048_url'];
        else if (!empty($item['thumb_1024_url']) && is_string($item['thumb_1024_url'])) $url = $item['thumb_1024_url'];
        if (strpos($url, 'https://') !== 0) continue;
        if (stripos($url, 'access_token') !== false || stripos($url, 'MLY|') !== false) continue;
        $row = array(
            'ok' => true,
            'id' => (string) ($item['id'] ?? ''),
            'pano' => !empty($item['is_pano']),
            'compass' => isset($item['compass_angle']) ? (float) $item['compass_angle'] : null,
            'image' => $url,
        );
        $coords = $item['geometry']['coordinates'] ?? null;
        if (is_array($coords) && count($coords) >= 2) {
            $row['lon'] = (float) $coords[0];
            $row['lat'] = (float) $coords[1];
        }
        if ($row['pano']) return $row;
        if ($fallback === null) $fallback = $row;
    }
    return $fallback;
}

function gsa_street_near()
{
    $lat = isset($_GET['lat']) ? (float) $_GET['lat'] : 999;
    $lng = isset($_GET['lng']) ? (float) $_GET['lng'] : 999;
    if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        json_out(400, array('ok' => false, 'error' => 'bad point'));
    }
    $query = http_build_query(array(
        'access_token' => gsa_street_token(),
        'fields' => 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,compass_angle,captured_at',
        'lat' => round($lat, 6),
        'lng' => round($lng, 6),
        'radius' => 50,
        'limit' => 10,
    ));
    $raw = gsa_street_http('https://graph.mapillary.com/images?' . $query);
    if ($raw === null) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    $body = json_decode($raw, true);
    $data = is_array($body) && isset($body['data']) && is_array($body['data']) ? $body['data'] : array();
    $picked = gsa_street_pick($data);
    if (!$picked) json_out(200, array('ok' => false));
    json_out(200, $picked);
}
