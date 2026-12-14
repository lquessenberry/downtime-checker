<?php
// WEB PUSH for LOCAL NEWS (local-news.php). No Composer: RFC 8291 message
// encryption (aes128gcm) and RFC 8292 VAPID with PHP's openssl extension.
// Design and reasoning: docs/local-news-push.md.
//
// Keys come from the environment only (Fly secrets), never from the repo:
//   GS_VAPID_PUBLIC   base64url, 65-byte uncompressed P-256 point
//   GS_VAPID_PRIVATE  base64url, 32-byte private scalar
//   GS_VAPID_SUBJECT  mailto: or https: contact for push services
//   GS_PUSH_DRY_RUN   1 = the scheduled sender logs instead of sending (default 0)
//   GS_PUSH_MAX_SUBS  storage cap (default 5000)
// Generate keys: php scripts/gen-vapid-keys.php

defined('GSA_WP_MAX_SUBS') || define('GSA_WP_MAX_SUBS', (int) (getenv('GS_PUSH_MAX_SUBS') ?: 5000));
defined('GSA_WP_MIN_GAP') || define('GSA_WP_MIN_GAP', 30 * 60);    // seconds between pushes to one browser
defined('GSA_WP_MAX_AGE') || define('GSA_WP_MAX_AGE', 3 * 3600);   // never push items older than this

function gsa_wp_b64u_enc($s)
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function gsa_wp_b64u_dec($s)
{
    $s = strtr((string) $s, '-_', '+/');
    $pad = strlen($s) % 4;
    if ($pad) {
        $s .= str_repeat('=', 4 - $pad);
    }
    $out = base64_decode($s, true);
    return $out === false ? '' : $out;
}

function gsa_wp_pad32($s)
{
    return str_pad(substr($s, -32), 32, "\0", STR_PAD_LEFT);
}

function gsa_wp_pub_pem($raw65)
{
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $raw65;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

function gsa_wp_priv_pem($d32, $pub65)
{
    $der = hex2bin('30770201010420') . gsa_wp_pad32($d32) . hex2bin('a00a06082a8648ce3d030107a144034200') . $pub65;
    return "-----BEGIN EC PRIVATE KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END EC PRIVATE KEY-----\n";
}

function gsa_wp_new_ec()
{
    $key = openssl_pkey_new(array('curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC));
    if (!$key) {
        throw new RuntimeException('Could not create a P-256 key');
    }
    $d = openssl_pkey_get_details($key);
    return array(
        'key' => $key,
        'pub' => "\x04" . gsa_wp_pad32($d['ec']['x']) . gsa_wp_pad32($d['ec']['y']),
        'd' => gsa_wp_pad32($d['ec']['d']),
    );
}

function gsa_wp_generate_vapid()
{
    $k = gsa_wp_new_ec();
    return array('public' => gsa_wp_b64u_enc($k['pub']), 'private' => gsa_wp_b64u_enc($k['d']));
}

function gsa_wp_vapid()
{
    $pub = gsa_wp_b64u_dec(getenv('GS_VAPID_PUBLIC') ?: '');
    $d = gsa_wp_b64u_dec(getenv('GS_VAPID_PRIVATE') ?: '');
    if (strlen($pub) !== 65 || $pub[0] !== "\x04" || strlen($d) < 31 || strlen($d) > 32) {
        return null;
    }
    $sub = (string) (getenv('GS_VAPID_SUBJECT') ?: 'mailto:alerts@globalstatus.app');
    return array('pub' => $pub, 'd' => $d, 'sub' => $sub);
}

// ECDSA DER signature -> raw r||s (JWS ES256).
function gsa_wp_der_to_raw($der)
{
    $off = 2;
    if (ord($der[1]) & 0x80) {
        $off += ord($der[1]) & 0x7f;
    }
    $off++;
    $rl = ord($der[$off++]);
    $r = substr($der, $off, $rl);
    $off += $rl;
    $off++;
    $sl = ord($der[$off++]);
    $s = substr($der, $off, $sl);
    return gsa_wp_pad32(ltrim($r, "\0")) . gsa_wp_pad32(ltrim($s, "\0"));
}

function gsa_wp_vapid_header($endpoint, $vapid, $now = null)
{
    $now = $now ?: time();
    $p = parse_url($endpoint);
    $aud = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    $head = gsa_wp_b64u_enc(json_encode(array('typ' => 'JWT', 'alg' => 'ES256')));
    $claims = gsa_wp_b64u_enc(json_encode(array('aud' => $aud, 'exp' => $now + 12 * 3600, 'sub' => $vapid['sub']), JSON_UNESCAPED_SLASHES));
    $key = openssl_pkey_get_private(gsa_wp_priv_pem($vapid['d'], $vapid['pub']));
    if (!$key || !openssl_sign($head . '.' . $claims, $der, $key, OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('VAPID signing failed');
    }
    $jwt = $head . '.' . $claims . '.' . gsa_wp_b64u_enc(gsa_wp_der_to_raw($der));
    return 'vapid t=' . $jwt . ', k=' . gsa_wp_b64u_enc($vapid['pub']);
}

// RFC 8291 + RFC 8188: one aes128gcm record.
function gsa_wp_encrypt($payload, $uaPub, $auth, $eph = null, $salt = null)
{
    if (strlen($uaPub) !== 65 || strlen($auth) !== 16) {
        throw new InvalidArgumentException('Bad subscription keys');
    }
    $eph = $eph ?: gsa_wp_new_ec();
    $peer = openssl_pkey_get_public(gsa_wp_pub_pem($uaPub));
    if (!$peer) {
        throw new InvalidArgumentException('Bad p256dh key');
    }
    $secret = openssl_pkey_derive($peer, $eph['key'], 32);
    if ($secret === false || strlen($secret) !== 32) {
        throw new RuntimeException('ECDH failed');
    }
    $ikm = hash_hkdf('sha256', $secret, 32, "WebPush: info\0" . $uaPub . $eph['pub'], $auth);
    $salt = $salt ?: random_bytes(16);
    $cek = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt);
    $tag = '';
    $ct = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
    if ($ct === false) {
        throw new RuntimeException('Encryption failed');
    }
    return $salt . pack('N', 4096) . chr(65) . $eph['pub'] . $ct . $tag;
}

// Only real browser push services, so a stored endpoint can never point the
// server at an arbitrary URL (no SSRF through the subscribe route).
function gsa_wp_endpoint_ok($url)
{
    $p = parse_url((string) $url);
    if (!$p || ($p['scheme'] ?? '') !== 'https' || empty($p['host']) || strlen($url) > 1024) {
        return false;
    }
    $host = strtolower($p['host']);
    $allowed = array('fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'push.apple.com');
    foreach ($allowed as $a) {
        if ($host === $a || substr($host, -strlen('.' . $a)) === '.' . $a) {
            return true;
        }
    }
    if (preg_match('/(^|\.)notify\.windows\.com$/', $host)) {
        return true;
    }
    $extra = getenv('GS_PUSH_EXTRA_HOST');
    return $extra && $host === strtolower($extra); // tests only
}

function gsa_wp_post($endpoint, $body, $headers)
{
    if (!empty($GLOBALS['GSA_WP_POST_STUB']) && is_callable($GLOBALS['GSA_WP_POST_STUB'])) {
        return call_user_func($GLOBALS['GSA_WP_POST_STUB'], $endpoint, $body, $headers);
    }
    $ch = curl_init($endpoint);
    $h = array();
    foreach ($headers as $k => $v) {
        $h[] = $k . ': ' . $v;
    }
    curl_setopt_array($ch, array(
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => $h,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS | (getenv('GS_PUSH_EXTRA_HOST') ? CURLPROTO_HTTP : 0),
    ));
    $resp = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return array('code' => $code, 'body' => is_string($resp) ? substr($resp, 0, 300) : '');
}

// Payload: plain JSON the service worker shows. No ads, no outbound links: the
// click opens the app's local news panel.
function gsa_wp_send($sub, $message, $vapid, $opts = array())
{
    $payload = json_encode($message, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $body = gsa_wp_encrypt($payload, gsa_wp_b64u_dec($sub['k']['p256dh']), gsa_wp_b64u_dec($sub['k']['auth']));
    $headers = array(
        'Content-Type' => 'application/octet-stream',
        'Content-Encoding' => 'aes128gcm',
        'TTL' => (string) ($opts['ttl'] ?? 3600),
        'Urgency' => $opts['urgency'] ?? 'normal',
        'Authorization' => gsa_wp_vapid_header($sub['e'], $vapid),
    );
    if (!empty($opts['topic'])) {
        $headers['Topic'] = substr(preg_replace('/[^A-Za-z0-9_-]/', '', $opts['topic']), 0, 32);
    }
    return gsa_wp_post($sub['e'], $body, $headers);
}

// ---- Subscription store (data/localnews/push-subs.json, flock) ----------------

function gsa_wp_store_file()
{
    return gsa_ln_dir() . '/push-subs.json';
}

function gsa_wp_with_store($fn)
{
    $file = gsa_wp_store_file();
    $lock = fopen($file . '.lock', 'c');
    flock($lock, LOCK_EX);
    try {
        $subs = gsa_ln_read($file) ?: array();
        $out = $fn($subs);
        if ($out['save'] ?? false) {
            gsa_ln_write($file, $subs);
        }
        return $out['result'] ?? null;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function gsa_wp_id($endpoint)
{
    return substr(hash('sha256', (string) $endpoint), 0, 24);
}

function gsa_wp_clean_prefs($p)
{
    $p = is_array($p) ? $p : array();
    $tz = (string) ($p['tz'] ?? 'America/Chicago');
    if (!in_array($tz, timezone_identifiers_list(), true)) {
        $tz = 'America/Chicago';
    }
    $hour = function ($v, $d) {
        return is_numeric($v) && (int) $v >= 0 && (int) $v <= 23 ? (int) $v : $d;
    };
    $cap = (int) ($p['cap'] ?? 3);
    return array(
        'tz' => $tz,
        'qs' => $hour($p['quietStart'] ?? null, 22),
        'qe' => $hour($p['quietEnd'] ?? null, 7),
        'cap' => in_array($cap, array(1, 3, 5, 10), true) ? $cap : 3,
        'sev' => !isset($p['severeInQuiet']) || !empty($p['severeInQuiet']),
    );
}

function gsa_wp_subscribe($input, $now = null)
{
    $now = $now ?: time();
    $s = $input['subscription'] ?? null;
    $endpoint = is_array($s) ? (string) ($s['endpoint'] ?? '') : '';
    $p256 = is_array($s) ? (string) ($s['keys']['p256dh'] ?? '') : '';
    $auth = is_array($s) ? (string) ($s['keys']['auth'] ?? '') : '';
    if (!gsa_wp_endpoint_ok($endpoint)) {
        return array(400, array('ok' => false, 'error' => 'Unsupported push service.'));
    }
    if (strlen(gsa_wp_b64u_dec($p256)) !== 65 || strlen(gsa_wp_b64u_dec($auth)) !== 16) {
        return array(400, array('ok' => false, 'error' => 'Bad subscription keys.'));
    }
    $replace = isset($input['replaces']) ? gsa_wp_id((string) $input['replaces']) : null;
    $area = gsa_ln_area_from_request($input);
    $prefsIn = $input['prefs'] ?? null;
    if (!$area && $replace) {
        // pushsubscriptionchange from the service worker: keep the old area and settings.
        $old = (gsa_ln_read(gsa_wp_store_file()) ?: array())[$replace] ?? null;
        if ($old) {
            $area = gsa_ln_area_from_key($old['a']);
            $prefsIn = $prefsIn ?: array('tz' => $old['p']['tz'], 'quietStart' => $old['p']['qs'], 'quietEnd' => $old['p']['qe'], 'cap' => $old['p']['cap'], 'severeInQuiet' => $old['p']['sev']);
        }
    }
    if (!$area) {
        return array(400, array('ok' => false, 'error' => 'Turn on local news first so we know your area.'));
    }
    $prefs = gsa_wp_clean_prefs($prefsIn ?: array());
    $id = gsa_wp_id($endpoint);
    return gsa_wp_with_store(function (&$subs) use ($id, $endpoint, $p256, $auth, $area, $prefs, $now, $replace) {
        $old = $subs[$id] ?? ($replace && isset($subs[$replace]) ? $subs[$replace] : null);
        if ($replace && $replace !== $id) {
            unset($subs[$replace]);
        }
        if (!$old && count($subs) >= GSA_WP_MAX_SUBS) {
            return array('save' => false, 'result' => array(503, array('ok' => false, 'error' => 'Notifications are full right now. Try again later.')));
        }
        $subs[$id] = array(
            'e' => $endpoint,
            'k' => array('p256dh' => $p256, 'auth' => $auth),
            'a' => $area['key'],
            'p' => $prefs,
            'c' => $old['c'] ?? $now,
            'sent' => $old['sent'] ?? array(),
            'day' => $old['day'] ?? '',
            'n' => $old['n'] ?? 0,
            'last' => $old['last'] ?? 0,
            'fail' => 0,
        );
        return array('save' => true, 'result' => array(200, array('ok' => true, 'area' => array('key' => $area['key'], 'name' => $area['name']), 'prefs' => $prefs)));
    });
}

function gsa_wp_unsubscribe($endpoint)
{
    $id = gsa_wp_id($endpoint);
    return gsa_wp_with_store(function (&$subs) use ($id) {
        $had = isset($subs[$id]);
        unset($subs[$id]);
        return array('save' => $had, 'result' => $had);
    });
}

function gsa_wp_json_body()
{
    $raw = file_get_contents('php://input', false, null, 0, 8192);
    $v = json_decode((string) $raw, true);
    return is_array($v) ? $v : array();
}

function gsa_wp_same_origin()
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return true; // same-origin fetch from older browsers omits it on POST rarely; keys are still required
    }
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $p = parse_url($origin);
    return $p && isset($p['host']) && strtolower($p['host'] . (isset($p['port']) ? ':' . $p['port'] : '')) === strtolower($host);
}

function gsa_wp_routes($path, $method)
{
    if ($path === '/api/push/key' && $method === 'GET') {
        $v = gsa_wp_vapid();
        json_out(200, array('ok' => true, 'enabled' => (bool) $v, 'key' => $v ? gsa_wp_b64u_enc($v['pub']) : null));
    }
    if (strncmp($path, '/api/push/', 10) === 0 && $method === 'POST') {
        if (!gsa_wp_same_origin()) {
            json_out(403, array('ok' => false, 'error' => 'Wrong origin.'));
        }
        $in = gsa_wp_json_body();
        if ($path === '/api/push/subscribe') {
            if (!gsa_wp_vapid()) {
                json_out(503, array('ok' => false, 'error' => 'Notifications are not switched on here yet.'));
            }
            list($code, $out) = gsa_wp_subscribe($in);
            json_out($code, $out);
        }
        if ($path === '/api/push/unsubscribe') {
            gsa_wp_unsubscribe((string) ($in['endpoint'] ?? ''));
            json_out(200, array('ok' => true));
        }
        if ($path === '/api/push/test') {
            json_out(200, gsa_wp_test((string) ($in['endpoint'] ?? '')));
        }
    }
}

// One confirmation message to a browser that just opted in (at most once a minute).
function gsa_wp_test($endpoint, $now = null)
{
    $now = $now ?: time();
    $vapid = gsa_wp_vapid();
    if (!$vapid) {
        return array('ok' => false, 'error' => 'Notifications are not switched on here yet.');
    }
    $id = gsa_wp_id($endpoint);
    $sub = gsa_wp_with_store(function (&$subs) use ($id, $now) {
        if (!isset($subs[$id]) || ($now - (int) ($subs[$id]['tested'] ?? 0)) < 60) {
            return array('save' => false, 'result' => null);
        }
        $subs[$id]['tested'] = $now;
        return array('save' => true, 'result' => $subs[$id]);
    });
    if (!$sub) {
        return array('ok' => false, 'error' => 'Not subscribed, or tested less than a minute ago.');
    }
    $area = gsa_ln_area_from_key($sub['a']);
    $r = gsa_wp_send($sub, array(
        'title' => 'Global Status: local alerts are on',
        'body' => 'You will get breaking news and severe weather near ' . ($area ? $area['name'] : 'you') . '. Change or stop them any time in LOCAL NEWS.',
        'tag' => 'gs-local-test',
        'url' => '/?localnews=1',
        'ts' => $now,
    ), $vapid, array('ttl' => 600, 'urgency' => 'normal'));
    return array('ok' => $r['code'] >= 200 && $r['code'] < 300, 'code' => $r['code']);
}

// ---- Scheduled sender ---------------------------------------------------------

function gsa_wp_in_quiet($prefs, $now)
{
    try {
        $dt = new DateTime('@' . $now);
        $dt->setTimezone(new DateTimeZone($prefs['tz']));
    } catch (Exception $e) {
        return false;
    }
    $h = (int) $dt->format('G');
    $qs = (int) $prefs['qs'];
    $qe = (int) $prefs['qe'];
    if ($qs === $qe) {
        return false;
    }
    return $qs < $qe ? ($h >= $qs && $h < $qe) : ($h >= $qs || $h < $qe);
}

function gsa_wp_local_day($prefs, $now)
{
    try {
        $dt = new DateTime('@' . $now);
        $dt->setTimezone(new DateTimeZone($prefs['tz']));
        return $dt->format('Y-m-d');
    } catch (Exception $e) {
        return gmdate('Y-m-d', $now);
    }
}

// Pick at most one item for one subscriber, or null. Pure (no I/O) for tests.
function gsa_wp_pick($sub, $items, $now)
{
    $prefs = $sub['p'];
    $sent = array_flip($sub['sent'] ?? array());
    $day = gsa_wp_local_day($prefs, $now);
    $todayCount = ($sub['day'] ?? '') === $day ? (int) $sub['n'] : 0;
    $quiet = gsa_wp_in_quiet($prefs, $now);
    foreach ($items as $it) {
        if (empty($it['breaking']) || !empty($it['listOnly']) || isset($sent[$it['id']])) {
            continue;
        }
        if ($now - (int) $it['t'] > GSA_WP_MAX_AGE) {
            continue;
        }
        $lifeSafety = $it['src'] === 'nws' && (int) $it['sev'] >= 4;
        if ($quiet && !($lifeSafety && !empty($prefs['sev']))) {
            continue;
        }
        if (!$lifeSafety) {
            if ($todayCount >= (int) $prefs['cap']) {
                continue;
            }
            if ($now - (int) ($sub['last'] ?? 0) < GSA_WP_MIN_GAP) {
                continue;
            }
        }
        return $it;
    }
    return null;
}

function gsa_wp_message($it, $areaName)
{
    $label = array('nws' => 'Weather alert', 'usgs' => 'Earthquake', 'gdelt' => 'Local news', 'google-news' => 'Local news');
    $title = ($label[$it['src']] ?? 'Local news') . ' near ' . $areaName;
    if ($it['src'] === 'nws' && !empty($it['e'])) {
        $title = $it['e'] . ' · ' . $areaName;
    }
    $body = $it['h'];
    $bits = array();
    if (!empty($it['o'])) {
        $bits[] = $it['o'];
    }
    if ((int) $it['km'] > 0) {
        $bits[] = round($it['km'] / 1.609) . ' mi away';
    }
    if ($bits) {
        $body .= ' (' . implode(', ', $bits) . ')';
    }
    return array(
        'title' => mb_substr($title, 0, 90),
        'body' => mb_substr($body, 0, 240),
        'tag' => 'gs-' . preg_replace('/[^a-z0-9]/i', '', $it['id']),
        'url' => '/?localnews=1&item=' . rawurlencode($it['id']),
        'ts' => (int) $it['t'],
        'sev' => (int) $it['sev'],
    );
}

function gsa_wp_run($opts = array())
{
    $now = $opts['now'] ?? time();
    $vapid = $opts['vapid'] ?? gsa_wp_vapid();
    $dry = !empty($opts['dry']) || getenv('GS_PUSH_DRY_RUN') === '1';
    if (!$vapid) {
        return array('ok' => true, 'skipped' => true, 'reason' => 'no VAPID keys');
    }
    $subs = gsa_ln_read(gsa_wp_store_file()) ?: array();
    $byArea = array();
    foreach ($subs as $id => $s) {
        $byArea[$s['a']][] = $id;
    }
    $stats = array('ok' => true, 'subs' => count($subs), 'areas' => count($byArea), 'sent' => 0, 'dry' => $dry, 'gone' => 0, 'errors' => 0, 'log' => array());
    $updates = array();
    foreach ($byArea as $key => $ids) {
        $area = gsa_ln_area_from_key($key);
        if (!$area) {
            continue;
        }
        $feed = $opts['feeds'][$key] ?? gsa_ln_feed($area, $now);
        $items = $feed['items'] ?? array();
        foreach ($ids as $id) {
            $sub = $subs[$id];
            $it = gsa_wp_pick($sub, $items, $now);
            if (!$it) {
                continue;
            }
            $msg = gsa_wp_message($it, $area['name']);
            $code = 0;
            if ($dry) {
                $stats['log'][] = array('area' => $key, 'item' => $it['id'], 'title' => $msg['title']);
                $code = 201;
            } else {
                try {
                    $urgent = $it['src'] === 'nws' && (int) $it['sev'] >= 3;
                    $r = gsa_wp_send($sub, $msg, $vapid, array('ttl' => $urgent ? 1800 : 3600, 'urgency' => $urgent ? 'high' : 'normal', 'topic' => $msg['tag']));
                    $code = (int) $r['code'];
                } catch (Throwable $e) {
                    $code = 0;
                }
            }
            $updates[$id] = array('code' => $code, 'item' => $it['id'], 'day' => gsa_wp_local_day($sub['p'], $now), 'life' => $it['src'] === 'nws' && (int) $it['sev'] >= 4);
            if ($code >= 200 && $code < 300) {
                $stats['sent']++;
            } elseif ($code === 404 || $code === 410) {
                $stats['gone']++;
            } else {
                $stats['errors']++;
            }
        }
    }
    if ($updates && !$dry) {
        gsa_wp_with_store(function (&$all) use ($updates, $now) {
            foreach ($updates as $id => $u) {
                if (!isset($all[$id])) {
                    continue;
                }
                if ($u['code'] === 404 || $u['code'] === 410) {
                    unset($all[$id]);
                    continue;
                }
                if ($u['code'] >= 200 && $u['code'] < 300) {
                    $s = &$all[$id];
                    $s['sent'][] = $u['item'];
                    $s['sent'] = array_slice($s['sent'], -200);
                    if (($s['day'] ?? '') !== $u['day']) {
                        $s['day'] = $u['day'];
                        $s['n'] = 0;
                    }
                    // Life-safety warnings do not use up the daily cap, but they
                    // do start the gap, so ordinary news does not pile on behind them.
                    if (!$u['life']) {
                        $s['n'] = (int) $s['n'] + 1;
                    }
                    $s['last'] = $now;
                    $s['fail'] = 0;
                    unset($s);
                } else {
                    $all[$id]['fail'] = (int) ($all[$id]['fail'] ?? 0) + 1;
                    if ($all[$id]['fail'] >= 10) {
                        unset($all[$id]);
                    }
                }
            }
            return array('save' => true);
        });
    }
    if (count($stats['log']) > 20) {
        $stats['log'] = array_slice($stats['log'], 0, 20);
    }
    return $stats;
}
