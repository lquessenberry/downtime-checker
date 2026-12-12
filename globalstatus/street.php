<?php
// Street photos for the bottom map button. The browser asks /api/street.
// The client secret is not in this file. Direct requests are refused by .htaccess.

function gsa_street_token()
{
    // Env-var only (Fly secret). Never hardcode a token here.
    $t = getenv('MAPILLARY_ACCESS_TOKEN');
    if ($t === false || $t === '') $t = isset($_ENV['MAPILLARY_ACCESS_TOKEN']) ? $_ENV['MAPILLARY_ACCESS_TOKEN'] : '';
    if ($t === '' && isset($_SERVER['MAPILLARY_ACCESS_TOKEN'])) $t = $_SERVER['MAPILLARY_ACCESS_TOKEN'];
    return (string) $t;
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

function gsa_street_meters($lat1, $lon1, $lat2, $lon2)
{
    $radius = 6371000.0;
    $p1 = deg2rad($lat1);
    $p2 = deg2rad($lat2);
    $dp = deg2rad($lat2 - $lat1);
    $dl = deg2rad($lon2 - $lon1);
    $a = sin($dp / 2) * sin($dp / 2) + cos($p1) * cos($p2) * sin($dl / 2) * sin($dl / 2);
    return $radius * 2 * asin(min(1, sqrt($a)));
}

function gsa_street_pick($data, $lat, $lng)
{
    $best = null;
    $bestMeters = 500;
    $pano = null;
    $panoMeters = 500;
    foreach ($data as $item) {
        if (!is_array($item)) continue;
        $url = '';
        if (!empty($item['thumb_2048_url']) && is_string($item['thumb_2048_url'])) $url = $item['thumb_2048_url'];
        else if (!empty($item['thumb_1024_url']) && is_string($item['thumb_1024_url'])) $url = $item['thumb_1024_url'];
        if (strpos($url, 'https://') !== 0) continue;
        if (stripos($url, 'access_token') !== false || stripos($url, 'MLY|') !== false) continue;
        $coords = $item['geometry']['coordinates'] ?? null;
        if (!is_array($coords) || count($coords) < 2) continue;
        $meters = gsa_street_meters($lat, $lng, (float) $coords[1], (float) $coords[0]);
        if ($meters > 500) continue;
        $row = array(
            'ok' => true,
            'id' => (string) ($item['id'] ?? ''),
            'pano' => !empty($item['is_pano']),
            'compass' => isset($item['compass_angle']) ? (float) $item['compass_angle'] : null,
            'image' => $url,
            'lon' => (float) $coords[0],
            'lat' => (float) $coords[1],
        );
        if ($meters <= $bestMeters) {
            $best = $row;
            $bestMeters = $meters;
        }
        if ($row['pano'] && $meters <= $panoMeters) {
            $pano = $row;
            $panoMeters = $meters;
        }
    }
    if ($pano && $panoMeters <= $bestMeters + 120) return $pano;
    return $best;
}

function gsa_street_near()
{
    $lat = isset($_GET['lat']) ? (float) $_GET['lat'] : 999;
    $lng = isset($_GET['lng']) ? (float) $_GET['lng'] : 999;
    if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        json_out(400, array('ok' => false, 'error' => 'bad point'));
    }
    $pad = 600;
    $dlat = $pad / 111320;
    $cos = cos(deg2rad($lat));
    if ($cos < 0.2) $cos = 0.2;
    $dlon = $pad / (111320 * $cos);
    $bbox = max(-180, $lng - $dlon) . ',' . max(-90, $lat - $dlat) . ',' . min(180, $lng + $dlon) . ',' . min(90, $lat + $dlat);
    $picked = gsa_street_bbox($lat, $lng, $bbox, true);
    if (!$picked) $picked = gsa_street_bbox($lat, $lng, $bbox, false);
    if ($picked === false) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    if (!$picked) json_out(200, array('ok' => false));
    json_out(200, $picked);
}

function gsa_street_bbox($lat, $lng, $bbox, $panoOnly)
{
    $query = array(
        'access_token' => gsa_street_token(),
        'fields' => 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,compass_angle',
        'bbox' => $bbox,
        'limit' => 40,
    );
    if ($panoOnly) $query['is_pano'] = 'true';
    $raw = gsa_street_http('https://graph.mapillary.com/images?' . http_build_query($query));
    if ($raw === null) return false;
    $body = json_decode($raw, true);
    if (!is_array($body) || !isset($body['data']) || !is_array($body['data'])) return false;
    return gsa_street_pick($body['data'], $lat, $lng);
}
