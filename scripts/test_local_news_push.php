<?php
// LOCAL NEWS + web push checks. No network: fetches and push POSTs are stubbed.
// Run: php scripts/test_local_news_push.php
// Cross-check of the encryption and VAPID JWT with Node's crypto:
//   node scripts/test_web_push_node.mjs

define('GSA_RUNNER', true);
require dirname(__DIR__) . '/globalstatus/router.php';
$GLOBALS['dataDir'] = sys_get_temp_dir() . '/gs-lnp-test-' . getmypid();
@mkdir($GLOBALS['dataDir'], 0755, true);

$failures = 0;
function t_eq($label, $got, $want)
{
    global $failures;
    if ($got !== $want) {
        $failures++;
        fwrite(STDERR, "FAIL $label\n got " . var_export($got, true) . "\n want " . var_export($want, true) . "\n");
        return;
    }
    echo "OK $label\n";
}

$now = strtotime('2026-12-14T18:00:00Z');

// ---- Areas: coarse point -> county, grid elsewhere --------------------------
$a = gsa_ln_area_for_point(35.8423, -90.7043);
t_eq('Jonesboro point maps to Craighead County', $a['key'], 'c:05031');
t_eq('anchor town is Jonesboro', $a['town'], 'Jonesboro');
t_eq('area name', $a['name'], 'Jonesboro, AR');
t_eq('area centroid is the county centroid, not the input', array($a['lat'], $a['lon']) !== array(35.8423, -90.7043), true);
$g = gsa_ln_area_for_point(51.5072, -0.1276);
t_eq('London is a 0.5 degree grid cell', $g['key'], 'g:51.5:0');
t_eq('bad key rejected', gsa_ln_area_from_key('c:99999'), null);
t_eq('junk key rejected', gsa_ln_area_from_key('../etc/passwd'), null);
t_eq('bad lat rejected', gsa_ln_area_for_point('x', 1), null);

// ---- Google News RSS parse ----------------------------------------------------
$rss = '<?xml version="1.0"?><rss><channel>'
    . '<item><title>Tornado warning issued for Craighead County - KAIT</title><link>https://news.google.com/rss/articles/abc</link><pubDate>' . gmdate('D, d M Y H:i:s', $now - 1200) . ' GMT</pubDate><source url="https://www.kait8.com">KAIT</source></item>'
    . '<item><title>Jane Doe Obituary (1939 - 2026) - Legacy</title><link>https://news.google.com/rss/articles/def</link><pubDate>' . gmdate('D, d M Y H:i:s', $now - 1200) . ' GMT</pubDate><source url="https://legacy.com">Legacy</source></item>'
    . '<item><title>Council approves budget - Jonesboro Sun</title><link>https://news.google.com/rss/articles/ghi</link><pubDate>' . gmdate('D, d M Y H:i:s', $now - 7200) . ' GMT</pubDate><source url="https://jonesborosun.com">Jonesboro Sun</source></item>'
    . '<item><title>Nuclear plant drill planned - KAIT</title><link>https://news.google.com/rss/articles/jkl</link><pubDate>' . gmdate('D, d M Y H:i:s', $now - 600) . ' GMT</pubDate><source url="https://www.kait8.com">KAIT</source></item>'
    . '<item><title>Tornado warning issued for Craighead County today - KAIT</title><link>https://news.google.com/rss/articles/dup</link><pubDate>' . gmdate('D, d M Y H:i:s', $now - 1300) . ' GMT</pubDate><source url="https://www.kait8.com">KAIT</source></item>'
    . '</channel></rss>';
$gn = gsa_ln_parse_google($rss, $a, $now);
t_eq('obituary dropped, 4 kept', count($gn), 4);
t_eq('outlet suffix stripped', $gn[0]['h'], 'Tornado warning issued for Craighead County');
t_eq('outlet kept', $gn[0]['o'], 'KAIT');

// ---- Merge: dedupe, rank, breaking, list-only ---------------------------------
$nws = array(gsa_ln_nws_item(array('e' => 'Tornado Warning', 's' => 'Extreme', 'h' => 'Tornado Warning issued December 14 at 11:50AM CST', 'u' => 'https://api.weather.gov/alerts/x', 't' => $now - 300), $a, $now));
$quake = array(array('id' => 'eq:1', 'src' => 'usgs', 'kind' => 'quake', 'h' => 'M4.2 earthquake - 10 km N of Marked Tree, AR', 'o' => 'USGS', 'u' => '', 't' => $now - 900, 'lat' => 35.6, 'lon' => -90.4, 'km' => 38, 'sev' => 2, 'mag' => 4.2, 'where' => ''));
$items = gsa_ln_merge(array($nws, $quake, $gn), $now);
t_eq('near-duplicate tornado headline merged', count($items), 5);
t_eq('NWS Extreme warning ranks first', $items[0]['src'], 'nws');
t_eq('NWS Extreme warning is breaking', $items[0]['breaking'], true);
$byId = array();
foreach ($items as $it) {
    $byId[$it['id']] = $it;
}
t_eq('M4.2 at 38 km is breaking', $byId['eq:1']['breaking'], true);
$nuke = null;
$budget = null;
foreach ($items as $it) {
    if (strpos($it['h'], 'Nuclear') === 0) {
        $nuke = $it;
    }
    if (strpos($it['h'], 'Council') === 0) {
        $budget = $it;
    }
}
t_eq('nuclear headline is list-only', $nuke['listOnly'], true);
t_eq('nuclear headline never breaking', $nuke['breaking'], false);
t_eq('budget story is not breaking', $budget['breaking'], false);

// ---- Quiet hours, caps, gap -----------------------------------------------------
$sub = array('p' => gsa_wp_clean_prefs(array('tz' => 'America/Chicago', 'quietStart' => 22, 'quietEnd' => 7, 'cap' => 3)), 'sent' => array(), 'day' => '', 'n' => 0, 'last' => 0);
$noon = strtotime('2026-12-14T18:00:00Z');   // 12:00 Chicago
$night = strtotime('2026-12-15T05:00:00Z');  // 23:00 Chicago
t_eq('noon Chicago is not quiet', gsa_wp_in_quiet($sub['p'], $noon), false);
t_eq('11 pm Chicago is quiet', gsa_wp_in_quiet($sub['p'], $night), true);
$pick = gsa_wp_pick($sub, $items, $noon);
t_eq('picks the NWS warning first', $pick['src'], 'nws');
$sub2 = $sub;
$sub2['sent'] = array($pick['id']);
$sub2['last'] = $noon - 60;
$sub2['day'] = '2026-12-14';
$sub2['n'] = 1;
t_eq('30 min gap blocks the quake', gsa_wp_pick($sub2, $items, $noon), null);
$sub2['last'] = $noon - 3600;
$next = gsa_wp_pick($sub2, $items, $noon);
t_eq('after the gap the next breaking item goes', $next !== null && $next['id'] !== $pick['id'], true);
$sub2['n'] = 3;
t_eq('daily cap blocks non-life-safety', gsa_wp_pick($sub2, $items, $noon), null);
$nightItems = $items;
foreach ($nightItems as $k => $it) {
    $nightItems[$k]['t'] = $night - 300;
}
t_eq('quiet hours: Extreme NWS warning still allowed by default', gsa_wp_pick($sub, $nightItems, $night)['src'], 'nws');
$subQ = $sub;
$subQ['p']['sev'] = false;
t_eq('quiet hours with severe override off: nothing', gsa_wp_pick($subQ, $nightItems, $night), null);
t_eq('bad timezone falls back', gsa_wp_clean_prefs(array('tz' => 'Mars/Base'))['tz'], 'America/Chicago');
t_eq('cap clamps to allowed values', gsa_wp_clean_prefs(array('cap' => 999))['cap'], 3);
$msg = gsa_wp_message($items[0], $a['name']);
t_eq('message opens the app, no outside link', strpos($msg['url'], '/?localnews=1') === 0, true);
t_eq('message title', $msg['title'], 'Tornado Warning · Jonesboro, AR');

// ---- Endpoint allowlist -------------------------------------------------------
t_eq('FCM allowed', gsa_wp_endpoint_ok('https://fcm.googleapis.com/fcm/send/abc'), true);
t_eq('Mozilla allowed', gsa_wp_endpoint_ok('https://updates.push.services.mozilla.com/wpush/v2/x'), true);
t_eq('Apple allowed', gsa_wp_endpoint_ok('https://web.push.apple.com/QAbc'), true);
t_eq('http refused', gsa_wp_endpoint_ok('http://fcm.googleapis.com/x'), false);
t_eq('internal host refused', gsa_wp_endpoint_ok('https://169.254.169.254/latest'), false);
t_eq('lookalike refused', gsa_wp_endpoint_ok('https://fcm.googleapis.com.evil.example/x'), false);

// ---- Crypto round trip (PHP plays the browser) ----------------------------------
function t_decrypt($body, $uaKey, $uaPub, $auth)
{
    $salt = substr($body, 0, 16);
    $idlen = ord($body[20]);
    $asPub = substr($body, 21, $idlen);
    $ct = substr($body, 21 + $idlen);
    $peer = openssl_pkey_get_public(gsa_wp_pub_pem($asPub));
    $secret = openssl_pkey_derive($peer, $uaKey, 32);
    $ikm = hash_hkdf('sha256', $secret, 32, "WebPush: info\0" . $uaPub . $asPub, $auth);
    $cek = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt);
    $pt = openssl_decrypt(substr($ct, 0, -16), 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, substr($ct, -16));
    return $pt === false ? false : rtrim($pt, "\x02\0");
}
$ua = gsa_wp_new_ec();
$auth = random_bytes(16);
$body = gsa_wp_encrypt('{"title":"hi"}', $ua['pub'], $auth);
t_eq('record size header is 4096', unpack('N', substr($body, 16, 4))[1], 4096);
t_eq('aes128gcm round trip', t_decrypt($body, $ua['key'], $ua['pub'], $auth), '{"title":"hi"}');

// VAPID: header shape and signature verifies with the public key.
$v = gsa_wp_generate_vapid();
putenv('GS_VAPID_PUBLIC=' . $v['public']);
putenv('GS_VAPID_PRIVATE=' . $v['private']);
putenv('GS_VAPID_SUBJECT=mailto:test@example.com');
$vap = gsa_wp_vapid();
t_eq('VAPID keys load from env', is_array($vap), true);
$hdr = gsa_wp_vapid_header('https://fcm.googleapis.com/fcm/send/abc', $vap, $now);
t_eq('vapid header shape', (bool) preg_match('/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/', $hdr), true);
preg_match('/t=([\w-]+)\.([\w-]+)\.([\w-]+)/', $hdr, $m);
$claims = json_decode(gsa_wp_b64u_dec($m[2]), true);
t_eq('aud is the push origin', $claims['aud'], 'https://fcm.googleapis.com');
$raw = gsa_wp_b64u_dec($m[3]);
// raw r||s -> DER for openssl_verify
$int = function ($x) { $x = ltrim($x, "\0"); if (ord($x[0]) & 0x80) { $x = "\0" . $x; } return "\x02" . chr(strlen($x)) . $x; };
$seq = $int(substr($raw, 0, 32)) . $int(substr($raw, 32));
$der = "\x30" . chr(strlen($seq)) . $seq;
t_eq('ES256 signature verifies', openssl_verify($m[1] . '.' . $m[2], $der, openssl_pkey_get_public(gsa_wp_pub_pem($vap['pub'])), OPENSSL_ALGO_SHA256), 1);

// ---- Subscribe, send, prune (POST stubbed) --------------------------------------
$sent = array();
$GLOBALS['GSA_WP_POST_STUB'] = function ($endpoint, $body, $headers) use (&$sent) {
    $sent[] = array('e' => $endpoint, 'h' => $headers, 'len' => strlen($body));
    return array('code' => strpos($endpoint, 'gone') !== false ? 410 : 201, 'body' => '');
};
$ua2 = gsa_wp_new_ec();
$mk = function ($ep) use ($ua2) {
    return array('subscription' => array('endpoint' => $ep, 'keys' => array('p256dh' => gsa_wp_b64u_enc($ua2['pub']), 'auth' => gsa_wp_b64u_enc(random_bytes(16)))), 'lat' => 35.8, 'lon' => -90.6, 'prefs' => array('tz' => 'America/Chicago'));
};
list($code, $out) = gsa_wp_subscribe($mk('https://fcm.googleapis.com/fcm/send/live1'), $noon);
t_eq('subscribe ok', $code, 200);
t_eq('subscribe stores the county key only', $out['area']['key'], 'c:05031');
gsa_wp_subscribe($mk('https://fcm.googleapis.com/fcm/send/gone1'), $noon);
list($code) = gsa_wp_subscribe($mk('https://evil.example/x'), $noon);
t_eq('subscribe refuses unknown push host', $code, 400);
$rot = $mk('https://fcm.googleapis.com/fcm/send/rotated1');
unset($rot['lat'], $rot['lon'], $rot['prefs']);
$rot['replaces'] = 'https://fcm.googleapis.com/fcm/send/gone1';
gsa_wp_subscribe($mk('https://fcm.googleapis.com/fcm/send/old1') + array('prefs' => array('cap' => 5)), $noon);
$rot['replaces'] = 'https://fcm.googleapis.com/fcm/send/old1';
list($code, $out) = gsa_wp_subscribe($rot, $noon);
t_eq('rotated subscription keeps the old area', array($code, $out['area']['key']), array(200, 'c:05031'));
t_eq('old endpoint replaced', gsa_wp_unsubscribe('https://fcm.googleapis.com/fcm/send/old1'), false);
gsa_wp_unsubscribe('https://fcm.googleapis.com/fcm/send/rotated1');
$stored = json_decode(file_get_contents(gsa_wp_store_file()), true);
$row = reset($stored);
t_eq('stored row has no lat/lon', isset($row['lat']) || isset($row['lon']) || strpos(json_encode($row), '35.8') !== false, false);
$run = gsa_wp_run(array('now' => $noon, 'vapid' => $vap, 'feeds' => array('c:05031' => array('items' => $items))));
t_eq('sent to the live browser', $run['sent'], 1);
t_eq('gone browser counted', $run['gone'], 1);
t_eq('urgency high for NWS warning', $sent[0]['h']['Urgency'], 'high');
t_eq('aes128gcm header', $sent[0]['h']['Content-Encoding'], 'aes128gcm');
$stored = json_decode(file_get_contents(gsa_wp_store_file()), true);
t_eq('410 subscription pruned', count($stored), 1);
$run2 = gsa_wp_run(array('now' => $noon + 60, 'vapid' => $vap, 'feeds' => array('c:05031' => array('items' => $items))));
t_eq('same item never sent twice; gap holds the rest', $run2['sent'], 0);
$dry = gsa_wp_run(array('now' => $noon + 7200, 'vapid' => $vap, 'dry' => true, 'feeds' => array('c:05031' => array('items' => $items))));
t_eq('dry run logs, sends nothing', array($dry['sent'], count($sent)), array(1, 2));
t_eq('unsubscribe', gsa_wp_unsubscribe('https://fcm.googleapis.com/fcm/send/live1'), true);
putenv('GS_VAPID_PUBLIC');
putenv('GS_VAPID_PRIVATE');
t_eq('sender skips without keys', gsa_wp_run(array('now' => $noon))['skipped'] ?? false, true);

// Clean up this run's temp directory only.
foreach (glob($GLOBALS['dataDir'] . '/localnews/*') ?: array() as $f) {
    @unlink($f);
}
@rmdir($GLOBALS['dataDir'] . '/localnews');
@rmdir($GLOBALS['dataDir']);

echo $failures ? "\n$failures FAILED\n" : "\nALL OK\n";
exit($failures ? 1 : 0);
