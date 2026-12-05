<?php
// ALPR CAMERAS + AGENCIES layer (OpenStreetMap, ODbL; EFF Atlas of Surveillance, CC BY 4.0).
// The poller starts deploy/frankenphp/alpr/alpr_run.py in the background when a refresh is due:
//   cameras  at most once a day  (OpenStreetMap through Overpass, politely, one request at a time)
//   agencies at most once a week (EFF Atlas of Surveillance CSV)
// It never waits for it, so the aircraft cadence is not held up. Browsers read only the files
// below; they never call Overpass, EFF or any camera map. The image also bakes a first copy in
// layers-data/alpr/ so the layer works before the first refresh lands.
// Loaded from router.php, so the web routes and poll-runner.php both see it.

const GSA_ALPR_CAMERAS_EVERY = 86400;     // one national refresh a day, never more
const GSA_ALPR_AGENCIES_EVERY = 604800;   // the Atlas changes slowly: weekly

function gsa_alpr_script()
{
    $env = getenv('GS_ALPR_SCRIPT');
    return (is_string($env) && $env !== '') ? $env : '/app/share/alpr/alpr_run.py';
}

function gsa_alpr_status()
{
    global $dataDir;
    $s = json_decode((string) @file_get_contents($dataDir . '/alpr-status.json'), true);
    return is_array($s) ? $s : array();
}

// Seconds until each part may run again (0 = due). Editors may slow the daily job in the CMS
// (gs_wiring job "poll-alpr"); it never runs more often than once a day.
function gsa_alpr_waits($status, $now = null)
{
    $now = $now ?? time();
    $every = GSA_ALPR_CAMERAS_EVERY;
    if (function_exists('gsa_cms_job_cadences')) {
        $cms = gsa_cms_job_cadences();
        if (isset($cms['poll-alpr'])) {
            $every = min(7 * 86400, max(GSA_ALPR_CAMERAS_EVERY, (int) $cms['poll-alpr']));
        }
    }
    $plan = array('cameras' => array($every, 21600), 'agencies' => array(GSA_ALPR_AGENCIES_EVERY, 43200));
    $out = array();
    foreach ($plan as $part => $gap) {
        $p = isset($status[$part]) && is_array($status[$part]) ? $status[$part] : array();
        if (empty($p['at'])) {
            $out[$part] = 0;
            continue;
        }
        $out[$part] = max(0, ((int) $p['at'] + (!empty($p['ok']) ? $gap[0] : $gap[1])) - $now);
    }
    return $out;
}

// Starts the refresh in the background (detached). Returns at once.
function gsa_alpr_refresh($opts = array())
{
    global $dataDir, $root;
    // Kill switch: GS_ALPR_REFRESH=0 turns the on-machine refresh off and serves the baked files only.
    if (getenv('GS_ALPR_REFRESH') === '0') {
        return array('ok' => true, 'skipped' => true, 'disabled' => true);
    }
    $force = !empty($opts['force']);
    if (!$force) {
        $w = gsa_alpr_waits(gsa_alpr_status());
        if ($w['cameras'] > 0 && $w['agencies'] > 0) {
            return array('ok' => true, 'skipped' => true);
        }
    }
    $script = gsa_alpr_script();
    if (!is_file($script)) {
        return array('ok' => false, 'skipped' => true, 'error' => 'refresh script not installed');
    }
    $lockFile = $dataDir . '/alpr.lock';
    $probe = @fopen($lockFile, 'c');
    if ($probe && !flock($probe, LOCK_EX | LOCK_NB)) {
        fclose($probe);
        return array('ok' => true, 'busy' => true);
    }
    if ($probe) {
        flock($probe, LOCK_UN);
        fclose($probe);
    }
    $states = $root . '/geo/us-states.json';
    $cmd = 'GS_US_STATES=' . escapeshellarg($states) . ' nohup python3 ' . escapeshellarg($script) . ' ' . escapeshellarg($dataDir)
        . ($force ? ' --force' : '') . ' >> ' . escapeshellarg($dataDir . '/alpr-run.log') . ' 2>&1 &';
    $proc = @proc_open(array('/bin/sh', '-c', $cmd), array(0 => array('file', '/dev/null', 'r'), 1 => array('file', '/dev/null', 'w'), 2 => array('file', '/dev/null', 'w')), $pipes);
    if (!is_resource($proc)) {
        return array('ok' => false, 'error' => 'could not start the refresh');
    }
    proc_close($proc);
    return array('ok' => true, 'started' => true);
}

function runner_alpr($force = false)
{
    try {
        $info = gsa_alpr_refresh(array('force' => $force));
    } catch (Throwable $e) {
        $info = array('ok' => false, 'error' => $e->getMessage());
    }
    if (!empty($info['started']) && function_exists('gsa_poll_status_note')) {
        gsa_poll_status_note('alpr', $info);
    }
    return $info;
}

// GET /api/alpr/cameras and /api/alpr/agencies: the volume file, else the baked copy, with an
// ETag, cacheable for an hour. Caddy serves the same files straight from disk on the stage.
function gsa_alpr_serve($which)
{
    global $dataDir, $root;
    $name = $which === 'agencies' ? 'agencies' : 'cameras';
    $file = $dataDir . '/alpr-' . $name . '.json';
    if (!is_file($file)) {
        $file = $root . '/layers-data/alpr/' . $name . '.json';
    }
    if (!is_file($file)) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code(503);
        echo json_encode(array('error' => 'Awaiting first refresh', 'count' => 0, 'r' => array()));
        exit;
    }
    $etag = '"alpr-' . $name . '-' . dechex((int) filemtime($file)) . '-' . dechex((int) filesize($file)) . '"';
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=3600, stale-while-revalidate=86400');
    header('ETag: ' . $etag);
    $inm = trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));
    if ($inm !== '' && $inm === $etag) {
        http_response_code(304);
        exit;
    }
    if (function_exists('ob_gzhandler') && stripos((string) ($_SERVER['HTTP_ACCEPT_ENCODING'] ?? ''), 'gzip') !== false) {
        header('Content-Encoding: gzip');
        header('Vary: Accept-Encoding');
        echo gzencode((string) file_get_contents($file), 6);
        exit;
    }
    readfile($file);
    exit;
}
