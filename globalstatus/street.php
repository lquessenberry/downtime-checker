<?php
// Street photos for the bottom map button. The browser asks /api/street.
// The client secret is not in this file. Direct requests are refused by .htaccess.
//
// Mapillary (API v4) additions:
//   /api/street                 nearest photo, now also returns sequence + captured_at
//   /api/street/sequence?id=    every photo of one sequence, in capture order
//   /api/street/image?id=       one photo by id (alternate photos at the same spot)
//   /api/street/nearby?lat=&lng=&exclude=   other photos within ~40 m
//   /api/street/tile/{coverage|objects|signs}/{z}/{x}/{y}
//                               Mapillary vector tiles, decoded here to small JSON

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
            CURLOPT_TIMEOUT => 25,
            CURLOPT_USERAGENT => $ua,
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($body === false) return null;
        if ($code === 404) return '';
        if ($code < 200 || $code >= 300) return null;
        return $body;
    }
    $ctx = stream_context_create(array('http' => array(
        'timeout' => 25,
        'header' => "User-Agent: " . $ua . "\r\n",
        'ignore_errors' => true,
    )));
    $body = @file_get_contents($url, false, $ctx);
    return $body === false ? null : $body;
}

function gsa_street_graph($path, $query)
{
    $query['access_token'] = gsa_street_token();
    $raw = gsa_street_http('https://graph.mapillary.com/' . $path . '?' . http_build_query($query));
    if ($raw === null) return false;
    if ($raw === '') return null;
    $body = json_decode($raw, true);
    return is_array($body) ? $body : false;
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

function gsa_street_image_url($item)
{
    $url = '';
    if (!empty($item['thumb_2048_url']) && is_string($item['thumb_2048_url'])) $url = $item['thumb_2048_url'];
    else if (!empty($item['thumb_1024_url']) && is_string($item['thumb_1024_url'])) $url = $item['thumb_1024_url'];
    if (strpos($url, 'https://') !== 0) return '';
    if (stripos($url, 'access_token') !== false || stripos($url, 'MLY|') !== false) return '';
    return $url;
}

function gsa_street_row($item)
{
    $url = gsa_street_image_url($item);
    if ($url === '') return null;
    $geo = $item['computed_geometry']['coordinates'] ?? ($item['geometry']['coordinates'] ?? null);
    if (!is_array($geo) || count($geo) < 2) return null;
    return array(
        'ok' => true,
        'id' => (string) ($item['id'] ?? ''),
        'pano' => !empty($item['is_pano']),
        'compass' => isset($item['compass_angle']) ? (float) $item['compass_angle'] : null,
        'image' => $url,
        'lon' => (float) $geo[0],
        'lat' => (float) $geo[1],
        'sequence' => isset($item['sequence']) ? (string) $item['sequence'] : '',
        'captured_at' => isset($item['captured_at']) ? (int) $item['captured_at'] : null,
    );
}

function gsa_street_pick($data, $lat, $lng)
{
    $best = null;
    $bestMeters = 500;
    $pano = null;
    $panoMeters = 500;
    foreach ($data as $item) {
        if (!is_array($item)) continue;
        $row = gsa_street_row($item);
        if (!$row) continue;
        $meters = gsa_street_meters($lat, $lng, $row['lat'], $row['lon']);
        if ($meters > 500) continue;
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
        'fields' => 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,computed_geometry,compass_angle,sequence,captured_at',
        'bbox' => $bbox,
        'limit' => 40,
    );
    if ($panoOnly) $query['is_pano'] = 'true';
    $body = gsa_street_graph('images', $query);
    if ($body === false) return false;
    if (!is_array($body) || !isset($body['data']) || !is_array($body['data'])) return false;
    return gsa_street_pick($body['data'], $lat, $lng);
}

function gsa_street_id_param($name = 'id')
{
    $id = isset($_GET[$name]) ? (string) $_GET[$name] : '';
    return preg_match('/^[0-9]{1,24}$/', $id) ? $id : '';
}

// Every photo of one sequence, sorted by capture time so forward/back follow the road.
function gsa_street_sequence()
{
    $id = gsa_street_id_param();
    if ($id === '') json_out(400, array('ok' => false, 'error' => 'bad id'));
    $fields = 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,computed_geometry,compass_angle,sequence,captured_at';
    $img = gsa_street_graph($id, array('fields' => 'id,sequence'));
    if ($img === false) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    $seq = is_array($img) && isset($img['sequence']) ? (string) $img['sequence'] : '';
    if ($seq === '' || !preg_match('/^[A-Za-z0-9_-]{1,64}$/', $seq)) json_out(200, array('ok' => true, 'sequence' => '', 'images' => array()));
    $list = gsa_street_graph('image_ids', array('sequence_id' => $seq));
    if (!is_array($list) || !isset($list['data']) || !is_array($list['data'])) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    $ids = array();
    foreach ($list['data'] as $row) {
        if (isset($row['id']) && preg_match('/^[0-9]{1,24}$/', (string) $row['id'])) $ids[] = (string) $row['id'];
    }
    $ids = array_slice(array_values(array_unique($ids)), 0, 1500);
    $rows = array();
    foreach (array_chunk($ids, 50) as $chunk) {
        $det = gsa_street_graph('', array('ids' => implode(',', $chunk), 'fields' => $fields));
        if (!is_array($det)) continue;
        foreach ($det as $key => $item) {
            if (!is_array($item) || !isset($item['id'])) continue;
            $row = gsa_street_row($item);
            if ($row) $rows[] = $row;
        }
    }
    usort($rows, function ($a, $b) {
        $c = ($a['captured_at'] ?? 0) <=> ($b['captured_at'] ?? 0);
        return $c !== 0 ? $c : strcmp($a['id'], $b['id']);
    });
    json_out(200, array('ok' => true, 'sequence' => $seq, 'images' => $rows));
}

function gsa_street_image()
{
    $id = gsa_street_id_param();
    if ($id === '') json_out(400, array('ok' => false, 'error' => 'bad id'));
    $item = gsa_street_graph($id, array('fields' => 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,computed_geometry,compass_angle,sequence,captured_at'));
    if ($item === false) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    $row = is_array($item) ? gsa_street_row($item) : null;
    if (!$row) json_out(200, array('ok' => false));
    json_out(200, $row);
}

// Other photos taken near the same spot (other sequences, other dates, other directions).
function gsa_street_nearby()
{
    $lat = isset($_GET['lat']) ? (float) $_GET['lat'] : 999;
    $lng = isset($_GET['lng']) ? (float) $_GET['lng'] : 999;
    if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        json_out(400, array('ok' => false, 'error' => 'bad point'));
    }
    $exclude = gsa_street_id_param('exclude');
    $pad = 45;
    $dlat = $pad / 111320;
    $cos = cos(deg2rad($lat));
    if ($cos < 0.2) $cos = 0.2;
    $dlon = $pad / (111320 * $cos);
    $bbox = ($lng - $dlon) . ',' . ($lat - $dlat) . ',' . ($lng + $dlon) . ',' . ($lat + $dlat);
    $body = gsa_street_graph('images', array(
        'fields' => 'id,is_pano,thumb_2048_url,thumb_1024_url,geometry,computed_geometry,compass_angle,sequence,captured_at',
        'bbox' => $bbox,
        'limit' => 100,
    ));
    if (!is_array($body) || !isset($body['data']) || !is_array($body['data'])) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    $rows = array();
    foreach ($body['data'] as $item) {
        if (!is_array($item)) continue;
        $row = gsa_street_row($item);
        if (!$row || $row['id'] === $exclude) continue;
        $row['meters'] = round(gsa_street_meters($lat, $lng, $row['lat'], $row['lon']), 1);
        if ($row['meters'] > $pad) continue;
        $rows[] = $row;
    }
    usort($rows, function ($a, $b) { return $a['meters'] <=> $b['meters']; });
    json_out(200, array('ok' => true, 'images' => array_slice($rows, 0, 60)));
}

// ---------------------------------------------------------------- vector tiles

function gsa_mvt_varint($buf, &$pos, $end)
{
    $result = 0;
    $shift = 0;
    while ($pos < $end) {
        $b = ord($buf[$pos++]);
        if ($shift < 63) $result |= ($b & 0x7f) << $shift;
        if (($b & 0x80) === 0) return $result;
        $shift += 7;
        if ($shift > 70) break;
    }
    return $result;
}

// Returns list of [wireType, value]. Length-delimited values are [start, length].
function gsa_mvt_fields($buf, $start, $len)
{
    $pos = $start;
    $end = $start + $len;
    $out = array();
    while ($pos < $end) {
        $key = gsa_mvt_varint($buf, $pos, $end);
        $field = $key >> 3;
        $wire = $key & 7;
        if ($wire === 0) {
            $out[] = array($field, 0, gsa_mvt_varint($buf, $pos, $end));
        } else if ($wire === 2) {
            $l = gsa_mvt_varint($buf, $pos, $end);
            $out[] = array($field, 2, array($pos, $l));
            $pos += $l;
        } else if ($wire === 5) {
            $out[] = array($field, 5, substr($buf, $pos, 4));
            $pos += 4;
        } else if ($wire === 1) {
            $out[] = array($field, 1, substr($buf, $pos, 8));
            $pos += 8;
        } else {
            break;
        }
    }
    return $out;
}

function gsa_mvt_packed($buf, $range)
{
    $pos = $range[0];
    $end = $range[0] + $range[1];
    $out = array();
    while ($pos < $end) $out[] = gsa_mvt_varint($buf, $pos, $end);
    return $out;
}

function gsa_mvt_zigzag($n)
{
    return ($n >> 1) ^ (-($n & 1));
}

function gsa_mvt_value($buf, $range)
{
    foreach (gsa_mvt_fields($buf, $range[0], $range[1]) as $f) {
        if ($f[0] === 1 && $f[1] === 2) return substr($buf, $f[2][0], $f[2][1]);
        if ($f[0] === 2 && $f[1] === 5) return unpack('g', $f[2])[1];
        if ($f[0] === 3 && $f[1] === 1) return unpack('e', $f[2])[1];
        if ($f[0] === 4 || $f[0] === 5) return $f[2];
        if ($f[0] === 6) return gsa_mvt_zigzag($f[2]);
        if ($f[0] === 7) return (bool) $f[2];
    }
    return null;
}

function gsa_mvt_lon($z, $x, $px, $extent)
{
    return (($x + $px / $extent) / (1 << $z)) * 360.0 - 180.0;
}

function gsa_mvt_lat($z, $y, $py, $extent)
{
    $n = M_PI - 2.0 * M_PI * ($y + $py / $extent) / (1 << $z);
    return 180.0 / M_PI * atan(sinh($n));
}

// Decode the wanted layer of a tile. $want maps feature "value" (or null = all) to a short type code.
function gsa_mvt_extract($buf, $layerName, $geomKind, $want, $z, $x, $y)
{
    $out = array();
    foreach (gsa_mvt_fields($buf, 0, strlen($buf)) as $tf) {
        if ($tf[0] !== 3 || $tf[1] !== 2) continue;
        $fields = gsa_mvt_fields($buf, $tf[2][0], $tf[2][1]);
        $name = '';
        foreach ($fields as $f) if ($f[0] === 1 && $f[1] === 2) $name = substr($buf, $f[2][0], $f[2][1]);
        if ($name !== $layerName) continue;
        $extent = 4096;
        $keys = array();
        $values = array();
        foreach ($fields as $f) {
            if ($f[0] === 5 && $f[1] === 0) $extent = max(1, (int) $f[2]);
            if ($f[0] === 3 && $f[1] === 2) $keys[] = substr($buf, $f[2][0], $f[2][1]);
            if ($f[0] === 4 && $f[1] === 2) $values[] = gsa_mvt_value($buf, $f[2]);
        }
        foreach ($fields as $f) {
            if ($f[0] !== 2 || $f[1] !== 2) continue;
            $props = array();
            $geom = array();
            $type = 0;
            foreach (gsa_mvt_fields($buf, $f[2][0], $f[2][1]) as $ff) {
                if ($ff[0] === 2) {
                    $tags = $ff[1] === 2 ? gsa_mvt_packed($buf, $ff[2]) : array($ff[2]);
                    for ($i = 0; $i + 1 < count($tags); $i += 2) {
                        $k = $keys[$tags[$i]] ?? null;
                        if ($k !== null) $props[$k] = $values[$tags[$i + 1]] ?? null;
                    }
                } else if ($ff[0] === 3 && $ff[1] === 0) {
                    $type = $ff[2];
                } else if ($ff[0] === 4) {
                    $geom = $ff[1] === 2 ? gsa_mvt_packed($buf, $ff[2]) : array($ff[2]);
                }
            }
            $value = isset($props['value']) ? (string) $props['value'] : '';
            $code = null;
            if ($want === null) $code = '';
            else if (isset($want[$value])) $code = $want[$value];
            else {
                foreach ($want as $prefix => $c) {
                    if (substr($prefix, -1) === '*' && strpos($value, substr($prefix, 0, -1)) === 0) { $code = $c; break; }
                }
            }
            if ($code === null) continue;
            $cx = 0;
            $cy = 0;
            $i = 0;
            $n = count($geom);
            if ($geomKind === 'point' && $type === 1) {
                while ($i < $n) {
                    $cmd = $geom[$i] & 7;
                    $count = $geom[$i] >> 3;
                    $i++;
                    for ($c = 0; $c < $count && $i + 1 < $n; $c++) {
                        $cx += gsa_mvt_zigzag($geom[$i++]);
                        $cy += gsa_mvt_zigzag($geom[$i++]);
                        if ($cmd === 1) {
                            $row = array(round(gsa_mvt_lon($z, $x, $cx, $extent), 6), round(gsa_mvt_lat($z, $y, $cy, $extent), 6), $code);
                            if ($code === 'sign' || $code === 'rail') $row[] = $value;
                            if (isset($props['last_seen_at'])) $row[] = (int) $props['last_seen_at'];
                            $out[] = $row;
                        }
                    }
                }
            } else if ($geomKind === 'line' && $type === 2) {
                $line = array();
                while ($i < $n) {
                    $cmd = $geom[$i] & 7;
                    $count = $geom[$i] >> 3;
                    $i++;
                    if ($cmd === 1) {
                        if (count($line) > 1) $out[] = $line;
                        $line = array();
                    }
                    for ($c = 0; $c < $count && $i + 1 < $n; $c++) {
                        $cx += gsa_mvt_zigzag($geom[$i++]);
                        $cy += gsa_mvt_zigzag($geom[$i++]);
                        if ($cmd === 1 || $cmd === 2) {
                            $line[] = round(gsa_mvt_lon($z, $x, $cx, $extent), 6);
                            $line[] = round(gsa_mvt_lat($z, $y, $cy, $extent), 6);
                        }
                    }
                }
                if (count($line) > 1) $out[] = $line;
            }
        }
    }
    return $out;
}

function gsa_street_tile($kind, $z, $x, $y)
{
    $sets = array(
        // Coverage lines exist from low zooms; z14 also has image points, which we skip.
        'coverage' => array('src' => 'mly1_public', 'layer' => 'sequence', 'geom' => 'line', 'min' => 6, 'max' => 14, 'want' => null),
        'objects' => array('src' => 'mly_map_feature_point', 'layer' => 'point', 'geom' => 'point', 'min' => 14, 'max' => 14, 'want' => array(
            'object--cctv-camera' => 'camera',
            'object--support--utility-pole' => 'pole',
            'object--street-light' => 'light',
            'object--fire-hydrant' => 'hydrant',
            'object--traffic-light*' => 'signal',
        )),
        'signs' => array('src' => 'mly_map_feature_traffic_sign', 'layer' => 'traffic_sign', 'geom' => 'point', 'min' => 14, 'max' => 14, 'want' => array(
            'warning--railroad-crossing*' => 'rail',
            'warning--railroad-crossing-with-barriers*' => 'rail',
            'warning--railroad-intersection*' => 'rail',
            '*' => 'sign',
        )),
    );
    if (!isset($sets[$kind])) json_out(404, array('ok' => false, 'error' => 'bad tile'));
    $set = $sets[$kind];
    $z = (int) $z; $x = (int) $x; $y = (int) $y;
    $n = 1 << max(0, $z);
    if ($z < $set['min'] || $z > $set['max'] || $x < 0 || $y < 0 || $x >= $n || $y >= $n) json_out(400, array('ok' => false, 'error' => 'bad tile'));

    $dir = rtrim(sys_get_temp_dir(), '/') . '/gsa-mly-tiles';
    $cache = $dir . '/' . $kind . '-' . $z . '-' . $x . '-' . $y . '.json';
    if (is_file($cache) && filemtime($cache) > time() - 3 * 86400) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: public, max-age=86400');
        readfile($cache);
        exit;
    }
    $url = 'https://tiles.mapillary.com/maps/vtp/' . $set['src'] . '/2/' . $z . '/' . $x . '/' . $y . '?access_token=' . rawurlencode(gsa_street_token());
    $raw = gsa_street_http($url);
    if ($raw === null) json_out(502, array('ok' => false, 'error' => 'unavailable'));
    if ($raw !== '' && substr($raw, 0, 2) === "\x1f\x8b") {
        $inflated = @gzdecode($raw);
        if ($inflated !== false) $raw = $inflated;
    }
    @ini_set('memory_limit', '512M');
    $items = $raw === '' ? array() : gsa_mvt_extract($raw, $set['layer'], $set['geom'], $set['want'], $z, $x, $y);
    $json = json_encode(array('ok' => true, 'kind' => $kind, 'z' => $z, 'x' => $x, 'y' => $y, $set['geom'] === 'line' ? 'lines' : 'points' => $items));
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    if ($json !== false) @file_put_contents($cache, $json, LOCK_EX);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=86400');
    echo $json;
    exit;
}

function gsa_street_routes($path)
{
    if ($path === '/api/street/sequence') gsa_street_sequence();
    if ($path === '/api/street/image') gsa_street_image();
    if ($path === '/api/street/nearby') gsa_street_nearby();
    if (preg_match('#^/api/street/tile/([a-z]+)/([0-9]{1,2})/([0-9]{1,7})/([0-9]{1,7})$#', $path, $m)) {
        gsa_street_tile($m[1], $m[2], $m[3], $m[4]);
    }
    json_out(404, array('ok' => false, 'error' => 'not found'));
}
