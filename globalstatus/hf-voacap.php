<?php
// HF POINT-TO-POINT FORECAST (ITS VOACAP, Method 30, CCIR).
// The stage globe is FrankenPHP: Caddy in front of ordinary PHP. This file
// does not port the model. When the voacapl binary is installed it writes a
// fixed-column deck and runs that program. The static production host has no
// binary, so the same route answers available:false and the page keeps the
// geometric hops.
//
// GET /api/hf/circuit?txlat=&txlon=&rxlat=&rxlon=&mhz=&powerW=&hour=&month=&ssn=
// Hour and month default to the current UTC hour and month. Hour 0 is VOACAP
// hour 24. A VOACAP hour is centered on that clock hour (12 is 1130-1230 UTC).
// The result is a monthly median. It does not know today's Kp.
//
// voacapl is jawatson/voacapl v0.7.7 (Watson CC0; the ITS model is US public
// domain). The itshfbc path must be 52 characters or fewer and contain no spaces.

const GSA_HF_CACHE_TTL = 21600;   // six hours
const GSA_HF_SSN_TTL = 43200;     // twelve hours
const GSA_HF_TIMEOUT = 20;
const GSA_HF_SSN_URL = 'https://services.swpc.noaa.gov/json/solar-cycle/observed-solar-cycle-indices.json';

function gsa_hf_bin()
{
    $env = getenv('GS_VOACAP_BIN');
    if (is_string($env) && $env !== '') {
        return $env;
    }
    return '/opt/voacap/bin/voacapl';
}

function gsa_hf_itshfbc()
{
    $env = getenv('GS_ITSHFBC');
    if (is_string($env) && $env !== '') {
        return $env;
    }
    return '/opt/voacap/itshfbc';
}

function gsa_hf_installed()
{
    $bin = gsa_hf_bin();
    $root = gsa_hf_itshfbc();
    return $bin !== '' && is_executable($bin)
        && $root !== '' && is_dir($root)
        && strpos($root, ' ') === false
        && strlen($root) <= 52;
}

function gsa_hf_missing()
{
    return array(
        'available' => false,
        'note' => 'This copy has no VOACAP engine. The stage globe runs it. The arcs stay geometric.',
    );
}

// Nine amateur calling centers, plus the typed frequency when it is not
// already one of them. Eleven is the deck limit.
function gsa_hf_bands($extra)
{
    $bands = array(
        array('mhz' => 1.90, 'name' => '160 m'),
        array('mhz' => 3.70, 'name' => '80 m'),
        array('mhz' => 7.15, 'name' => '40 m'),
        array('mhz' => 10.13, 'name' => '30 m'),
        array('mhz' => 14.20, 'name' => '20 m'),
        array('mhz' => 18.12, 'name' => '17 m'),
        array('mhz' => 21.20, 'name' => '15 m'),
        array('mhz' => 24.94, 'name' => '12 m'),
        array('mhz' => 28.40, 'name' => '10 m'),
    );
    if ($extra === null) {
        return $bands;
    }
    $extra = round((float) $extra, 2);
    if ($extra < 1.8 || $extra > 30) {
        return $bands;
    }
    foreach ($bands as $band) {
        if (abs($band['mhz'] - $extra) < 0.05) {
            return $bands;
        }
    }
    $bands[] = array('mhz' => $extra, 'name' => 'set');
    usort($bands, function ($a, $b) {
        return $a['mhz'] <=> $b['mhz'];
    });
    return $bands;
}

function gsa_hf_f($value, $width, $decimals)
{
    $text = sprintf('%' . $width . '.' . $decimals . 'f', $value);
    if (strlen($text) > $width) {
        $text = sprintf('%' . $width . '.0f', $value);
    }
    return $text;
}

function gsa_hf_hem($value, $width, $pos, $neg)
{
    return gsa_hf_f(abs($value), $width, 2) . ($value < 0 ? $neg : $pos);
}

function gsa_hf_ssn_field($ssn)
{
    $text = $ssn >= 100 ? sprintf('%.1f', $ssn) : sprintf('%.2f', $ssn);
    if (strlen($text) > 5) {
        $text = sprintf('%.0f', $ssn);
    }
    return sprintf('%5s', $text);
}

function gsa_hf_antenna($end, $index, $kw)
{
    // The brackets are the Fortran 1X separators. The name is 21 characters
    // and must match antennas/default/ccir.000 (0 dBi isotropic) in case.
    $name = 'default/ccir.000     ';
    return sprintf('%-10s%5d%5d%5d%5d%10.3f[%s]%5.1f%10.4f', 'ANTENNA', $end, $index, 2, 30, 0.0, $name, 0.0, $kw);
}

// Method 30 deck. Month is mm.00. A day in that field forces URSI coefficients.
function gsa_hf_deck($job)
{
    $freqs = array();
    foreach ($job['bands'] as $band) {
        $freqs[] = sprintf('%5.2f', $band['mhz']);
    }
    while (count($freqs) < 11) {
        $freqs[] = sprintf('%5.2f', 0);
    }
    $kw = ((float) $job['powerW']) / 1000.0;
    $lines = array(
        sprintf('%-10s%5d', 'LINEMAX', 55),
        sprintf('%-10s%s', 'COEFFS', 'CCIR'),
        sprintf('%-10s%5d%5d%5d%5d', 'TIME', $job['voacapHour'], $job['voacapHour'], 1, 1),
        sprintf('%-10s%5d%5.2f', 'MONTH', $job['year'], (float) $job['month']),
        'SUNSPOT   ' . gsa_hf_ssn_field($job['ssn']),
        sprintf('%-10s%s', 'LABEL', 'GS FIELD'),
        sprintf(
            '%-10s%s%s%s%s  S     0',
            'CIRCUIT',
            gsa_hf_hem($job['txlat'], 5, 'N', 'S'),
            gsa_hf_hem($job['txlon'], 9, 'E', 'W'),
            gsa_hf_hem($job['rxlat'], 9, 'N', 'S'),
            gsa_hf_hem($job['rxlon'], 9, 'E', 'W')
        ),
        sprintf('%-10s%5s%5s%5.2f%5s%5.1f%5.2f%5.2f', 'SYSTEM', '1.', '145.', 3, '90.', 10, 3, 0.10),
        sprintf('%-10s%5.2f%5.2f%5.2f%5.2f', 'FPROB', 1, 1, 1, 0),
        gsa_hf_antenna(1, 1, $kw),
        gsa_hf_antenna(2, 2, 0),
        'FREQUENCY ' . implode('', array_slice($freqs, 0, 11)),
        sprintf('%-10s%5d%5d', 'METHOD', 30, 0),
        'EXECUTE',
        'QUIT',
    );
    return implode("\n", $lines) . "\n";
}

function gsa_hf_split_label($line)
{
    $labels = array(
        'V HITE', 'S DBW', 'N DBW', 'SIG LW', 'SIG UP', 'SNR LW', 'SNR UP', 'S PRB',
        'MUFday', 'TANGLE', 'RPWRG', 'SNRxx', 'MPROB', 'TGAIN', 'RGAIN', 'DELAY',
        'MODE', 'LOSS', 'FREQ', 'DBU', 'SNR', 'REL',
    );
    $trim = rtrim($line);
    foreach ($labels as $label) {
        $n = strlen($label);
        if (strlen($trim) < $n || substr($trim, -$n) !== $label) {
            continue;
        }
        $before = substr($trim, 0, -$n);
        if ($before === '' || substr($before, -1) === ' ') {
            return array($label, rtrim($before));
        }
    }
    return null;
}

function gsa_hf_mode_tokens($text)
{
    $raw = preg_split('/\s+/', trim($text));
    $out = array();
    $count = count($raw);
    for ($i = 0; $i < $count; $i++) {
        $next = $raw[$i + 1] ?? '';
        if (preg_match('/^\d$/', $raw[$i]) && preg_match('/^(E|F1|F2)$/', $next)) {
            $out[] = $raw[$i] . $next;
            $i++;
        } else {
            $out[] = $raw[$i];
        }
    }
    return $out;
}

function gsa_hf_num_token($token)
{
    if ($token === null || $token === '' || $token === '-') {
        return null;
    }
    return is_numeric($token) ? (float) $token : null;
}

function gsa_hf_hops($mode)
{
    if (!is_string($mode) || !preg_match('/^(\d)/', $mode, $match)) {
        return null;
    }
    $hops = (int) $match[1];
    return ($hops >= 1 && $hops <= 6) ? $hops : null;
}

// Columnar VOACAP page. The FREQ line is hour, path MUF, then the requested
// frequencies. Later rows omit the hour, so their index i is FREQ column i+1.
function gsa_hf_parse($text, $bands, $voacapHour)
{
    $blocks = array();
    $current = null;
    $km = null;
    foreach (preg_split("/\r\n|\n|\r/", (string) $text) as $line) {
        $got = gsa_hf_split_label($line);
        if ($got === null) {
            if ($current === null && strpos($line, ' - ') !== false && preg_match('/(\d+\.\d+)\s+(\d+\.\d+)\s*$/', $line, $match)) {
                $km = (float) $match[2];
            }
            continue;
        }
        if ($got[0] === 'FREQ') {
            if ($current !== null) {
                $blocks[] = $current;
            }
            $toks = $got[1] === '' ? array() : preg_split('/\s+/', trim($got[1]));
            $current = array(
                'hour' => gsa_hf_num_token($toks[0] ?? null),
                'muf' => gsa_hf_num_token($toks[1] ?? null),
                'rows' => array(),
            );
            continue;
        }
        if ($current === null) {
            continue;
        }
        $current['rows'][$got[0]] = $got[0] === 'MODE'
            ? gsa_hf_mode_tokens($got[1])
            : ($got[1] === '' ? array() : preg_split('/\s+/', trim($got[1])));
    }
    if ($current !== null) {
        $blocks[] = $current;
    }
    $block = null;
    foreach ($blocks as $candidate) {
        if ($candidate['hour'] !== null && (int) round($candidate['hour']) === (int) $voacapHour) {
            $block = $candidate;
            break;
        }
    }
    if ($block === null) {
        return null;
    }
    $parsed = array();
    foreach ($bands as $i => $band) {
        $at = $i + 1;
        $mode = $block['rows']['MODE'][$at] ?? null;
        if ($mode === '-' || $mode === '') {
            $mode = null;
        }
        $parsed[] = array(
            'mhz' => round((float) $band['mhz'], 2),
            'name' => $band['name'],
            'rel' => gsa_hf_round(gsa_hf_num_token($block['rows']['REL'][$at] ?? null), 2),
            'snr' => gsa_hf_round(gsa_hf_num_token($block['rows']['SNR'][$at] ?? null), 0),
            'mode' => $mode,
            'angle' => gsa_hf_round(gsa_hf_num_token($block['rows']['TANGLE'][$at] ?? null), 1),
            'muf' => gsa_hf_round($block['muf'], 1),
            'mufDay' => gsa_hf_round(gsa_hf_num_token($block['rows']['MUFday'][$at] ?? null), 2),
            'hops' => gsa_hf_hops($mode),
            'virtualHeightKm' => gsa_hf_round(gsa_hf_num_token($block['rows']['V HITE'][$at] ?? null), 0),
        );
    }
    return array('bands' => $parsed, 'distanceKm' => $km);
}

function gsa_hf_round($value, $decimals)
{
    if ($value === null) {
        return null;
    }
    return round($value, $decimals);
}

function gsa_hf_query_float($query, $key)
{
    if (!isset($query[$key]) || $query[$key] === '') {
        return null;
    }
    if (!is_numeric($query[$key])) {
        return false;
    }
    return (float) $query[$key];
}

function gsa_hf_job_from_query($query)
{
    $need = array('txlat', 'txlon', 'rxlat', 'rxlon');
    $nums = array();
    foreach (array_merge($need, array('mhz', 'hour', 'month', 'ssn', 'powerW')) as $key) {
        $nums[$key] = gsa_hf_query_float($query, $key);
        if ($nums[$key] === false) {
            return array('status' => 400, 'error' => 'Bad number for ' . $key);
        }
    }
    foreach ($need as $key) {
        if ($nums[$key] === null) {
            return array('status' => 400, 'error' => 'Need transmitter and receiver coordinates');
        }
    }
    if ($nums['txlat'] < -90 || $nums['txlat'] > 90 || $nums['rxlat'] < -90 || $nums['rxlat'] > 90
        || $nums['txlon'] < -180 || $nums['txlon'] > 180 || $nums['rxlon'] < -180 || $nums['rxlon'] > 180) {
        return array('status' => 400, 'error' => 'Coordinates are out of range');
    }
    if (gsa_hf_distance_km($nums['txlat'], $nums['txlon'], $nums['rxlat'], $nums['rxlon']) < 1) {
        return array('status' => 400, 'error' => 'The two ends are the same place');
    }
    $hour = $nums['hour'] === null ? (int) gmdate('G') : (int) $nums['hour'];
    if ($nums['hour'] !== null && ($nums['hour'] < 0 || $nums['hour'] > 23 || abs($nums['hour'] - $hour) > 0.001)) {
        return array('status' => 400, 'error' => 'Hour must be 0 to 23 UTC');
    }
    $month = $nums['month'] === null ? (int) gmdate('n') : (int) $nums['month'];
    if ($nums['month'] !== null && ($month < 1 || $month > 12 || abs($nums['month'] - $month) > 0.001)) {
        return array('status' => 400, 'error' => 'Month must be 1 to 12');
    }
    $power = $nums['powerW'] === null ? 100.0 : $nums['powerW'];
    if ($power < 1 || $power > 1500) {
        return array('status' => 400, 'error' => 'Power must be 1 to 1500 watts');
    }
    if ($nums['mhz'] !== null && ($nums['mhz'] < 1.8 || $nums['mhz'] > 30)) {
        return array('status' => 400, 'error' => 'Frequency must be 1.8 to 30 MHz');
    }
    $ssn = null;
    $ssnSource = null;
    $ssnMonth = null;
    if ($nums['ssn'] !== null) {
        if ($nums['ssn'] < 0 || $nums['ssn'] > 300) {
            return array('status' => 400, 'error' => 'Sunspot number must be 0 to 300');
        }
        $ssn = $nums['ssn'];
        $ssnSource = 'request';
    }
    return array('job' => array(
        'txlat' => $nums['txlat'],
        'txlon' => $nums['txlon'],
        'rxlat' => $nums['rxlat'],
        'rxlon' => $nums['rxlon'],
        'hour' => $hour,
        'voacapHour' => $hour === 0 ? 24 : $hour,
        'month' => $month,
        'year' => (int) gmdate('Y'),
        'powerW' => $power,
        'ssn' => $ssn,
        'ssnSource' => $ssnSource,
        'ssnMonth' => $ssnMonth,
        'bands' => gsa_hf_bands($nums['mhz']),
    ));
}

function gsa_hf_distance_km($lat1, $lon1, $lat2, $lon2)
{
    $p1 = deg2rad($lat1);
    $p2 = deg2rad($lat2);
    $dp = deg2rad($lat2 - $lat1);
    $dl = deg2rad($lon2 - $lon1);
    $a = sin($dp / 2) ** 2 + cos($p1) * cos($p2) * sin($dl / 2) ** 2;
    return 2 * 6371.0 * asin(min(1, sqrt($a)));
}

function gsa_hf_ssn_from_json($raw)
{
    $rows = json_decode((string) $raw, true);
    if (!is_array($rows)) {
        return null;
    }
    for ($i = count($rows) - 1; $i >= 0; $i--) {
        $row = $rows[$i];
        if (!is_array($row) || !isset($row['ssn']) || !is_numeric($row['ssn']) || $row['ssn'] < 0) {
            continue;
        }
        return array(
            'ssn' => round((float) $row['ssn'], 1),
            'month' => isset($row['time-tag']) ? (string) $row['time-tag'] : '',
        );
    }
    return null;
}

function gsa_hf_http_get($url, $timeout)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        if ($ch === false) {
            return null;
        }
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_CONNECTTIMEOUT => $timeout,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_USERAGENT => 'globalstatus-voacap',
        ));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if (!is_string($body) || $body === '' || $code < 200 || $code >= 300) {
            return null;
        }
        return $body;
    }
    $ctx = stream_context_create(array('http' => array(
        'timeout' => $timeout,
        'header' => "User-Agent: globalstatus-voacap\r\n",
    )));
    $body = @file_get_contents($url, false, $ctx);
    return is_string($body) && $body !== '' ? $body : null;
}

function gsa_hf_data_dir()
{
    global $dataDir;
    if (is_string($dataDir) && $dataDir !== '') {
        return $dataDir;
    }
    return null;
}

function gsa_hf_ssn($now = null)
{
    $now = $now ?? time();
    $dir = gsa_hf_data_dir();
    $file = $dir ? $dir . '/voacap-ssn.json' : null;
    $cached = null;
    if ($file && is_file($file)) {
        $cached = json_decode((string) file_get_contents($file), true);
        if (is_array($cached) && isset($cached['at'], $cached['ssn']) && ($now - (int) $cached['at']) < GSA_HF_SSN_TTL) {
            return array('ssn' => (float) $cached['ssn'], 'month' => (string) ($cached['month'] ?? ''), 'source' => 'swpc');
        }
    }
    $fresh = gsa_hf_ssn_from_json(gsa_hf_http_get(GSA_HF_SSN_URL, 8));
    if ($fresh !== null) {
        if ($file) {
            gsa_hf_write($file, json_encode(array('at' => $now, 'ssn' => $fresh['ssn'], 'month' => $fresh['month'])));
        }
        return array('ssn' => $fresh['ssn'], 'month' => $fresh['month'], 'source' => 'swpc');
    }
    if (is_array($cached) && isset($cached['ssn'])) {
        return array('ssn' => (float) $cached['ssn'], 'month' => (string) ($cached['month'] ?? ''), 'source' => 'swpc-stale');
    }
    return array('ssn' => 100.0, 'month' => '', 'source' => 'default');
}

function gsa_hf_write($file, $body)
{
    $dir = dirname($file);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    if (function_exists('gsa_atomic_write')) {
        return gsa_atomic_write($file, $body);
    }
    $tmp = $file . '.tmp.' . getmypid();
    if (file_put_contents($tmp, $body) === false) {
        @unlink($tmp);
        return false;
    }
    return rename($tmp, $file);
}

function gsa_hf_cache_key($job)
{
    $parts = array(
        (int) round($job['txlat']),
        (int) round($job['txlon']),
        (int) round($job['rxlat']),
        (int) round($job['rxlon']),
        (int) $job['month'],
        (int) $job['voacapHour'],
        (int) (round($job['ssn'] / 5) * 5),
        (int) round($job['powerW']),
    );
    foreach ($job['bands'] as $band) {
        $parts[] = number_format($band['mhz'], 2, '.', '');
    }
    return hash('sha256', implode('|', $parts));
}

function gsa_hf_cache_file($job)
{
    $dir = gsa_hf_data_dir();
    if ($dir === null) {
        return null;
    }
    return $dir . '/voacap-cache/' . gsa_hf_cache_key($job) . '.json';
}

function gsa_hf_rmtree($dir)
{
    $base = realpath(sys_get_temp_dir());
    $real = realpath($dir);
    if ($base === false || $real === false || strpos($real, $base . DIRECTORY_SEPARATOR) !== 0) {
        return;
    }
    if (strpos(basename($real), 'gsvoa-') !== 0) {
        return;
    }
    foreach (scandir($real) as $name) {
        if ($name === '.' || $name === '..') {
            continue;
        }
        $path = $real . DIRECTORY_SEPARATOR . $name;
        if (is_file($path)) {
            unlink($path);
        }
    }
    @rmdir($real);
}

function gsa_hf_execute($job)
{
    if (!gsa_hf_installed()) {
        return gsa_hf_missing();
    }
    $parent = sys_get_temp_dir();
    $dir = $parent . DIRECTORY_SEPARATOR . 'gsvoa-' . bin2hex(random_bytes(4));
    if (!mkdir($dir, 0700)) {
        return array('available' => false, 'error' => 'could not start the forecast');
    }
    try {
        file_put_contents($dir . '/in.dat', gsa_hf_deck($job));
        $cmd = array(gsa_hf_bin(), '-s', '--run-dir=' . $dir, gsa_hf_itshfbc(), 'in.dat', 'out.out');
        $proc = proc_open($cmd, array(1 => array('pipe', 'w'), 2 => array('pipe', 'w')), $pipes, $dir);
        if (!is_resource($proc)) {
            return array('available' => false, 'error' => 'could not start the forecast');
        }
        stream_set_blocking($pipes[1], false);
        stream_set_blocking($pipes[2], false);
        $deadline = time() + GSA_HF_TIMEOUT;
        while (true) {
            stream_get_contents($pipes[1]);
            stream_get_contents($pipes[2]);
            $st = proc_get_status($proc);
            if (!$st['running']) {
                stream_get_contents($pipes[1]);
                stream_get_contents($pipes[2]);
                break;
            }
            if (time() > $deadline) {
                proc_terminate($proc, 9);
                fclose($pipes[1]);
                fclose($pipes[2]);
                proc_close($proc);
                return array('available' => false, 'error' => 'the forecast took too long');
            }
            usleep(100000);
        }
        fclose($pipes[1]);
        fclose($pipes[2]);
        // proc_close returns -1 after proc_get_status has already reaped the exit.
        proc_close($proc);
        $outFile = $dir . '/out.out';
        $text = is_file($outFile) ? (string) file_get_contents($outFile) : '';
        $parsed = gsa_hf_parse($text, $job['bands'], $job['voacapHour']);
        if ($parsed === null) {
            return array('available' => false, 'error' => 'the forecast engine returned no circuit');
        }
        return gsa_hf_payload($job, $parsed);
    } finally {
        gsa_hf_rmtree($dir);
    }
}

function gsa_hf_payload($job, $parsed)
{
    return array(
        'available' => true,
        'model' => 'VOACAP Method 30',
        'coeffs' => 'CCIR',
        'ssn' => round((float) $job['ssn'], 1),
        'ssnMonth' => (string) ($job['ssnMonth'] ?? ''),
        'ssnSource' => (string) ($job['ssnSource'] ?? ''),
        'month' => (int) $job['month'],
        'hour' => (int) $job['hour'],
        'voacapHour' => (int) $job['voacapHour'],
        'powerW' => round((float) $job['powerW'], 1),
        'reqSnrDb' => 10,
        'noiseDbw' => -145,
        'antennas' => '0 dBi isotropic',
        'distanceKm' => $parsed['distanceKm'],
        'bands' => $parsed['bands'],
        'credit' => 'ITS VOACAP with CCIR coefficients. Monthly median for this UTC hour, not today, and it ignores Kp.',
    );
}

function gsa_hf_with_ssn($job)
{
    if ($job['ssn'] !== null) {
        return $job;
    }
    $ssn = gsa_hf_ssn();
    $job['ssn'] = $ssn['ssn'];
    $job['ssnSource'] = $ssn['source'];
    $job['ssnMonth'] = $ssn['month'];
    return $job;
}

function gsa_hf_forecast($job)
{
    $job = gsa_hf_with_ssn($job);
    $file = gsa_hf_cache_file($job);
    if ($file && is_file($file) && (time() - filemtime($file)) < GSA_HF_CACHE_TTL) {
        $hit = json_decode((string) file_get_contents($file), true);
        if (is_array($hit) && !empty($hit['available'])) {
            $hit['cached'] = true;
            return $hit;
        }
    }
    $result = gsa_hf_execute($job);
    if (!empty($result['available']) && $file) {
        $result['cached'] = false;
        gsa_hf_write($file, json_encode($result));
    }
    return $result;
}

function gsa_hf_serve()
{
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method !== 'GET') {
        json_out(405, array('error' => 'Use GET'));
    }
    if (!gsa_hf_installed()) {
        json_out(200, gsa_hf_missing());
    }
    $made = gsa_hf_job_from_query($_GET);
    if (isset($made['error'])) {
        json_out($made['status'], array('error' => $made['error']));
    }
    $dir = gsa_hf_data_dir();
    $lockPath = $dir ? $dir . '/voacap.lock' : null;
    $lock = null;
    if ($lockPath) {
        $lock = fopen($lockPath, 'c');
        if ($lock) {
            flock($lock, LOCK_EX);
        }
    }
    try {
        json_out(200, gsa_hf_forecast($made['job']));
    } finally {
        if ($lock) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}
