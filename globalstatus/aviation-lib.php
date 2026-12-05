<?php
// TRANSPORTATION > AVIATION ACCIDENTS (NTSB). History is static (layers-data/aviation/,
// baked from the NTSB avall/Pre2008/PRE1982 downloads). Recent events come from the
// NTSB weekly update files, fetched by the poller at most once a day (failed tries
// wait 6 hours) and served from the volume cache at /api/aviation/recent. Browsers
// never call NTSB or FAA: the page reads only these files.
// Loaded from router.php, so the web routes and poll-runner.php both see it.

const GSA_AVIATION_TTL = 86400;        // one successful check a day
const GSA_AVIATION_RETRY = 21600;      // after a failure, try again in 6 hours
const GSA_AVIATION_TIMEOUT = 300;      // the converter is killed after 5 minutes

function gsa_aviation_cache_file()
{
    global $dataDir;
    return $dataDir . '/aviation-recent.json';
}

function gsa_aviation_attempt_file()
{
    global $dataDir;
    return $dataDir . '/aviation-attempt.json';
}

function gsa_aviation_script()
{
    $env = getenv('GS_AVIATION_SCRIPT');
    if (is_string($env) && $env !== '') {
        return $env;
    }
    return '/app/share/aviation/ntsb_recent.py';
}

// as_of of the baked history: weekly NTSB updates after this moment are applied.
function gsa_aviation_as_of()
{
    global $root;
    $idx = json_decode((string) @file_get_contents($root . '/layers-data/aviation/index.json'), true);
    $asOf = is_array($idx) ? (string) ($idx['as_of'] ?? '') : '';
    return preg_match('/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?$/', $asOf) ? $asOf : '';
}

// Seconds until the next allowed check. Editors may slow it down in the CMS
// (gs_wiring job "poll-aviation"); it never runs more often than once a day.
function gsa_aviation_wait($attempt, $now = null)
{
    $now = $now ?? time();
    $ttl = GSA_AVIATION_TTL;
    if (function_exists('gsa_cms_job_cadences')) {
        $cms = gsa_cms_job_cadences();
        if (isset($cms['poll-aviation'])) {
            $ttl = min(7 * 86400, max(GSA_AVIATION_TTL, (int) $cms['poll-aviation']));
        }
    }
    if (!is_array($attempt) || empty($attempt['at'])) {
        return 0;
    }
    $gap = !empty($attempt['ok']) ? $ttl : GSA_AVIATION_RETRY;
    return max(0, ((int) $attempt['at'] + $gap) - $now);
}

function gsa_aviation_refresh($opts = array())
{
    global $dataDir;
    $attemptFile = gsa_aviation_attempt_file();
    $attempt = json_decode((string) @file_get_contents($attemptFile), true);
    if (empty($opts['force']) && gsa_aviation_wait($attempt) > 0) {
        return array('ok' => true, 'skipped' => true);
    }
    $script = gsa_aviation_script();
    if (!is_file($script)) {
        return array('ok' => false, 'skipped' => true, 'error' => 'converter not installed');
    }
    $lock = fopen($dataDir . '/aviation.lock', 'c');
    if (!$lock) {
        return array('ok' => false, 'error' => 'no lock file');
    }
    if (!flock($lock, LOCK_EX | LOCK_NB)) {
        fclose($lock);
        return array('ok' => true, 'busy' => true);
    }
    try {
        $t0 = microtime(true);
        $cmd = array('python3', $script, gsa_aviation_cache_file(), gsa_aviation_as_of());
        $proc = proc_open($cmd, array(1 => array('pipe', 'w'), 2 => array('pipe', 'w')), $pipes);
        if (!is_resource($proc)) {
            $res = array('ok' => false, 'error' => 'could not start converter');
        } else {
            stream_set_blocking($pipes[1], false);
            stream_set_blocking($pipes[2], false);
            $out = '';
            $deadline = time() + GSA_AVIATION_TIMEOUT;
            while (true) {
                $out .= (string) stream_get_contents($pipes[1]);
                stream_get_contents($pipes[2]);
                $st = proc_get_status($proc);
                if (!$st['running']) {
                    $out .= (string) stream_get_contents($pipes[1]);
                    break;
                }
                if (time() > $deadline) {
                    proc_terminate($proc, 9);
                    $out = '{"ok":false,"error":"converter timed out"}';
                    break;
                }
                usleep(200000);
            }
            fclose($pipes[1]);
            fclose($pipes[2]);
            proc_close($proc);
            $lines = array_values(array_filter(explode("\n", trim($out))));
            $res = json_decode((string) end($lines), true);
            if (!is_array($res)) {
                $res = array('ok' => false, 'error' => 'converter gave no summary');
            }
        }
        $res['ms'] = (int) round((microtime(true) - $t0) * 1000);
        gsa_atomic_write($attemptFile, json_encode(array('at' => time(), 'ok' => !empty($res['ok']), 'error' => $res['error'] ?? null)));
        return $res;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function runner_aviation($force = false)
{
    try {
        $info = gsa_aviation_refresh(array('force' => $force));
    } catch (Throwable $e) {
        $info = array('ok' => false, 'error' => $e->getMessage());
    }
    if (empty($info['busy']) && empty($info['skipped']) && function_exists('gsa_poll_status_note')) {
        gsa_poll_status_note('aviation', $info);
    }
    return $info;
}

// GET /api/aviation/recent: the volume cache with an ETag, cacheable for an hour.
function gsa_aviation_serve()
{
    $file = gsa_aviation_cache_file();
    $body = is_file($file) ? (string) file_get_contents($file) : '';
    $data = $body !== '' ? json_decode($body, true) : null;
    if (!is_array($data)) {
        $data = array('v' => 1, 'count' => 0, 'r' => array(), 'error' => 'Awaiting poller', 'asOf' => gsa_aviation_as_of());
        $body = json_encode($data);
    }
    $etag = '"av-' . substr(hash('sha256', $body), 0, 20) . '"';
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=3600');
    header('ETag: ' . $etag);
    $inm = trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));
    if ($inm !== '' && $inm === $etag) {
        http_response_code(304);
        exit;
    }
    http_response_code(200);
    echo $body;
    exit;
}
