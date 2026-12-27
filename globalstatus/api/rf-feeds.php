<?php
// Global Status / SDR Mesh — Live RF Feeds & Terrain Elevation API (GS-248)
//
// Actions:
//   ?action=hf_spots          Live HF digital/CW propagation spots (WSPR.live + DXSummit + POTA)
//   ?action=repeaters         Real amateur radio repeaters near lat/lon (Hearham Directory)
//   ?action=elevation_profile Terrain-aware RF Line-of-Sight / Fresnel profile (Open-Meteo Elevation)
//
// Cached on disk in sys_get_temp_dir()/gsa-rf-feeds (atomic rename) with graceful upstream error handling.
// Never fabricates spots, repeaters, or elevation data.

declare(strict_types=1);

function gsa_rf_cache_dir(): string
{
    $dir = rtrim(sys_get_temp_dir(), '/\\') . '/gsa-rf-feeds';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!is_dir($dir) || !is_writable($dir)) {
        $fallback = dirname(__DIR__) . '/data/rf-feeds';
        if (!is_dir($fallback)) {
            @mkdir($fallback, 0755, true);
        }
        return $fallback;
    }
    return $dir;
}

function gsa_rf_cache_get(string $key, int $ttlSec): ?string
{
    $file = gsa_rf_cache_dir() . '/' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $key) . '.json';
    if (!is_file($file)) {
        return null;
    }
    $age = time() - (int) @filemtime($file);
    if ($age > $ttlSec) {
        return null;
    }
    $raw = @file_get_contents($file);
    return ($raw !== false && $raw !== '') ? $raw : null;
}

function gsa_rf_cache_set(string $key, string $data): void
{
    $dir = gsa_rf_cache_dir();
    $file = $dir . '/' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $key) . '.json';
    $tmp = $file . '.' . getmypid() . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, $data) !== false) {
        @rename($tmp, $file);
    } else {
        @unlink($tmp);
    }
}

function gsa_rf_http_get(string $url, int $timeoutSec = 10): array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_CONNECTTIMEOUT => min(5, $timeoutSec),
            CURLOPT_TIMEOUT => $timeoutSec,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'GlobalStatusSDR/1.0 (+https://sdr-mesh.app)',
            CURLOPT_HTTPHEADER => ['Accept: application/json, text/plain, */*'],
        ]);
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        return ['ok' => ($body !== false && $code >= 200 && $code < 300), 'status' => $code, 'body' => is_string($body) ? $body : '', 'error' => $err];
    }
    $ctx = stream_context_create([
        'http' => [
            'timeout' => $timeoutSec,
            'header' => "User-Agent: GlobalStatusSDR/1.0 (+https://sdr-mesh.app)\r\nAccept: application/json\r\n",
        ],
    ]);
    $body = @file_get_contents($url, false, $ctx);
    return ['ok' => ($body !== false), 'status' => $body !== false ? 200 : 0, 'body' => is_string($body) ? $body : '', 'error' => $body === false ? 'fetch failed' : ''];
}

function gsa_rf_http_multi(array $urls, int $timeoutSec = 10): array
{
    if (!function_exists('curl_multi_init')) {
        $out = [];
        foreach ($urls as $k => $u) {
            $out[$k] = gsa_rf_http_get($u, $timeoutSec);
        }
        return $out;
    }
    $mh = curl_multi_init();
    $handles = [];
    foreach ($urls as $k => $u) {
        $ch = curl_init($u);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_CONNECTTIMEOUT => min(5, $timeoutSec),
            CURLOPT_TIMEOUT => $timeoutSec,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'GlobalStatusSDR/1.0 (+https://sdr-mesh.app)',
            CURLOPT_HTTPHEADER => ['Accept: application/json, text/plain, */*'],
        ]);
        curl_multi_add_handle($mh, $ch);
        $handles[$k] = $ch;
    }
    $running = null;
    do {
        $status = curl_multi_exec($mh, $running);
        if ($running) {
            curl_multi_select($mh, 0.25);
        }
    } while ($running && $status === CURLM_OK);

    $out = [];
    foreach ($handles as $k => $ch) {
        $body = curl_multi_getcontent($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        $out[$k] = ['ok' => (is_string($body) && $body !== '' && $code >= 200 && $code < 300), 'status' => $code, 'body' => is_string($body) ? $body : '', 'error' => $err];
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    curl_multi_close($mh);
    return $out;
}

function gsa_rf_haversine_km(float $lat1, float $lon1, float $lat2, float $lon2): float
{
    $r = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLon = deg2rad($lon2 - $lon1);
    $a = sin($dLat / 2.0) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2.0) ** 2;
    return 2.0 * $r * asin(min(1.0, sqrt($a)));
}

function gsa_rf_dest_point(float $latDeg, float $lonDeg, float $bearingDeg, float $distKm): array
{
    $r = 6371.0;
    $d = $distKm / $r;
    $brng = deg2rad($bearingDeg);
    $lat1 = deg2rad($latDeg);
    $lon1 = deg2rad($lonDeg);
    $lat2 = asin(sin($lat1) * cos($d) + cos($lat1) * sin($d) * cos($brng));
    $lon2 = $lon1 + atan2(sin($brng) * sin($d) * cos($lat1), cos($d) - sin($lat1) * sin($lat2));
    $lon2Deg = fmod(rad2deg($lon2) + 540.0, 360.0) - 180.0;
    return [round(rad2deg($lat2), 5), round($lon2Deg, 5)];
}

function gsa_rf_band_from_khz(float $khz): string
{
    if ($khz >= 1800 && $khz <= 2000) return '160m';
    if ($khz >= 3500 && $khz <= 4000) return '80m';
    if ($khz >= 5250 && $khz <= 5450) return '60m';
    if ($khz >= 7000 && $khz <= 7300) return '40m';
    if ($khz >= 10100 && $khz <= 10150) return '30m';
    if ($khz >= 14000 && $khz <= 14350) return '20m';
    if ($khz >= 18068 && $khz <= 18168) return '17m';
    if ($khz >= 21000 && $khz <= 21450) return '15m';
    if ($khz >= 24890 && $khz <= 24990) return '12m';
    if ($khz >= 28000 && $khz <= 29700) return '10m';
    if ($khz >= 50000 && $khz <= 54000) return '6m';
    if ($khz >= 144000 && $khz <= 148000) return '2m';
    if ($khz >= 219000 && $khz <= 225000) return '1.25m';
    if ($khz >= 420000 && $khz <= 450000) return '70cm';
    if ($khz >= 902000 && $khz <= 928000) return '33cm';
    if ($khz >= 1240000 && $khz <= 1300000) return '23cm';
    return 'HF';
}

function gsa_rf_infer_hf_mode(float $khz, string $info): string
{
    $u = strtoupper($info);
    if (strpos($u, 'WSPR') !== false) return 'WSPR';
    if (strpos($u, 'JS8') !== false) return 'JS8';
    if (strpos($u, 'FT4') !== false) return 'FT4';
    if (strpos($u, 'FT8') !== false) return 'FT8';
    if (strpos($u, 'RTTY') !== false) return 'RTTY';
    if (strpos($u, 'PSK') !== false) return 'PSK';
    if (preg_match('/\bCW\b/', $u)) return 'CW';
    // Standard FT8 calling frequencies (kHz)
    $ft8 = [1840, 3573, 5357, 7074, 10136, 14074, 18100, 21074, 24915, 28074, 50313];
    foreach ($ft8 as $f) {
        if (abs($khz - $f) <= 4.0) return 'FT8';
    }
    $js8 = [3578, 7078, 10130, 14078, 18104, 21078, 28078];
    foreach ($js8 as $f) {
        if (abs($khz - $f) <= 2.0) return 'JS8';
    }
    // CW sub-bands
    if (($khz >= 1800 && $khz <= 1838) || ($khz >= 3500 && $khz <= 3570) ||
        ($khz >= 7000 && $khz <= 7065) || ($khz >= 10100 && $khz <= 10130) ||
        ($khz >= 14000 && $khz <= 14068) || ($khz >= 18068 && $khz <= 18095) ||
        ($khz >= 21000 && $khz <= 21068) || ($khz >= 24890 && $khz <= 24912) ||
        ($khz >= 28000 && $khz <= 28068)) {
        return 'CW';
    }
    return 'SSB';
}

function gsa_rf_valid_coord($lat, $lon): bool
{
    if (!is_numeric($lat) || !is_numeric($lon)) return false;
    $la = (float) $lat;
    $lo = (float) $lon;
    if (abs($la) < 0.001 && abs($lo) < 0.001) return false;
    return ($la >= -90.0 && $la <= 90.0 && $lo >= -180.0 && $lo <= 180.0);
}

function gsa_rf_handle_hf_spots(): array
{
    $modeFilter = strtoupper(trim((string) ($_GET['mode'] ?? 'ALL')));
    $bandFilter = strtolower(trim((string) ($_GET['band'] ?? 'all')));
    $limit = max(20, min(400, (int) ($_GET['limit'] ?? 240)));

    $cacheKey = 'hf_spots_v1';
    $cached = gsa_rf_cache_get($cacheKey, 75);
    $bundle = null;
    if ($cached !== null) {
        $dec = json_decode($cached, true);
        if (is_array($dec) && isset($dec['spots'])) {
            $bundle = $dec;
        }
    }

    if ($bundle === null) {
        $wsprSql = "SELECT time, band, tx_sign, tx_loc, tx_lat, tx_lon, rx_sign, rx_loc, rx_lat, rx_lon, frequency, snr, distance FROM wspr.rx WHERE time > subtractMinutes(now(), 15) AND tx_lat != 0 AND rx_lat != 0 AND distance > 25 ORDER BY time DESC LIMIT 160 FORMAT JSON";
        $urls = [
            'wspr' => 'https://db1.wspr.live/?query=' . rawurlencode($wsprSql),
            'dxsummit' => 'https://www.dxsummit.fi/api/v1/spots?limit=120',
            'pota' => 'https://api.pota.app/spot/activator',
        ];
        $res = gsa_rf_http_multi($urls, 9);
        $spots = [];
        $sources = ['wspr' => 0, 'dxsummit' => 0, 'pota' => 0];
        $warnings = [];
        $seen = [];

        // 1. WSPR.live
        if (!empty($res['wspr']['ok'])) {
            $j = json_decode($res['wspr']['body'], true);
            $rows = is_array($j['data'] ?? null) ? $j['data'] : [];
            foreach ($rows as $row) {
                $txLat = (float) ($row['tx_lat'] ?? 0);
                $txLon = (float) ($row['tx_lon'] ?? 0);
                $rxLat = (float) ($row['rx_lat'] ?? 0);
                $rxLon = (float) ($row['rx_lon'] ?? 0);
                if (!gsa_rf_valid_coord($txLat, $txLon) || !gsa_rf_valid_coord($rxLat, $rxLon)) continue;
                $freqHz = (float) ($row['frequency'] ?? 0);
                $freqKhz = $freqHz > 100000 ? round($freqHz / 1000.0, 2) : round($freqHz, 2);
                if ($freqKhz < 100 || $freqKhz > 60000) continue;
                $txCall = trim((string) ($row['tx_sign'] ?? ''));
                $rxCall = trim((string) ($row['rx_sign'] ?? ''));
                $dedup = 'W:' . $txCall . ':' . $rxCall . ':' . round($freqKhz);
                if (isset($seen[$dedup])) continue;
                $seen[$dedup] = true;
                $band = gsa_rf_band_from_khz($freqKhz);
                $distKm = isset($row['distance']) && is_numeric($row['distance'])
                    ? (int) round((float) $row['distance'])
                    : (int) round(gsa_rf_haversine_km($txLat, $txLon, $rxLat, $rxLon));
                $spots[] = [
                    'id' => 'wspr_' . count($spots),
                    'source' => 'WSPR.live',
                    'mode' => 'WSPR',
                    'band' => $band,
                    'freqKhz' => $freqKhz,
                    'txCall' => $txCall,
                    'txGrid' => trim((string) ($row['tx_loc'] ?? '')),
                    'txLat' => round($txLat, 4),
                    'txLon' => round($txLon, 4),
                    'rxCall' => $rxCall,
                    'rxGrid' => trim((string) ($row['rx_loc'] ?? '')),
                    'rxLat' => round($rxLat, 4),
                    'rxLon' => round($rxLon, 4),
                    'snr' => isset($row['snr']) ? (int) $row['snr'] : null,
                    'distKm' => $distKm,
                    'info' => 'WSPR beacon report',
                    'time' => trim((string) ($row['time'] ?? '')),
                ];
                $sources['wspr']++;
                if ($sources['wspr'] >= 130) break;
            }
        } else {
            $warnings[] = 'WSPR.live unavailable';
        }

        // 2. DXSummit (note: DXSummit API uses positive = West longitude, so negate longitudes)
        if (!empty($res['dxsummit']['ok'])) {
            $rows = json_decode($res['dxsummit']['body'], true);
            if (is_array($rows)) {
                foreach ($rows as $row) {
                    $freqKhz = (float) ($row['frequency'] ?? 0);
                    if ($freqKhz < 1800 || $freqKhz > 54000) continue;
                    $txLat = $row['dx_latitude'] ?? null;
                    $txLonRaw = $row['dx_longitude'] ?? null;
                    $rxLat = $row['de_latitude'] ?? null;
                    $rxLonRaw = $row['de_longitude'] ?? null;
                    if (!is_numeric($txLat) || !is_numeric($txLonRaw) || !is_numeric($rxLat) || !is_numeric($rxLonRaw)) continue;
                    $txLatF = (float) $txLat;
                    $txLonF = -(float) $txLonRaw;
                    $rxLatF = (float) $rxLat;
                    $rxLonF = -(float) $rxLonRaw;
                    if (!gsa_rf_valid_coord($txLatF, $txLonF) || !gsa_rf_valid_coord($rxLatF, $rxLonF)) continue;
                    $info = trim((string) ($row['info'] ?? ''));
                    $mode = gsa_rf_infer_hf_mode($freqKhz, $info);
                    if (!in_array($mode, ['FT8', 'FT4', 'CW', 'JS8', 'WSPR', 'RTTY', 'PSK'], true)) continue;
                    $txCall = trim((string) ($row['dx_call'] ?? ''));
                    $rxCall = preg_replace('/-@$/', '', trim((string) ($row['de_call'] ?? '')));
                    $dedup = 'D:' . $txCall . ':' . $rxCall . ':' . round($freqKhz);
                    if (isset($seen[$dedup])) continue;
                    $seen[$dedup] = true;
                    $snr = null;
                    if (preg_match('/([+-]?\d{1,2})\s*dB/i', $info, $m)) {
                        $snr = (int) $m[1];
                    }
                    $distKm = (int) round(gsa_rf_haversine_km($txLatF, $txLonF, $rxLatF, $rxLonF));
                    $spots[] = [
                        'id' => 'dx_' . count($spots),
                        'source' => 'DXSummit',
                        'mode' => $mode,
                        'band' => gsa_rf_band_from_khz($freqKhz),
                        'freqKhz' => round($freqKhz, 2),
                        'txCall' => $txCall,
                        'txGrid' => '',
                        'txLat' => round($txLatF, 4),
                        'txLon' => round($txLonF, 4),
                        'rxCall' => $rxCall,
                        'rxGrid' => '',
                        'rxLat' => round($rxLatF, 4),
                        'rxLon' => round($rxLonF, 4),
                        'snr' => $snr,
                        'distKm' => $distKm,
                        'info' => $info !== '' ? $info : ($row['dx_country'] ?? ''),
                        'time' => trim((string) ($row['time'] ?? '')),
                    ];
                    $sources['dxsummit']++;
                    if ($sources['dxsummit'] >= 90) break;
                }
            }
        } else {
            $warnings[] = 'DXSummit unavailable';
        }

        // 3. POTA Activator spots (FT8, CW, JS8)
        if (!empty($res['pota']['ok'])) {
            $rows = json_decode($res['pota']['body'], true);
            if (is_array($rows)) {
                foreach ($rows as $row) {
                    $freqKhz = (float) ($row['frequency'] ?? 0);
                    if ($freqKhz < 1800 || $freqKhz > 54000) continue;
                    $lat = $row['latitude'] ?? null;
                    $lon = $row['longitude'] ?? null;
                    if (!gsa_rf_valid_coord($lat, $lon)) continue;
                    $mode = strtoupper(trim((string) ($row['mode'] ?? '')));
                    if ($mode === '') $mode = gsa_rf_infer_hf_mode($freqKhz, (string) ($row['comments'] ?? ''));
                    if (!in_array($mode, ['FT8', 'FT4', 'CW', 'JS8', 'WSPR', 'RTTY', 'PSK'], true)) continue;
                    $txCall = trim((string) ($row['activator'] ?? ''));
                    $dedup = 'P:' . $txCall . ':' . round($freqKhz);
                    if (isset($seen[$dedup])) continue;
                    $seen[$dedup] = true;
                    $spots[] = [
                        'id' => 'pota_' . count($spots),
                        'source' => 'POTA/' . trim((string) ($row['source'] ?? 'Spot')),
                        'mode' => $mode,
                        'band' => gsa_rf_band_from_khz($freqKhz),
                        'freqKhz' => round($freqKhz, 2),
                        'txCall' => $txCall,
                        'txGrid' => trim((string) ($row['grid6'] ?? $row['grid4'] ?? '')),
                        'txLat' => round((float) $lat, 4),
                        'txLon' => round((float) $lon, 4),
                        'rxCall' => trim((string) ($row['spotter'] ?? '')),
                        'rxGrid' => '',
                        'rxLat' => null,
                        'rxLon' => null,
                        'snr' => null,
                        'distKm' => null,
                        'info' => trim((string) (($row['reference'] ?? '') . ' ' . ($row['name'] ?? '') . ' ' . ($row['comments'] ?? ''))),
                        'time' => trim((string) ($row['spotTime'] ?? '')),
                    ];
                    $sources['pota']++;
                    if ($sources['pota'] >= 60) break;
                }
            }
        } else {
            $warnings[] = 'POTA spots unavailable';
        }

        $bundle = [
            'ok' => true,
            'updatedAt' => gmdate('Y-m-d\TH:i:s\Z'),
            'sources' => $sources,
            'warnings' => $warnings,
            'spots' => $spots,
        ];
        if (count($spots) > 0) {
            gsa_rf_cache_set($cacheKey, json_encode($bundle));
        }
    }

    $filtered = [];
    foreach ($bundle['spots'] as $s) {
        if ($modeFilter !== '' && $modeFilter !== 'ALL') {
            $m = strtoupper((string) ($s['mode'] ?? ''));
            if ($modeFilter === 'FT8' && !in_array($m, ['FT8', 'FT4', 'JS8'], true)) continue;
            elseif ($modeFilter !== 'FT8' && $m !== $modeFilter) continue;
        }
        if ($bandFilter !== '' && $bandFilter !== 'all') {
            if (strtolower((string) ($s['band'] ?? '')) !== $bandFilter) continue;
        }
        $filtered[] = $s;
        if (count($filtered) >= $limit) break;
    }

    return [
        'ok' => true,
        'updatedAt' => $bundle['updatedAt'] ?? gmdate('Y-m-d\TH:i:s\Z'),
        'sources' => $bundle['sources'] ?? [],
        'warnings' => $bundle['warnings'] ?? [],
        'total' => count($bundle['spots']),
        'count' => count($filtered),
        'spots' => $filtered,
    ];
}

function gsa_rf_handle_repeaters(): array
{
    $lat = isset($_GET['lat']) && is_numeric($_GET['lat']) ? (float) $_GET['lat'] : 35.8423;
    $lon = isset($_GET['lon']) && is_numeric($_GET['lon']) ? (float) $_GET['lon'] : -90.7043;
    $lat = max(-85.0, min(85.0, $lat));
    $lon = max(-180.0, min(180.0, $lon));
    $radiusKm = max(10.0, min(400.0, (float) ($_GET['radius_km'] ?? 150.0)));
    $limit = max(20, min(300, (int) ($_GET['limit'] ?? 160)));
    $bandFilter = strtolower(trim((string) ($_GET['band'] ?? 'all')));
    $modeFilter = strtoupper(trim((string) ($_GET['mode'] ?? 'ALL')));

    $cacheKey = 'hearham_repeaters_v1';
    $raw = gsa_rf_cache_get($cacheKey, 43200); // 12-hour cache for directory
    $staleFallback = false;

    if ($raw === null) {
        $resp = gsa_rf_http_get('https://hearham.com/api/repeaters/v1', 15);
        if ($resp['ok'] && strlen($resp['body']) > 1000) {
            $raw = $resp['body'];
            gsa_rf_cache_set($cacheKey, $raw);
        } else {
            // Try stale cache if upstream temporarily failed
            $file = gsa_rf_cache_dir() . '/' . $cacheKey . '.json';
            if (is_file($file)) {
                $raw = @file_get_contents($file) ?: null;
                $staleFallback = true;
            }
        }
    }

    if ($raw === null) {
        return [
            'ok' => false,
            'error' => 'Repeater directory upstream temporarily unavailable',
            'center' => ['lat' => $lat, 'lon' => $lon],
            'repeaters' => [],
        ];
    }

    $all = json_decode($raw, true);
    if (!is_array($all)) {
        return ['ok' => false, 'error' => 'Invalid repeater directory payload', 'repeaters' => []];
    }

    // Fast bounding-box prefilter before Haversine
    $dLat = $radiusKm / 111.0;
    $dLon = $radiusKm / max(15.0, 111.0 * cos(deg2rad($lat)));
    $minLat = $lat - $dLat;
    $maxLat = $lat + $dLat;
    $minLon = $lon - $dLon;
    $maxLon = $lon + $dLon;

    $matches = [];
    foreach ($all as $r) {
        if (!is_array($r)) continue;
        $rLat = isset($r['latitude']) ? (float) $r['latitude'] : 0.0;
        $rLon = isset($r['longitude']) ? (float) $r['longitude'] : 0.0;
        if ($rLat < $minLat || $rLat > $maxLat || $rLon < $minLon || $rLon > $maxLon) continue;
        if (!gsa_rf_valid_coord($rLat, $rLon)) continue;
        $freqHz = isset($r['frequency']) ? (int) $r['frequency'] : 0;
        if ($freqHz < 28000000 || $freqHz > 1300000000) continue;
        $dist = gsa_rf_haversine_km($lat, $lon, $rLat, $rLon);
        if ($dist > $radiusKm) continue;

        $band = gsa_rf_band_from_khz($freqHz / 1000.0);
        if ($bandFilter !== '' && $bandFilter !== 'all' && strtolower($band) !== $bandFilter) continue;

        $mode = strtoupper(trim((string) ($r['mode'] ?? 'FM')));
        if ($mode === '') $mode = 'FM';
        if ($modeFilter !== '' && $modeFilter !== 'ALL' && strpos($mode, $modeFilter) === false) continue;

        $offsetHz = isset($r['offset']) ? (int) $r['offset'] : 0;
        $matches[] = [
            'id' => (int) ($r['id'] ?? 0),
            'callsign' => trim((string) ($r['callsign'] ?? 'REPEATER')),
            'freqHz' => $freqHz,
            'freqMhz' => round($freqHz / 1000000.0, 4),
            'offsetHz' => $offsetHz,
            'offsetMhz' => round($offsetHz / 1000000.0, 3),
            'tone' => trim((string) ($r['encode'] ?? '')),
            'decodeTone' => trim((string) ($r['decode'] ?? '')),
            'mode' => $mode,
            'band' => $band,
            'city' => trim((string) ($r['city'] ?? '')),
            'group' => trim((string) ($r['group'] ?? '')),
            'description' => substr(trim((string) ($r['description'] ?? '')), 0, 220),
            'operational' => !isset($r['operational']) || (int) $r['operational'] !== 0,
            'lat' => round($rLat, 5),
            'lon' => round($rLon, 5),
            'distKm' => round($dist, 1),
        ];
    }

    usort($matches, static fn(array $a, array $b): int => $a['distKm'] <=> $b['distKm']);
    $totalInRadius = count($matches);
    if ($totalInRadius > $limit) {
        $matches = array_slice($matches, 0, $limit);
    }

    return [
        'ok' => true,
        'source' => 'Hearham Repeater Directory',
        'stale' => $staleFallback,
        'center' => ['lat' => round($lat, 5), 'lon' => round($lon, 5)],
        'radiusKm' => $radiusKm,
        'totalInRadius' => $totalInRadius,
        'count' => count($matches),
        'repeaters' => $matches,
    ];
}

function gsa_rf_handle_elevation_profile(): array
{
    $lat = isset($_GET['lat']) && is_numeric($_GET['lat']) ? (float) $_GET['lat'] : 35.8423;
    $lon = isset($_GET['lon']) && is_numeric($_GET['lon']) ? (float) $_GET['lon'] : -90.7043;
    $lat = max(-80.0, min(80.0, $lat));
    $lon = max(-180.0, min(180.0, $lon));
    $radiusKm = max(2.0, min(120.0, (float) ($_GET['radius_km'] ?? 32.0)));
    $txHeightM = max(1.0, min(500.0, (float) ($_GET['height_m'] ?? 10.0)));
    $rxHeightM = max(1.0, min(100.0, (float) ($_GET['rx_height_m'] ?? 2.0)));
    $freqMhz = max(30.0, min(6000.0, (float) ($_GET['freq_mhz'] ?? 915.0)));
    $rays = max(12, min(36, (int) ($_GET['rays'] ?? 36)));
    $samples = max(6, min(16, (int) ($_GET['samples'] ?? 13)));

    $cacheKey = sprintf(
        'elev_v1_%.3f_%.3f_%.1f_%.1f_%.0f_%d_%d',
        round($lat, 3), round($lon, 3), round($radiusKm, 1), round($txHeightM, 1), round($freqMhz), $rays, $samples
    );
    $cached = gsa_rf_cache_get($cacheKey, 600);
    if ($cached !== null) {
        $dec = json_decode($cached, true);
        if (is_array($dec) && !empty($dec['ok'])) {
            return $dec;
        }
    }

    // Build all coordinate points: index 0 is origin, then rays * samples points
    $coords = [[round($lat, 5), round($lon, 5)]];
    $bearings = [];
    for ($r = 0; $r < $rays; $r++) {
        $brng = round($r * (360.0 / $rays), 2);
        $bearings[] = $brng;
        for ($s = 1; $s <= $samples; $s++) {
            $dKm = $radiusKm * ($s / $samples);
            $coords[] = gsa_rf_dest_point($lat, $lon, $brng, $dKm);
        }
    }

    // Batch into chunks of 95 points for Open-Meteo Elevation API
    $chunkSize = 95;
    $urls = [];
    $totalPts = count($coords);
    for ($i = 0; $i < $totalPts; $i += $chunkSize) {
        $slice = array_slice($coords, $i, $chunkSize);
        $lats = implode(',', array_map(static fn($p) => (string) $p[0], $slice));
        $lons = implode(',', array_map(static fn($p) => (string) $p[1], $slice));
        $urls[] = 'https://api.open-meteo.com/v1/elevation?latitude=' . $lats . '&longitude=' . $lons;
    }

    $responses = gsa_rf_http_multi($urls, 10);
    $elevations = [];
    foreach ($responses as $idx => $resp) {
        if (!$resp['ok']) {
            return ['ok' => false, 'error' => 'Open-Meteo elevation service unavailable (HTTP ' . $resp['status'] . ')'];
        }
        $j = json_decode($resp['body'], true);
        if (!is_array($j['elevation'] ?? null)) {
            return ['ok' => false, 'error' => 'Invalid elevation response'];
        }
        foreach ($j['elevation'] as $ev) {
            $elevations[] = is_numeric($ev) ? (float) $ev : 0.0;
        }
    }

    if (count($elevations) < $totalPts) {
        return ['ok' => false, 'error' => 'Incomplete elevation profile returned'];
    }

    $originElev = $elevations[0];
    $txAbs = $originElev + $txHeightM;
    $re = 8495000.0; // Effective 4/3 Earth radius (m) for standard VHF/UHF atmospheric refraction
    $lambda = 299.792458 / $freqMhz; // Wavelength in meters

    $rayOut = [];
    $polygon = [];
    $sumClearKm = 0.0;
    $maxClearKm = 0.0;
    $minClearKm = $radiusKm;
    $bestBearing = 0.0;
    $worstBearing = 0.0;
    $blockedCount = 0;

    $idx = 1;
    for ($r = 0; $r < $rays; $r++) {
        $brng = $bearings[$r];
        $rayPts = [];
        for ($s = 1; $s <= $samples; $s++) {
            $dKm = $radiusKm * ($s / $samples);
            $rayPts[] = [
                'dM' => $dKm * 1000.0,
                'dKm' => $dKm,
                'lat' => $coords[$idx][0],
                'lon' => $coords[$idx][1],
                'elevM' => $elevations[$idx],
            ];
            $idx++;
        }

        // For each target step k, test if any intermediate step j < k blocks the 60% 1st Fresnel zone
        $clearKm = 0.0;
        $edgeLat = $lat;
        $edgeLon = $lon;
        $blocked = false;
        $blockElevM = null;
        $maxElevM = $originElev;

        for ($k = 0; $k < $samples; $k++) {
            $tgt = $rayPts[$k];
            if ($tgt['elevM'] > $maxElevM) $maxElevM = $tgt['elevM'];
            $D = $tgt['dM'];
            $rxAbs = $tgt['elevM'] + $rxHeightM;
            $obstructed = false;

            for ($j = 0; $j < $k; $j++) {
                $mid = $rayPts[$j];
                $d1 = $mid['dM'];
                $d2 = $D - $d1;
                $losH = $txAbs + ($rxAbs - $txAbs) * ($d1 / $D);
                $earthBulge = ($d1 * $d2) / (2.0 * $re);
                $fresnel1 = sqrt(($lambda * $d1 * $d2) / $D);
                $clearance = $losH - ($mid['elevM'] + $earthBulge + 0.25 * $fresnel1);
                if ($clearance < 0.0) {
                    $obstructed = true;
                    $blockElevM = round($mid['elevM'], 1);
                    break;
                }
            }

            if (!$obstructed) {
                $clearKm = $tgt['dKm'];
                $edgeLat = $tgt['lat'];
                $edgeLon = $tgt['lon'];
            } else {
                $blocked = true;
                break;
            }
        }

        // If blocked on the very first step, still give a small local radius around TX
        if ($clearKm <= 0.0) {
            $clearKm = round($radiusKm / ($samples * 2.0), 2);
            [$edgeLat, $edgeLon] = gsa_rf_dest_point($lat, $lon, $brng, $clearKm);
        }

        if ($blocked) $blockedCount++;
        $sumClearKm += $clearKm;
        if ($clearKm > $maxClearKm) {
            $maxClearKm = $clearKm;
            $bestBearing = $brng;
        }
        if ($clearKm < $minClearKm) {
            $minClearKm = $clearKm;
            $worstBearing = $brng;
        }

        $far = $rayPts[$samples - 1];
        $polygon[] = [$edgeLon, $edgeLat];
        $rayOut[] = [
            'bearing' => $brng,
            'clearKm' => round($clearKm, 2),
            'blocked' => $blocked,
            'edgeLat' => $edgeLat,
            'edgeLon' => $edgeLon,
            'farLat' => $far['lat'],
            'farLon' => $far['lon'],
            'maxElevM' => round($maxElevM, 1),
            'blockElevM' => $blockElevM,
        ];
    }

    $result = [
        'ok' => true,
        'source' => 'Open-Meteo Elevation (DEM) + 4/3 Earth & Fresnel LOS',
        'origin' => [
            'lat' => round($lat, 5),
            'lon' => round($lon, 5),
            'elevM' => round($originElev, 1),
            'txHeightM' => round($txHeightM, 1),
            'rxHeightM' => round($rxHeightM, 1),
        ],
        'params' => [
            'radiusKm' => round($radiusKm, 1),
            'freqMhz' => round($freqMhz, 2),
            'rays' => $rays,
            'samples' => $samples,
        ],
        'summary' => [
            'maxClearKm' => round($maxClearKm, 1),
            'avgClearKm' => round($sumClearKm / max(1, $rays), 1),
            'minClearKm' => round($minClearKm, 1),
            'bestBearing' => $bestBearing,
            'worstBearing' => $worstBearing,
            'blockedRays' => $blockedCount,
            'clearRays' => $rays - $blockedCount,
        ],
        'polygon' => $polygon,
        'rays' => $rayOut,
    ];

    gsa_rf_cache_set($cacheKey, json_encode($result));
    return $result;
}

function gsa_rf_feeds_handle(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('Access-Control-Allow-Origin: *');

    $action = trim((string) ($_GET['action'] ?? ''));
    if ($action === 'hf_spots') {
        echo json_encode(gsa_rf_handle_hf_spots());
        return;
    }
    if ($action === 'repeaters') {
        echo json_encode(gsa_rf_handle_repeaters());
        return;
    }
    if ($action === 'elevation_profile') {
        echo json_encode(gsa_rf_handle_elevation_profile());
        return;
    }

    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'Unknown action. Expected hf_spots, repeaters, or elevation_profile.',
    ]);
}

if (!defined('GSA_RF_FEEDS_INCLUDED')) {
    gsa_rf_feeds_handle();
}
