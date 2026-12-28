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
