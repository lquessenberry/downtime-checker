"""Give sdr-mesh.app working radio and mesh feeds when its server cannot reach upstream sources."""
import os

HELPER = r"""<?php
// sdr-mesh.app only: live shared feed, then the saved public data shipped with this site.
function sdrmesh_fallback_read($name)
{
    $path = __DIR__ . '/sdrmesh-web/fallback/' . $name . '.json.gz';
    if (!is_file($path)) return null;
    $raw = @file_get_contents($path);
    if ($raw === false) return null;
    $json = @gzdecode($raw);
    if ($json === false) return null;
    return $json;
}

function sdrmesh_shared_feed($path)
{
    $down = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-shared-feed-down';
    if (is_file($down) && (time() - (int) @filemtime($down)) < 300) return null;
    $cache = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-shared-' . md5($path) . '.json';
    if (is_file($cache) && (time() - (int) @filemtime($cache)) < 90) {
        $d = json_decode((string) @file_get_contents($cache), true);
        if (is_array($d)) return $d;
    }
    $url = 'https://globalstatus.app' . $path;
    $body = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'SDRMesh/1.0',
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($code < 200 || $code >= 300) $body = false;
    }
    if (!function_exists('curl_init')) {
        $body = @file_get_contents($url, false, stream_context_create(array('http' => array('timeout' => 8))));
    }
    $d = is_string($body) ? json_decode($body, true) : null;
    if (!is_array($d) || (isset($d['ok']) && !$d['ok']) || !empty($d['error'])) {
        @file_put_contents($down, '1');
        return null;
    }
    @file_put_contents($cache, $body);
    return $d;
}

function sdrmesh_saved($name)
{
    $raw = sdrmesh_fallback_read($name);
    if ($raw === null) return null;
    $d = json_decode($raw, true);
    return is_array($d) ? $d : null;
}
"""


def patch(dest):
    with open(os.path.join(dest, "sdrmesh-feeds.php"), "w", encoding="utf-8") as f:
        f.write(HELPER)

    def edit(rel, old, new):
        path = os.path.join(dest, rel)
        with open(path, encoding="utf-8") as f:
            s = f.read()
        if s.count(old) != 1:
            raise RuntimeError("sdr-mesh feed patch did not match: " + rel + " / " + old[:80])
        with open(path, "w", encoding="utf-8") as f:
            f.write(s.replace(old, new, 1))

    inc = "require_once dirname(__DIR__) . '/sdrmesh-feeds.php';"

    edit("router.php",
         """    if ($path === '/api/mesh' && $method === 'GET') {
        json_out(200, gsa_cf_merge_mesh(mesh_snapshot()));""",
         """    if ($path === '/api/mesh' && $method === 'GET') {
        require_once $root . '/sdrmesh-feeds.php';
        $smDown = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-mesh-down';
        $smSnap = null;
        if (!(is_file($smDown) && (time() - (int) @filemtime($smDown)) < 300)) {
            try { $smSnap = mesh_snapshot(); } catch (Throwable $e) { $smSnap = null; }
        }
        if (!is_array($smSnap) || empty($smSnap['points']) || !empty($smSnap['stale'])) {
            @file_put_contents($smDown, '1');
            $smLive = sdrmesh_shared_feed('/api/mesh');
            if (is_array($smLive) && !empty($smLive['points'])) $smSnap = $smLive;
            else {
                $smSaved = sdrmesh_saved('mesh');
                if (is_array($smSaved) && (!is_array($smSnap) || empty($smSnap['points']) ||
                    strtotime((string) ($smSaved['updated'] ?? '')) > strtotime((string) ($smSnap['updated'] ?? '')))) {
                    $smSnap = $smSaved;
                }
            }
        }
        if (!is_array($smSnap)) $smSnap = array('points' => array(), 'count' => 0);
        json_out(200, gsa_cf_merge_mesh($smSnap));""")

    edit("api/mesh-mqtt.php",
         """    if ($stale !== null) {
        $stale['cached'] = true;""",
         """    """ + inc + """
    $smLive = sdrmesh_shared_feed('/api/mesh-mqtt.php?limit=500');
    if (is_array($smLive) && !empty($smLive['nodes'])) return $smLive;
    if ($stale !== null) {
        $stale['cached'] = true;""")
    edit("api/mesh-mqtt.php",
         "        'error' => 'Public Meshtastic MQTT feed is temporarily unreachable.',",
         "        'error' => 'Public Meshtastic MQTT feed is temporarily unreachable.',")
    edit("api/mesh-mqtt.php",
         """    return array(
        'ok' => false,
        'source' => '',""",
         """    $smSaved = sdrmesh_saved('mqtt');
    if (is_array($smSaved) && !empty($smSaved['nodes'])) return $smSaved;

    return array(
        'ok' => false,
        'source' => '',""")

    edit("api/rf-feeds.php",
         """    if ($raw === null) {
        return [
            'ok' => false,
            'error' => 'Repeater directory upstream temporarily unavailable',""",
         """    if ($raw === null) {
        """ + inc + """
        $raw = sdrmesh_fallback_read('repeaters');
        if ($raw !== null) {
            gsa_rf_cache_set($cacheKey, $raw);
            $staleFallback = true;
        }
    }

    if ($raw === null) {
        return [
            'ok' => false,
            'error' => 'Repeater directory upstream temporarily unavailable',""")

    edit("api/rf-feeds.php",
         """function gsa_rf_feeds_handle(): void
{
""",
         """function gsa_rf_feeds_handle(): void
{
    """ + inc + """
    $smAction = trim((string) ($_GET['action'] ?? ''));
    if (in_array($smAction, ['hf_spots', 'repeaters', 'elevation_profile'], true)) {
        if ($smAction === 'hf_spots') $smResult = gsa_rf_handle_hf_spots();
        elseif ($smAction === 'repeaters') $smResult = gsa_rf_handle_repeaters();
        else $smResult = gsa_rf_handle_elevation_profile();

        $smFailed = empty($smResult['ok']) || ($smAction === 'hf_spots' && empty($smResult['spots']));
        if ($smFailed) {
            $smLive = sdrmesh_shared_feed('/api/rf-feeds.php?' . http_build_query($_GET));
            if (is_array($smLive)) $smResult = $smLive;
            elseif ($smAction === 'hf_spots') {
                $smSaved = sdrmesh_saved('hf');
                if (is_array($smSaved)) $smResult = $smSaved;
            }
        }
        if ($smAction === 'hf_spots' || $smAction === 'elevation_profile') {
            if (empty($smResult['ok']) || !empty($smResult['stale'])) {
                // Tell the browser it may retrieve live data directly.
                $smResult['browserFallback'] = true;
            }
        }
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('Access-Control-Allow-Origin: *');
        echo json_encode($smResult);
        return;
    }
""")

_original_patch = patch

def patch(dest):
    _original_patch(dest)
    import os as _os

    def change(rel, old, new):
        path = _os.path.join(dest, rel)
        with open(path, encoding="utf-8") as f:
            s = f.read()
        if s.count(old) != 1:
            raise RuntimeError("sdr-mesh storage patch did not match: " + rel)
        with open(path, "w", encoding="utf-8") as f:
            f.write(s.replace(old, new, 1))

    change("mesh/relay.php",
           "    $candidates = array(dirname(__DIR__) . '/data/mesh-chat', __DIR__ . '/data');",
           "    $candidates = array(dirname(__DIR__) . '/data/mesh-chat', __DIR__ . '/data', rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-private-mesh-chat');")

    change("community-feed.php",
           """function gsa_cf_file($name)
{
    global $dataDir;
    return $dataDir . '/community-' . $name;
}""",
           """function gsa_cf_file($name)
{
    global $dataDir;
    if (is_dir($dataDir) && is_writable($dataDir)) {
        return $dataDir . '/community-' . $name;
    }
    $fallback = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-private-community';
    if (!is_dir($fallback)) {
        @mkdir($fallback, 0700, true);
    }
    return $fallback . '/community-' . $name;
}""")


# Standalone entry points: the live server may continue running cached copies of
# existing PHP files. New file names let the browser use the independent feeds.
_patched_backend = patch

def patch(dest):
    def load(rel):
        with open(os.path.join(dest, rel), encoding="utf-8") as f:
            return f.read()

    def save(rel, text):
        with open(os.path.join(dest, rel), "w", encoding="utf-8") as f:
            f.write(text)

    original_rf = load("api/rf-feeds.php")
    _patched_backend(dest)

    import re

    def replace_function(text, name, new):
        m = re.search(r"function " + re.escape(name) + r"\(", text)
        if not m:
            raise RuntimeError("missing function " + name)
        n = re.search(r"\nfunction ", text[m.end():])
        if not n:
            raise RuntimeError("missing end of function " + name)
        return text[:m.start()] + new.strip() + "\n" + text[m.end() + n.start():]

    rf = original_rf.replace("dirname(__DIR__)", "__DIR__")
    rf = rf[:rf.index("function gsa_rf_feeds_handle(): void")]
    rf = replace_function(rf, "gsa_rf_cache_dir", r"""
function gsa_rf_cache_dir(): string
{
    $dir = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-private-rf';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    return $dir;
}
""")
    rf = replace_function(rf, "gsa_rf_cache_get", r"""
function gsa_rf_cache_get(string $key, int $ttlSec): ?string
{
    if ($key === 'hearham_repeaters_v1') return sdrmesh_fallback_read('repeaters');
    if (!empty($GLOBALS['smSubmitted'])) return null;
    $file = gsa_rf_cache_dir() . '/' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $key) . '.json';
    if (!is_file($file) || time() - (int) @filemtime($file) > $ttlSec) return null;
    $raw = @file_get_contents($file);
    return ($raw !== false && $raw !== '') ? $raw : null;
}
""")
    rf = replace_function(rf, "gsa_rf_cache_set", r"""
function gsa_rf_cache_set(string $key, string $data): void
{
    // Browser-supplied public data is used only for that visitor's response.
    if (!empty($GLOBALS['smSubmitted'])) return;
    $file = gsa_rf_cache_dir() . '/' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $key) . '.json';
    @file_put_contents($file, $data, LOCK_EX);
}
""")
    rf = replace_function(rf, "gsa_rf_http_get", r"""
function gsa_rf_http_get(string $url, int $timeoutSec = 10): array
{
    if (!empty($GLOBALS['smSubmitted'])) {
        $data = $GLOBALS['smSubmittedData'];
        if (isset($data[$url]) && is_string($data[$url]) && $data[$url] !== '') {
            return ['ok' => true, 'status' => 200, 'body' => $data[$url], 'error' => ''];
        }
        return ['ok' => false, 'status' => 0, 'body' => '', 'error' => 'unavailable'];
    }
    $GLOBALS['smNeeded'][] = $url;
    $down = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-public-down';
    if (is_file($down) && time() - (int) @filemtime($down) < 300) {
        return ['ok' => false, 'status' => 0, 'body' => '', 'error' => 'unavailable'];
    }
    $body = false;
    $code = 0;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => 'SDRMesh/1.0',
        ]);
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    }
    if ($body === false || $code < 200 || $code >= 300) {
        @file_put_contents($down, '1');
        return ['ok' => false, 'status' => $code, 'body' => '', 'error' => 'unavailable'];
    }
    return ['ok' => true, 'status' => $code, 'body' => $body, 'error' => ''];
}
""")
    rf = replace_function(rf, "gsa_rf_http_multi", r"""
function gsa_rf_http_multi(array $urls, int $timeoutSec = 10): array
{
    $out = [];
    foreach ($urls as $k => $url) {
        $out[$k] = gsa_rf_http_get($url, $timeoutSec);
    }
    return $out;
}
""")
    save("sdrmesh-rf-386.php", rf)

    community = load("community-feed.php")
    community = replace_function(community, "gsa_cf_file", r"""
function gsa_cf_file($name)
{
    global $dataDir;
    static $chosen = null;
    if ($chosen === null) {
        $candidates = array($dataDir, rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-private-community');
        foreach ($candidates as $dir) {
            if (!is_dir($dir)) @mkdir($dir, 0700, true);
            if (!is_dir($dir) || !is_writable($dir)) continue;
            $ok = true;
            foreach (array('feed.lock', 'feed.json', 'salt.txt') as $n) {
                $f = $dir . '/community-' . $n;
                if (is_file($f) && !is_writable($f)) $ok = false;
            }
            if ($ok) { $chosen = $dir; break; }
        }
        if ($chosen === null) $chosen = $dataDir;
    }
    return $chosen . '/community-' . $name;
}
""")
    save("sdrmesh-community-386.php", community)

    mqtt = load("api/mesh-mqtt.php")
    start = mqtt.index("function gsa_mqtt_filter_query")
    end = mqtt.index("function gsa_mesh_mqtt_route")
    save("sdrmesh-mqtt-386.php", "<?php\n" + mqtt[start:end])

    relay = load("mesh/relay.php")
    relay = replace_function(relay, "gsa_mesh_data_dir", r"""
function gsa_mesh_data_dir(): string
{
    static $resolved = null;
    if (is_string($resolved)) return $resolved;
    $candidates = array();
    $env = getenv('GSA_MESH_DATA_DIR');
    if (is_string($env) && $env !== '') $candidates[] = $env;
    $candidates[] = dirname(__DIR__) . '/data/mesh-chat';
    $candidates[] = __DIR__ . '/data';
    $candidates[] = rtrim(sys_get_temp_dir(), '/') . '/sdrmesh-private-mesh-chat';
    $candidates[] = '/dev/shm/sdrmesh-private-mesh-chat';
    foreach ($candidates as $dir) {
        if (!is_dir($dir)) @mkdir($dir, 0700, true);
        if (!is_dir($dir) || !is_writable($dir)) continue;
        $ok = true;
        foreach (array('store.json', 'salt.bin', 'mesh.sqlite', 'mesh.sqlite-journal') as $n) {
            $f = $dir . '/' . $n;
            if (file_exists($f)) {
                if (!is_writable($f) || !is_readable($f)) $ok = false;
            }
        }
        if (!$ok) continue;
        $probe = $dir . '/.sdrmesh-probe-' . bin2hex(random_bytes(4));
        if (@file_put_contents($probe, '1') === false) continue;
        @unlink($probe);
        $resolved = $dir;
        return $dir;
    }
    throw new RuntimeException('data');
}
""")
    save("mesh/sdrmesh-relay-386.php", relay)
    save("sdrmesh-live-386.php", STANDALONE)


STANDALONE = r"""<?php
ini_set('display_errors', '0');
ini_set('memory_limit', '256M');
require_once __DIR__ . '/sdrmesh-feeds.php';

function sm_out($code, $payload)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($body === false) {
        http_response_code(500);
        echo '{"ok":false,"error":"Unable to encode data"}';
        exit;
    }
    if (strlen($body) > 2048 && function_exists('gzencode') && !headers_sent()
        && strpos((string) ($_SERVER['HTTP_ACCEPT_ENCODING'] ?? ''), 'gzip') !== false
        && !ini_get('zlib.output_compression')) {
        $z = gzencode($body, 5);
        if ($z !== false) {
            header('Content-Encoding: gzip');
            header('Vary: Accept-Encoding');
            $body = $z;
        }
    }
    echo $body;
    exit;
}

function json_out($code, $payload) { sm_out($code, $payload); }

$root = __DIR__;
$dataDir = $root . '/data';
$sm = (string) ($_GET['sm'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
unset($_GET['sm']);

try {
    if ($sm === 'community-feed' || $sm === 'community-ingest') {
        require __DIR__ . '/sdrmesh-community-386.php';
        if ($sm === 'community-feed' && $method === 'GET') gsa_cf_feed();
        if ($sm === 'community-ingest' && $method === 'POST') gsa_cf_ingest();
        sm_out(405, array('ok' => false, 'error' => 'method'));
    }

    if ($sm === 'mesh' && $method === 'GET') {
        $d = sdrmesh_shared_feed('/api/mesh');
        if (!is_array($d) || empty($d['points'])) $d = sdrmesh_saved('mesh');
        if (!is_array($d)) sm_out(503, array('ok' => false, 'error' => 'Mesh data unavailable'));
        require __DIR__ . '/sdrmesh-community-386.php';
        sm_out(200, gsa_cf_merge_mesh($d));
    }

    if ($sm === 'mqtt' && $method === 'GET') {
        require __DIR__ . '/sdrmesh-mqtt-386.php';
        $d = sdrmesh_shared_feed('/api/mesh-mqtt.php?' . http_build_query($_GET));
        if (is_array($d) && !empty($d['ok']) && isset($d['nodes'])) sm_out(200, $d);
        $saved = sdrmesh_saved('mqtt');
        if (is_array($saved)) sm_out(200, gsa_mqtt_filter_query($saved, $_GET));
        sm_out(503, array('ok' => false, 'error' => 'Mesh data unavailable', 'nodes' => array()));
    }

    if ($sm === 'rf' && ($method === 'GET' || $method === 'POST')) {
        require __DIR__ . '/sdrmesh-rf-386.php';
        $action = (string) ($_GET['action'] ?? '');
        if (!in_array($action, array('hf_spots', 'repeaters', 'elevation_profile'), true)) {
            sm_out(400, array('ok' => false, 'error' => 'Unknown action'));
        }
        if ($action === 'repeaters') {
            sm_out(200, gsa_rf_handle_repeaters());
        }
        if ($method === 'POST') {
            $raw = (string) file_get_contents('php://input', false, null, 0, 4000001);
            if (strlen($raw) > 4000000) sm_out(413, array('ok' => false, 'error' => 'Body too large'));
            $body = json_decode($raw, true);
            if (!is_array($body) || !isset($body['data']) || !is_array($body['data'])) {
                sm_out(400, array('ok' => false, 'error' => 'Bad body'));
            }
            $data = array();
            foreach ($body['data'] as $pair) {
                if (is_array($pair) && isset($pair['url'], $pair['body']) && is_string($pair['url']) && is_string($pair['body'])) {
                    $data[$pair['url']] = $pair['body'];
                }
            }
            $GLOBALS['smSubmitted'] = true;
            $GLOBALS['smSubmittedData'] = $data;
        }
        $GLOBALS['smNeeded'] = array();
        $result = $action === 'hf_spots' ? gsa_rf_handle_hf_spots() : gsa_rf_handle_elevation_profile();
        $failed = empty($result['ok']) || ($action === 'hf_spots' && empty($result['spots']));

        if ($method === 'GET' && !empty($GLOBALS['smNeeded'])) {
            $allFailed = $failed;
            if ($action === 'hf_spots' && !empty($result['warnings'])) $allFailed = true;
            if ($allFailed) {
                $fallback = $result;
                if ($action === 'hf_spots' && empty($result['spots'])) {
                    $saved = sdrmesh_saved('hf');
                    if (is_array($saved)) $fallback = $saved;
                }
                sm_out(200, array('ok' => true, 'smNeedBrowser' => array_values($GLOBALS['smNeeded']), 'smFallback' => $fallback));
            }
        }
        if ($failed && $action === 'hf_spots') {
            $saved = sdrmesh_saved('hf');
            if (is_array($saved)) $result = $saved;
        }
        sm_out(200, $result);
    }
    sm_out(404, array('ok' => false, 'error' => 'Not found'));
} catch (Throwable $e) {
    error_log('sdr-mesh feed: ' . $e->getMessage());
    sm_out(500, array('ok' => false, 'error' => 'Feed unavailable'));
}
"""
