<?php
// LIVE GLOBAL NEWS (GDELT) for the News category (gdelt-news.js) and the bottom ticker (news-ticker.js).
//
// GET /api/gdelt-news  -> compact JSON of physical-violence news events from the last 24 h.
//
// Source: GDELT 2.0 (https://www.gdeltproject.org/), 15-minute files listed by
// lastupdate.txt. No key. The server fetches and caches them in data/ (blocked
// from the web), so browsers never contact GDELT. The cache refreshes at most
// every 15 minutes, on demand when a visitor asks and the cache is older.
// Only one refresh runs at a time; other visitors get the cached copy.
//
// Keeps EventRootCode 18 (assault), 19 (fight) and 20 (mass violence). Merges
// rows from the same article (same SOURCEURL) and stories about the same place
// and event type within 6 hours. Headlines from the last ~3 h use the real page
// title from the matching GKG file (<PAGE_TITLE> in V2EXTRASXML); older items use
// a cleaned title made from the article URL. Headlines that do not look like
// violence, conflict, crime or a disaster with casualties are dropped (gn2 filter).

defined('GSA_GN_TTL') || define('GSA_GN_TTL', 900);
defined('GSA_GN_KEEP') || define('GSA_GN_KEEP', 86400);
defined('GSA_GN_TITLE_WINDOW') || define('GSA_GN_TITLE_WINDOW', 3 * 3600 + 900);
defined('GSA_GN_MERGE_WINDOW') || define('GSA_GN_MERGE_WINDOW', 6 * 3600);
defined('GSA_GN_BUDGET') || define('GSA_GN_BUDGET', 22.0); // seconds per refresh

// Cache format version. Bump when the output changes shape or filtering, so a
// news.json written by the previous code is rebuilt (or re-filtered) at once.
defined('GSA_GN_FORMAT') || define('GSA_GN_FORMAT', 2);

// Headline word filter (gn2): GDELT's event codes are noisy, so an item is shown
// only when its headline looks like violence, conflict, crime or a disaster with
// casualties. Applies to real page titles and to titles made from the URL, for
// both the News layer and the ticker.
//   1. A headline made by us from the event type ("Small arms fire reported in
//      ...") is kept: it names a violence event and has no article words.
//   2. Otherwise the headline must contain a word from the include list.
//   3. Headlines with an exclude word (cyber, shutdown, movies, ...) are dropped,
//      unless they also contain a strong word (killed, shooting, massacre, ...).
function gsa_gn_include_words()
{
    return array(
        'kill', 'kills', 'killed', 'killing', 'killer', 'killers', 'dead', 'deadly', 'death', 'deaths', 'dies',
        'died', 'shoot', 'shoots', 'shooting', 'shootings', 'shot', 'shots', 'shooter', 'gunshot', 'gunfire',
        'gunman', 'gunmen', 'gunned', 'attack', 'attacks', 'attacked', 'attacker', 'attackers', 'strike', 'strikes',
        'struck', 'airstrike', 'airstrikes', 'shelling', 'shelled', 'shells', 'bomb', 'bombs', 'bombed', 'bombing',
        'bombings', 'explosion', 'explosions', 'exploded', 'blast', 'blasts', 'ied', 'missile', 'missiles',
        'rocket attack', 'drone attack', 'drone strike', 'clash', 'clashes', 'clashed', 'fighting', 'fight',
        'fights', 'fought', 'battle', 'battles', 'troops', 'soldiers', 'militant', 'militants', 'insurgent',
        'insurgents', 'insurgency', 'militia', 'rebel', 'rebels', 'stab', 'stabs', 'stabbed', 'stabbing', 'knife',
        'machete', 'murder', 'murders', 'murdered', 'murderer', 'homicide', 'slain', 'slaying', 'massacre',
        'massacres', 'slaughter', 'genocide', 'hostage', 'hostages', 'kidnap', 'kidnaps', 'kidnapped', 'kidnapping',
        'abduct', 'abducted', 'abduction', 'abductions', 'captive', 'assault', 'assaults', 'assaulted', 'assaulting',
        'beating', 'beaten', 'beat', 'bashed', 'punched', 'rape', 'raped', 'rapes', 'molest', 'molested',
        'sexual abuse', 'raid', 'raids', 'raided', 'war', 'wars', 'warfare', 'wartime', 'invasion', 'invade',
        'combat', 'terror', 'terrorism', 'terrorist', 'terrorists', 'casualties', 'casualty', 'casualities',
        'wounded', 'injured', 'injures', 'injuries', 'riot', 'riots', 'rioting', 'unrest', 'violence', 'violent',
        'bloodshed', 'bloody', 'brutal', 'ambush', 'ambushed', 'executed', 'execution', 'executions', 'martyred',
        'body found', 'bodies', 'found dead', 'torture', 'tortured', 'shot dead', 'armed', 'gun', 'guns', 'sniper',
        'artillery', 'shell', 'offensive', 'occupation', 'occupier', 'occupiers', 'crash kills', 'suicide bomb',
        'car bomb', 'threat', 'threats', 'threatened', 'threaten', 'gang', 'gangs', 'bandits', 'bandit', 'thugs',
        'thug', 'police shoot', 'officer involved', 'injuring', 'takes control', 'take control', 'assassinat',
        'assassinated', 'wound', 'wounds', 'open fire', 'opened fire', 'opens fire', 'fires on', 'fired on',
        'fire on', 'gunpoint', 'home invasion', 'carjack', 'carjacking', 'robbery', 'robberies', 'robbed',
        'thrashes', 'thrashed', 'kicking', 'slapped', 'stoned', 'firearms', 'firearm', 'small arms', 'coup', 'arson'
    );
}

function gsa_gn_strong_words()
{
    return array(
        'kill', 'killed', 'kills', 'killing', 'dead', 'deadly', 'death', 'deaths', 'murder', 'murdered', 'shooting',
        'shot', 'stabbed', 'stabbing', 'massacre', 'bombing', 'explosion', 'blast', 'gunmen', 'gunman', 'hostage',
        'kidnapped', 'abducted', 'slain', 'wounded', 'injured', 'terror attack'
    );
}

function gsa_gn_exclude_words()
{
    return array(
        'dies aged', 'died aged', 'has died at', 'diana death', 'brutal new problem', 'battle sewage',
        'extraction battle', 'addiction battle', 'cyber', 'cyberattack', 'cyberattacks', 'hacking', 'hacked',
        'shutdown', 'budget fight', 'budget fights', 'court fight', 'legal battle', 'photographer', 'photo shoot',
        'photoshoot', 'vitamin', 'movies', 'movie', 'film', 'films', 'netflix', 'trailer', 'series', 'sci fi',
        'sci-fi', 'album', 'concert', 'grammy', 'box office', 'airport strike', 'teacher strike', 'labor strike',
        'workers strike', 'strike action', 'obituar', 'shell be', 'time bomb', 'celebrity'
    );
}

// Words matched as the start of a word (assassinat -> assassination, assassinated).
function gsa_gn_stem_words()
{
    return array('assassinat', 'casualt', 'casualit', 'abduct', 'kidnap', 'massacre', 'stab', 'shoot', 'bomb');
}

function gsa_gn_word_rx($words)
{
    static $cache = array();
    $key = implode('|', $words);
    if (isset($cache[$key])) {
        return $cache[$key];
    }
    $stems = gsa_gn_stem_words();
    usort($words, function ($a, $b) { return strlen($b) <=> strlen($a); });
    $parts = array();
    foreach ($words as $w) {
        $parts[] = preg_quote($w, '/') . (in_array($w, $stems, true) ? '' : '(?![a-z])');
    }
    $cache[$key] = '/(?<![a-z])(?:' . implode('|', $parts) . ')/i';
    return $cache[$key];
}

function gsa_gn_generic_title($h)
{
    $labels = array_unique(array_values(gsa_gn_roots()));
    $labels[] = 'Violence';
    $rx = '/^(?:' . implode('|', array_map(function ($l) { return preg_quote($l, '/'); }, $labels)) . ') reported in /i';
    return (bool) preg_match($rx, (string) $h);
}

function gsa_gn_headline_ok($h)
{
    $h = trim((string) $h);
    if ($h === '') {
        return false;
    }
    if (gsa_gn_generic_title($h)) {
        return true;
    }
    if (!preg_match(gsa_gn_word_rx(gsa_gn_include_words()), $h)) {
        return false;
    }
    if (preg_match(gsa_gn_word_rx(gsa_gn_exclude_words()), $h) && !preg_match(gsa_gn_word_rx(gsa_gn_strong_words()), $h)) {
        return false;
    }
    return true;
}

function gsa_gn_filter_items($items)
{
    $out = array();
    foreach ((array) $items as $it) {
        if (is_array($it) && gsa_gn_headline_ok(isset($it['h']) ? $it['h'] : '')) {
            $out[] = $it;
        }
    }
    return $out;
}

function gsa_gn_dir()
{
    global $dataDir;
    $d = $dataDir . '/gdelt';
    if (!is_dir($d)) {
        @mkdir($d, 0755, true);
    }
    return $d;
}

function gsa_gn_get($url, $timeout = 20)
{
    // data.gdeltproject.org drops plain-HTTP downloads from some networks, and its
    // HTTPS name does not always serve the newest file yet. Try, in order:
    // HTTPS, the Google Cloud Storage address of the same file, then HTTP.
    $urls = array();
    $https = preg_replace('#^http://#', 'https://', $url);
    $urls[] = $https;
    if (preg_match('#^https://data\.gdeltproject\.org/(gdeltv2/.+)$#', $https, $m)) {
        $urls[] = 'https://storage.googleapis.com/data.gdeltproject.org/' . $m[1];
    }
    $urls[] = preg_replace('#^https://#', 'http://', $url);
    foreach ($urls as $u) {
        // FrankenPHP poller (poll-runner.php) defines GSA_GN_GAP: at least that
        // many seconds between GDELT downloads, to stay gentle on their servers.
        if (defined('GSA_GN_GAP') && GSA_GN_GAP > 0) {
            static $gsaGnLast = 0.0;
            $wait = $gsaGnLast + GSA_GN_GAP - microtime(true);
            if ($wait > 0) {
                usleep((int) ($wait * 1000000));
            }
            $gsaGnLast = microtime(true);
        }
        $body = null;
        $code = 0;
        if (function_exists('curl_init')) {
            $ch = curl_init($u);
            curl_setopt_array($ch, array(
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_MAXREDIRS => 3,
                CURLOPT_CONNECTTIMEOUT => 8,
                CURLOPT_TIMEOUT => $timeout,
                CURLOPT_USERAGENT => 'GlobalStatusApp/1.0 (globalstatus.app; GDELT news cache)',
            ));
            $body = curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            curl_close($ch);
        } else {
            $ctx = stream_context_create(array('http' => array('timeout' => $timeout, 'user_agent' => 'GlobalStatusApp/1.0')));
            $body = @file_get_contents($u, false, $ctx);
            if (isset($http_response_header[0]) && preg_match('#\s(\d{3})\s#', $http_response_header[0], $mm)) {
                $code = (int) $mm[1];
            }
        }
        if ($body !== false && $body !== null && $code >= 200 && $code < 300 && strlen($body) > 0) {
            return (string) $body;
        }
    }
    return null;
}

// Unzip the single file inside a GDELT .zip without needing the zip extension.
function gsa_gn_unzip($zip)
{
    if (!is_string($zip) || strlen($zip) < 30 || substr($zip, 0, 4) !== "PK\x03\x04") {
        return null;
    }
    $h = unpack('vmethod/Vcomp/Vuncomp/vnamelen/vextralen', substr($zip, 8, 2) . substr($zip, 18, 8) . substr($zip, 26, 4));
    $start = 30 + $h['namelen'] + $h['extralen'];
    $data = $h['comp'] > 0 ? substr($zip, $start, $h['comp']) : substr($zip, $start);
    if ((int) $h['method'] === 0) {
        return $data;
    }
    if ((int) $h['method'] !== 8) {
        return null;
    }
    $out = @gzinflate($data);
    if ($out === false && $h['comp'] <= 0) {
        // Sizes in a data descriptor: trim from the end until it inflates.
        $out = @gzinflate($data);
    }
    return $out === false ? null : $out;
}

function gsa_gn_stamp_time($stamp)
{
    $dt = DateTime::createFromFormat('YmdHis', $stamp, new DateTimeZone('UTC'));
    return $dt ? $dt->getTimestamp() : 0;
}

function gsa_gn_roots()
{
    return array(
        '18' => 'Assault',
        '180' => 'Assault',
        '181' => 'Abduction or hostage taking',
        '182' => 'Physical assault',
        '183' => 'Bombing',
        '184' => 'Use as human shield',
        '185' => 'Assassination attempt',
        '186' => 'Assassination',
        '19' => 'Fight',
        '190' => 'Military force',
        '191' => 'Blockade',
        '192' => 'Occupation of territory',
        '193' => 'Small arms fire',
        '194' => 'Artillery or tanks',
        '195' => 'Air strike',
        '196' => 'Ceasefire violation',
        '20' => 'Mass violence',
        '200' => 'Mass violence',
        '201' => 'Mass expulsion',
        '202' => 'Mass killing',
        '203' => 'Ethnic cleansing',
        '204' => 'Weapons of mass destruction',
    );
}

function gsa_gn_severity($code, $root)
{
    $code = (string) $code;
    if ($root === '20') {
        return 3;
    }
    if (in_array($code, array('183', '185', '186', '194', '195'), true)) {
        return 3;
    }
    if ($root === '19') {
        return 2;
    }
    return 1;
}

function gsa_gn_domain($url)
{
    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
    return preg_replace('/^(www|m|amp|mobile)\./', '', $host);
}

function gsa_gn_outlet($domain)
{
    $known = array(
        'bbc.co.uk' => 'BBC', 'bbc.com' => 'BBC', 'cnn.com' => 'CNN', 'nytimes.com' => 'The New York Times',
        'washingtonpost.com' => 'The Washington Post', 'theguardian.com' => 'The Guardian', 'reuters.com' => 'Reuters',
        'apnews.com' => 'AP', 'aljazeera.com' => 'Al Jazeera', 'npr.org' => 'NPR', 'foxnews.com' => 'Fox News',
        'nbcnews.com' => 'NBC News', 'cbsnews.com' => 'CBS News', 'abcnews.go.com' => 'ABC News', 'usatoday.com' => 'USA Today',
        'wsj.com' => 'The Wall Street Journal', 'dw.com' => 'DW', 'france24.com' => 'France 24', 'politico.com' => 'Politico',
        'newsweek.com' => 'Newsweek', 'independent.co.uk' => 'The Independent', 'dailymail.co.uk' => 'Daily Mail',
        'telegraph.co.uk' => 'The Telegraph', 'sky.com' => 'Sky News', 'news.sky.com' => 'Sky News', 'hindustantimes.com' => 'Hindustan Times',
        'timesofindia.indiatimes.com' => 'The Times of India', 'ndtv.com' => 'NDTV', 'scmp.com' => 'South China Morning Post',
        'straitstimes.com' => 'The Straits Times', 'japantimes.co.jp' => 'The Japan Times', 'kyivindependent.com' => 'The Kyiv Independent',
        'timesofisrael.com' => 'The Times of Israel', 'jpost.com' => 'The Jerusalem Post', 'haaretz.com' => 'Haaretz',
    );
    if (isset($known[$domain])) {
        return $known[$domain];
    }
    $parts = explode('.', $domain);
    $name = count($parts) >= 2 ? $parts[count($parts) - 2] : $domain;
    if (in_array($name, array('co', 'com', 'org', 'net', 'gov'), true) && count($parts) >= 3) {
        $name = $parts[count($parts) - 3];
    }
    return $domain;
}

// Title from the words in an article URL, e.g. /news/man-dies-following-shooting -> "Man dies following shooting".
function gsa_gn_url_title($url)
{
    $path = (string) parse_url($url, PHP_URL_PATH);
    $segs = array_values(array_filter(explode('/', $path), 'strlen'));
    $best = '';
    foreach ($segs as $s) {
        $s = preg_replace('/\.(html?|php|aspx?|shtml)$/i', '', $s);
        if (preg_match('/^\d+$/', $s)) {
            continue;
        }
        $words = preg_split('/[-_+]+/', urldecode($s));
        $words = array_values(array_filter($words, function ($w) { return $w !== '' && !preg_match('/^\d{4,}$/', $w) && !preg_match('/^[0-9a-f]{8,}$/i', $w); }));
        if (count($words) >= 3 && strlen(implode(' ', $words)) > strlen($best)) {
            $best = implode(' ', $words);
        }
    }
    $best = trim(preg_replace('/\s+/', ' ', $best));
    if ($best === '') {
        return '';
    }
    return strtoupper(substr($best, 0, 1)) . substr($best, 1);
}

function gsa_gn_clean_title($t)
{
    $t = html_entity_decode((string) $t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $t = trim(preg_replace('/\s+/u', ' ', strip_tags($t)));
    // Drop a trailing " - Outlet" / " | Outlet" when it is short.
    $t = preg_replace('/\s+[\|\-–—]\s+[^|\-–—]{2,40}$/u', '', $t);
    if (function_exists('mb_substr') && mb_strlen($t) > 180) {
        $t = rtrim(mb_substr($t, 0, 177)) . '…';
    }
    return $t;
}

function gsa_gn_read_json($file)
{
    $raw = @file_get_contents($file);
    if ($raw === false) {
        return null;
    }
    $j = json_decode($raw, true);
    return is_array($j) ? $j : null;
}

function gsa_gn_write($file, $text)
{
    $tmp = $file . '.' . getmypid() . '.tmp';
    if (@file_put_contents($tmp, $text, LOCK_EX) !== false) {
        @rename($tmp, $file);
    }
}

// Parse one export file into violence rows.
function gsa_gn_parse_export($csv)
{
    $out = array();
    foreach (explode("\n", $csv) as $line) {
        if ($line === '') {
            continue;
        }
        $c = explode("\t", rtrim($line, "\r"));
        if (count($c) < 61) {
            continue;
        }
        $root = $c[28];
        if ($root !== '18' && $root !== '19' && $root !== '20') {
            continue;
        }
        $lat = $c[56];
        $lon = $c[57];
        if (!is_numeric($lat) || !is_numeric($lon) || ((float) $lat === 0.0 && (float) $lon === 0.0)) {
            continue;
        }
        $url = trim($c[60]);
        if (!preg_match('#^https?://#i', $url)) {
            continue;
        }
        $t = gsa_gn_stamp_time($c[59]);
        if (!$t) {
            continue;
        }
        $out[] = array(
            'id' => $c[0],
            'u' => $url,
            't' => $t,
            'lat' => round((float) $lat, 4),
            'lon' => round((float) $lon, 4),
            'p' => $c[52],
            'gt' => (int) $c[51],
            'code' => $c[26],
            'root' => $root,
            'm' => (int) $c[31],
        );
    }
    return $out;
}

// Find PAGE_TITLE for the wanted URLs in one GKG file.
function gsa_gn_gkg_titles($csv, $wanted, &$titles)
{
    foreach (explode("\n", $csv) as $line) {
        if ($line === '' || strpos($line, '<PAGE_TITLE>') === false) {
            continue;
        }
        $c = explode("\t", $line);
        if (count($c) < 27) {
            continue;
        }
        $u = $c[4];
        if (!isset($wanted[$u]) || isset($titles[$u])) {
            continue;
        }
        if (preg_match('#<PAGE_TITLE>(.*?)</PAGE_TITLE>#s', $c[26], $m)) {
            $title = gsa_gn_clean_title($m[1]);
            if ($title !== '') {
                $titles[$u] = $title;
            }
        }
    }
}

function gsa_gn_refresh()
{
    $dir = gsa_gn_dir();
    $storeFile = $dir . '/events.json';
    $outFile = $dir . '/news.json';
    $now = time();
    $t0 = microtime(true);

    $store = gsa_gn_read_json($storeFile);
    if (!is_array($store)) {
        $store = array('files' => array(), 'rows' => array(), 'titles' => array());
    }
    $store += array('files' => array(), 'rows' => array(), 'titles' => array());

    $latest = $now - ($now % 900);
    $lu = gsa_gn_get('https://data.gdeltproject.org/gdeltv2/lastupdate.txt', 12);
    if ($lu && preg_match('#/(\d{14})\.export\.CSV\.zip#', $lu, $m)) {
        $latest = gsa_gn_stamp_time($m[1]);
    }

    // Which 15-minute files cover the last 24 h.
    $want = array();
    for ($ts = $latest - GSA_GN_KEEP + 900; $ts <= $latest; $ts += 900) {
        $want[] = gmdate('YmdHis', $ts);
    }
    $missing = array_values(array_diff($want, $store['files']));
    // Newest first, so recent news lands even if the time budget runs out.
    $missing = array_reverse($missing);
    $fetched = 0;
    foreach ($missing as $stamp) {
        if (microtime(true) - $t0 > GSA_GN_BUDGET) {
            break;
        }
        $zip = gsa_gn_get('http://data.gdeltproject.org/gdeltv2/' . $stamp . '.export.CSV.zip', 15);
        if ($zip === null) {
            continue;
        }
        $csv = gsa_gn_unzip($zip);
        if ($csv === null) {
            continue;
        }
        foreach (gsa_gn_parse_export($csv) as $row) {
            $store['rows'][$row['id']] = $row;
        }
        $store['files'][] = $stamp;
        $fetched += 1;
    }

    // Drop old rows and file marks.
    $cut = $latest - GSA_GN_KEEP;
    foreach ($store['rows'] as $id => $row) {
        if ($row['t'] < $cut) {
            unset($store['rows'][$id]);
        }
    }
    $store['files'] = array_values(array_intersect($store['files'], $want));

    // Real titles for articles from the last ~3 h.
    $titleCut = $latest - GSA_GN_TITLE_WINDOW;
    $need = array(); // stamp => url => true
    foreach ($store['rows'] as $row) {
        if ($row['t'] >= $titleCut && !isset($store['titles'][$row['u']])) {
            $need[gmdate('YmdHis', $row['t'] - ($row['t'] % 900))][$row['u']] = true;
        }
    }
    krsort($need);
    foreach ($need as $stamp => $wanted) {
        if (microtime(true) - $t0 > GSA_GN_BUDGET + 8) {
            break;
        }
        $zip = gsa_gn_get('http://data.gdeltproject.org/gdeltv2/' . $stamp . '.gkg.csv.zip', 20);
        if ($zip === null) {
            continue;
        }
        $csv = gsa_gn_unzip($zip);
        if ($csv === null) {
            continue;
        }
        gsa_gn_gkg_titles($csv, $wanted, $store['titles']);
        unset($csv, $zip);
    }
    foreach ($store['titles'] as $u => $_) {
        $keep = false;
        foreach ($store['rows'] as $row) {
            if ($row['u'] === $u) {
                $keep = true;
                break;
            }
        }
        if (!$keep) {
            unset($store['titles'][$u]);
        }
    }

    gsa_gn_write($storeFile, json_encode($store));
    $items = gsa_gn_build($store, $latest);
    $payload = array(
        'ok' => true,
        'v' => GSA_GN_FORMAT,
        'source' => 'GDELT Project',
        'updated' => $now,
        'latest' => $latest,
        'files' => count($store['files']),
        'count' => count($items),
        'items' => $items,
    );
    if (count($store['files']) > 0) {
        gsa_gn_write($outFile, json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }
    return $payload;
}

function gsa_gn_build($store, $latest)
{
    $labels = gsa_gn_roots();
    $rows = array_values($store['rows']);
    usort($rows, function ($a, $b) { return $b['t'] <=> $a['t']; });

    // 1) Same article: one pin per SOURCEURL, at the most detailed location.
    $byUrl = array();
    foreach ($rows as $row) {
        $k = $row['u'];
        if (!isset($byUrl[$k])) {
            $byUrl[$k] = $row;
            continue;
        }
        $cur = $byUrl[$k];
        $better = ($row['gt'] > $cur['gt']) || ($row['gt'] === $cur['gt'] && $row['m'] > $cur['m']);
        if ($better) {
            $row['t'] = max($row['t'], $cur['t']);
            $byUrl[$k] = $row;
        } else {
            $byUrl[$k]['t'] = max($row['t'], $cur['t']);
        }
    }

    // 2) Same story: same place (rounded) and root code within the merge window.
    $stories = array();
    foreach ($byUrl as $row) {
        $key = round($row['lat'], 1) . ':' . round($row['lon'], 1) . ':' . $row['root'];
        $placed = false;
        if (isset($stories[$key])) {
            foreach ($stories[$key] as $i => $s) {
                if (abs($s['row']['t'] - $row['t']) <= GSA_GN_MERGE_WINDOW) {
                    $stories[$key][$i]['urls'][$row['u']] = $row['t'];
                    $placed = true;
                    break;
                }
            }
        }
        if (!$placed) {
            $stories[$key][] = array('row' => $row, 'urls' => array($row['u'] => $row['t']));
        }
    }

    $titleCut = $latest - GSA_GN_TITLE_WINDOW;
    $out = array();
    foreach ($stories as $list) {
        foreach ($list as $s) {
            $row = $s['row'];
            $urls = $s['urls'];
            arsort($urls);
            // Prefer the newest article that has a real page title.
            $pick = $row['u'];
            $title = '';
            $real = false;
            foreach ($urls as $u => $t) {
                if (isset($store['titles'][$u])) {
                    $pick = $u;
                    $title = $store['titles'][$u];
                    $real = true;
                    break;
                }
            }
            if (!$real) {
                $pick = array_key_first($urls);
                if (isset($store['titles'][$pick])) {
                    $title = $store['titles'][$pick];
                    $real = true;
                } else {
                    $title = gsa_gn_url_title($pick);
                }
            }
            $domain = gsa_gn_domain($pick);
            if ($title === '') {
                $title = ($labels[$row['code']] ?? $labels[$row['root']]) . ' reported in ' . $row['p'];
            }
            $domains = array();
            foreach (array_keys($urls) as $u) {
                $domains[gsa_gn_domain($u)] = true;
            }
            $time = max($urls);
            $out[] = array(
                'id' => $row['id'],
                'h' => $title,
                'r' => $real ? 1 : 0,
                'o' => $domain,
                'on' => gsa_gn_outlet($domain),
                'p' => $row['p'],
                'lat' => $row['lat'],
                'lon' => $row['lon'],
                'a' => $row['gt'] === 1 ? 1 : 0,
                't' => $time,
                'e' => $labels[$row['code']] ?? ($labels[$row['root']] ?? 'Violence'),
                's' => gsa_gn_severity($row['code'], $row['root']),
                'n' => count($domains),
                'recent' => $time >= $titleCut ? 1 : 0,
            );
        }
    }
    usort($out, function ($a, $b) { return $b['t'] <=> $a['t']; });
    return gsa_gn_filter_items($out);
}

function gsa_gn_route()
{
    $dir = gsa_gn_dir();
    $outFile = $dir . '/news.json';
    $cached = gsa_gn_read_json($outFile);
    // A cache written before the headline filter (no matching format version) is rebuilt now.
    $oldFormat = $cached && (!isset($cached['v']) || (int) $cached['v'] !== GSA_GN_FORMAT);
    $fresh = $cached && !$oldFormat && isset($cached['updated']) && (time() - (int) $cached['updated']) < GSA_GN_TTL;
    if (!$fresh) {
        $lock = @fopen($dir . '/refresh.lock', 'c');
        $got = $lock && flock($lock, LOCK_EX | LOCK_NB);
        if ($got) {
            @set_time_limit(60);
            $payload = gsa_gn_refresh();
            flock($lock, LOCK_UN);
            fclose($lock);
            if (!empty($payload['items']) || !$cached) {
                $cached = $payload;
            }
        } else {
            if ($lock) {
                fclose($lock);
            }
            // Another request is refreshing: serve what we have, or wait briefly for the first build.
            if (!$cached) {
                for ($i = 0; $i < 40 && !$cached; $i++) {
                    usleep(500000);
                    $cached = gsa_gn_read_json($outFile);
                }
            }
        }
    }
    if ($cached && (!isset($cached['v']) || (int) $cached['v'] !== GSA_GN_FORMAT) && isset($cached['items'])) {
        // Rebuild did not happen (another request holds the lock, or GDELT failed): filter what we have.
        $cached['items'] = gsa_gn_filter_items($cached['items']);
        $cached['count'] = count($cached['items']);
    }
    if (!$cached) {
        json_out(503, array('ok' => false, 'error' => 'News is not available yet. Try again in a minute.'));
    }
    json_out(200, $cached);
}
