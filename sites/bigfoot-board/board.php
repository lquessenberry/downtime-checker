<?php
// Global Bigfoot Sightings (globalbigfootsightings.app) message board API, ported from noglobe/board.php.
// router.php sends /api/board/* here (sites/build.py adds the route for this site only).
// Data lives outside the web root in /home/<user>/bigfoot-board/ (board.sqlite, config.json, backups/),
// never in noglobe-board/.
// Plain text only: the browser escapes everything it shows. No accounts yet: users.id is
// reserved so topics and comments can point at an account later (user_id is NULL for now).
// CLI: php board.php backup   (nightly cron: copies the database into bigfoot-board/backups/).

const NGB_TOPIC_RATE = 3;      // new topics per visitor per 10 minutes
const NGB_COMMENT_RATE = 10;   // comments per visitor per 10 minutes
const NGB_REPORT_HIDE = 5;     // reports from different visitors that hide a post until reviewed
const NGB_MIN_FILL = 3;        // seconds a form must be open before posting

function ngb_dir()
{
    $env = getenv('BIGFOOT_BOARD_DIR');
    if ($env) return rtrim($env, '/');
    return dirname(__DIR__, 2) . '/bigfoot-board';
}

function ngb_out($code, $payload)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ngb_fail($code, $msg)
{
    ngb_out($code, array('ok' => false, 'error' => $msg));
}

function ngb_config()
{
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $dir = ngb_dir();
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/config.json';
    $cfg = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
    if (!is_array($cfg)) $cfg = array();
    if (empty($cfg['secret'])) {
        $cfg['secret'] = bin2hex(random_bytes(32));
        @file_put_contents($file, json_encode($cfg, JSON_PRETTY_PRINT), LOCK_EX);
        @chmod($file, 0600);
    }
    return $cfg;
}

function ngb_sign($text)
{
    $cfg = ngb_config();
    return substr(hash_hmac('sha256', $text, $cfg['secret']), 0, 40);
}

function ngb_ip_hash()
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    return substr(ngb_sign('ip|' . $ip), 0, 32);
}

function ngb_db()
{
    static $db = null;
    if ($db) return $db;
    $dir = ngb_dir();
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $db = new PDO('sqlite:' . $dir . '/board.sqlite');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('PRAGMA journal_mode = WAL');
    $db->exec('PRAGMA foreign_keys = ON');
    ngb_schema($db);
    return $db;
}

function ngb_schema($db)
{
    $db->exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)');
    $have = $db->query("SELECT v FROM meta WHERE k = 'schema'")->fetchColumn();
    if ($have === '1') return;
    $db->exec('CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, created INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT \'active\')');
    $db->exec('CREATE TABLE IF NOT EXISTS topics (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NULL REFERENCES users(id),
        author TEXT NOT NULL, device TEXT NOT NULL DEFAULT \'\', ip_hash TEXT NOT NULL DEFAULT \'\',
        title TEXT NOT NULL, body TEXT NOT NULL DEFAULT \'\', lat REAL NULL, lon REAL NULL,
        layer TEXT NULL, side TEXT NULL, starter INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT \'live\', reports INTEGER NOT NULL DEFAULT 0,
        comments INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, active INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS topics_active ON topics(status, active)');
    $db->exec('CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT, topic_id INTEGER NOT NULL REFERENCES topics(id),
        user_id INTEGER NULL REFERENCES users(id), author TEXT NOT NULL, device TEXT NOT NULL DEFAULT \'\',
        ip_hash TEXT NOT NULL DEFAULT \'\', body TEXT NOT NULL, side TEXT NULL,
        starter INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT \'live\',
        reports INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS comments_topic ON comments(topic_id, status, created)');
    $db->exec('CREATE TABLE IF NOT EXISTS blocks (
        id INTEGER PRIMARY KEY AUTOINCREMENT, ip_hash TEXT NOT NULL DEFAULT \'\', device TEXT NOT NULL DEFAULT \'\',
        author TEXT NOT NULL DEFAULT \'\', reason TEXT NOT NULL DEFAULT \'\', created INTEGER NOT NULL,
        active INTEGER NOT NULL DEFAULT 1)');
    $db->exec('CREATE TABLE IF NOT EXISTS hits (ip_hash TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS hits_ip ON hits(ip_hash, kind, ts)');
    $db->exec('CREATE TABLE IF NOT EXISTS reports (kind TEXT NOT NULL, item_id INTEGER NOT NULL,
        ip_hash TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (kind, item_id, ip_hash))');
    $db->exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('schema', '1')");
    ngb_seed($db);
}

function ngb_seed($db)
{
    if ($db->query("SELECT v FROM meta WHERE k = 'seeded'")->fetchColumn()) return;
    $seed = require __DIR__ . '/board-seed.php';
    $now = time();
    $n = count($seed);
    $db->beginTransaction();
    $ti = $db->prepare('INSERT INTO topics (author, title, body, lat, lon, layer, side, starter, comments, created, active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)');
    $ci = $db->prepare('INSERT INTO comments (topic_id, author, body, side, starter, created) VALUES (?, ?, ?, ?, 1, ?)');
    foreach ($seed as $i => $t) {
        // Oldest first, a few hours apart, so the list and ticker start with these in order.
        $created = $now - ($n - $i) * 5400;
        $cs = $t['comments'] ?? array();
        $last = $created + count($cs) * 1500;
        $ti->execute(array($t['author'], $t['title'], $t['body'], $t['lat'] ?? null, $t['lon'] ?? null,
            $t['layer'] ?? null, $t['side'] ?? null, count($cs), $created, $last));
        $tid = (int) $db->lastInsertId();
        foreach ($cs as $j => $c) {
            $ci->execute(array($tid, $c[0], $c[2], $c[1], $created + ($j + 1) * 1500));
        }
    }
    $db->exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('seeded', '" . $now . "')");
    $db->commit();
}

// ------------------------------------------------------------------ input checks
function ngb_body()
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > 20000) ngb_fail(413, 'Too long.');
    $data = json_decode($raw, true);
    if (!is_array($data)) ngb_fail(400, 'Bad request.');
    return $data;
}

function ngb_clean($s, $multiline)
{
    $s = is_string($s) ? $s : '';
    if (!mb_check_encoding($s, 'UTF-8')) $s = mb_convert_encoding($s, 'UTF-8', 'UTF-8');
    $s = str_replace(array("\r\n", "\r"), "\n", $s);
    $s = preg_replace('/[\x00-\x09\x0B-\x1F\x7F\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}]/u', '', $s);
    if (!$multiline) $s = preg_replace('/\s+/u', ' ', $s);
    else $s = preg_replace("/\n{3,}/", "\n\n", $s);
    return trim((string) $s);
}

function ngb_len($s)
{
    return mb_strlen($s, 'UTF-8');
}

function ngb_has_link($s)
{
    if (preg_match('~(https?:|ftp:|//|www\.)~i', $s)) return true;
    if (preg_match('~\b[a-z0-9-]{2,}\s*(\.|\(dot\)|\[dot\])\s*(com|net|org|app|io|co|info|biz|ru|xyz|me|tv|ly|gg|us|uk|de|be|to|link|site|online|shop|top|live|club|ca|au|in)\b~i', $s)) return true;
    if (preg_match('~[^\s@]+@[^\s@]+\.[a-z]{2,}~i', $s)) return true;
    if (preg_match('~(?:\+?\d[\s().-]*){10,}~', $s)) return true;
    return false;
}

function ngb_profane($s)
{
    static $re = null;
    if ($re === null) {
        $words = array('fuck', 'fucks', 'fucked', 'fucker', 'fucking', 'motherfucker', 'shit', 'shits', 'shitty', 'bullshit',
            'cunt', 'cunts', 'bitch', 'bitches', 'asshole', 'assholes', 'dick', 'dicks', 'cock', 'cocks', 'pussy', 'twat',
            'wanker', 'bastard', 'slut', 'whore', 'fag', 'fags', 'faggot', 'nigger', 'niggers', 'nigga', 'retard', 'retards',
            'kike', 'spic', 'chink', 'tranny', 'porn', 'dildo', 'jizz', 'cum');
        $re = '~\b(' . implode('|', $words) . ')\b~i';
    }
    $flat = preg_replace('~[\*\$@0-9]~', '', strtolower(strtr($s, array('@' => 'a', '$' => 's', '0' => 'o', '1' => 'i', '3' => 'e', '*' => 'u'))));
    return preg_match($re, $s) || preg_match($re, $flat);
}

function ngb_check_text($s, $label, $min, $max)
{
    $n = ngb_len($s);
    if ($n < $min) ngb_fail(422, $label . ' is too short.');
    if ($n > $max) ngb_fail(422, $label . ' is too long (' . $max . ' characters at most).');
    if (ngb_has_link($s)) ngb_fail(422, 'Links, email addresses and phone numbers are not allowed.');
    if (ngb_profane($s)) ngb_fail(422, 'Please keep it clean.');
}

function ngb_name($s)
{
    $name = ngb_clean($s, false);
    $n = ngb_len($name);
    if ($n < 2 || $n > 24) ngb_fail(422, 'Name must be 2 to 24 characters.');
    if (!preg_match("~^[\p{L}\p{N} ._'-]+$~u", $name)) ngb_fail(422, 'Name can use letters, numbers, spaces, dots, dashes and apostrophes.');
    if (preg_match('~\b(admin|administrator|moderator|mod|globalbigfootsightings|starter|staff|official)\b~i', $name)) ngb_fail(422, 'Please choose another name.');
    if (ngb_has_link($name) || ngb_profane($name)) ngb_fail(422, 'Please choose another name.');
    return $name;
}

function ngb_device($s)
{
    $s = is_string($s) ? $s : '';
    return preg_match('/^[a-f0-9]{16,40}$/', $s) ? $s : '';
}

function ngb_form_token()
{
    $t = (string) time();
    return $t . '.' . ngb_sign('form|' . $t);
}

function ngb_check_form($in)
{
    if (!empty($in['website'])) ngb_fail(422, 'Could not post. Please try again.');
    $tok = is_string($in['form'] ?? null) ? $in['form'] : '';
    $parts = explode('.', $tok);
    if (count($parts) !== 2 || !hash_equals(ngb_sign('form|' . $parts[0]), $parts[1])) ngb_fail(422, 'This page is out of date. Please reload and try again.');
    $age = time() - (int) $parts[0];
    $opened = (int) ($in['opened'] ?? 0);
    if ($age < NGB_MIN_FILL || ($opened > 0 && $opened < NGB_MIN_FILL * 1000)) ngb_fail(429, 'That was quick. Please wait a moment and post again.');
    if ($age > 86400) ngb_fail(422, 'This page is out of date. Please reload and try again.');
}

function ngb_rate($kind, $limit, $window)
{
    $db = ngb_db();
    $ip = ngb_ip_hash();
    $now = time();
    $db->prepare('DELETE FROM hits WHERE ts < ?')->execute(array($now - 86400));
    $q = $db->prepare('SELECT COUNT(*) FROM hits WHERE ip_hash = ? AND kind = ? AND ts > ?');
    $q->execute(array($ip, $kind, $now - $window));
    if ((int) $q->fetchColumn() >= $limit) ngb_fail(429, 'Slow down a little. Try again in a few minutes.');
    $db->prepare('INSERT INTO hits (ip_hash, kind, ts) VALUES (?, ?, ?)')->execute(array($ip, $kind, $now));
}

function ngb_blocked($device)
{
    $db = ngb_db();
    $q = $db->prepare("SELECT COUNT(*) FROM blocks WHERE active = 1 AND ((ip_hash <> '' AND ip_hash = ?) OR (device <> '' AND device = ?))");
    $q->execute(array(ngb_ip_hash(), $device === '' ? '-' : $device));
    return (int) $q->fetchColumn() > 0;
}

// ------------------------------------------------------------------ output shapes
function ngb_topic_out($t, $full)
{
    $o = array(
        'id' => (int) $t['id'], 'title' => $t['title'], 'author' => $t['author'],
        'starter' => (int) $t['starter'] === 1, 'created' => (int) $t['created'], 'active' => (int) $t['active'],
        'comments' => (int) $t['comments'],
        'lat' => $t['lat'] === null ? null : round((float) $t['lat'], 5),
        'lon' => $t['lon'] === null ? null : round((float) $t['lon'], 5),
        'layer' => $t['layer'],
    );
    if ($full) $o['body'] = $t['body'];
    else $o['excerpt'] = mb_substr(preg_replace('/\s+/u', ' ', $t['body']), 0, 160, 'UTF-8');
    return $o;
}

function ngb_comment_out($c)
{
    return array('id' => (int) $c['id'], 'author' => $c['author'], 'body' => $c['body'],
        'starter' => (int) $c['starter'] === 1, 'created' => (int) $c['created']);
}

// ------------------------------------------------------------------ public endpoints
function ngb_list_topics()
{
    $db = ngb_db();
    $per = 30;
    $page = max(1, min(1000, (int) ($_GET['page'] ?? 1)));
    $total = (int) $db->query("SELECT COUNT(*) FROM topics WHERE status = 'live'")->fetchColumn();
    $q = $db->query("SELECT * FROM topics WHERE status = 'live' ORDER BY active DESC, id DESC LIMIT " . (int) $per . ' OFFSET ' . (int) (($page - 1) * $per));
    $rows = array_map(function ($t) { return ngb_topic_out($t, false); }, $q->fetchAll());
    ngb_out(200, array('ok' => true, 'topics' => $rows, 'total' => $total, 'page' => $page, 'per' => $per, 'form' => ngb_form_token()));
}

function ngb_get_topic($id)
{
    $db = ngb_db();
    $q = $db->prepare("SELECT * FROM topics WHERE id = ? AND status = 'live'");
    $q->execute(array($id));
    $t = $q->fetch();
    if (!$t) ngb_fail(404, 'This topic is not available.');
    $c = $db->prepare("SELECT * FROM comments WHERE topic_id = ? AND status = 'live' ORDER BY created ASC, id ASC LIMIT 1000");
    $c->execute(array($id));
    ngb_out(200, array('ok' => true, 'topic' => ngb_topic_out($t, true),
        'comments' => array_map('ngb_comment_out', $c->fetchAll()), 'form' => ngb_form_token()));
}

function ngb_pins()
{
    $db = ngb_db();
    $rows = $db->query("SELECT id, title, author, starter, comments, lat, lon, layer FROM topics
        WHERE status = 'live' AND lat IS NOT NULL AND lon IS NOT NULL ORDER BY id DESC LIMIT 5000")->fetchAll();
    $out = array();
    foreach ($rows as $r) {
        $out[] = array('id' => (int) $r['id'], 'title' => $r['title'], 'author' => $r['author'], 'starter' => (int) $r['starter'] === 1,
            'comments' => (int) $r['comments'], 'lat' => round((float) $r['lat'], 5), 'lon' => round((float) $r['lon'], 5), 'layer' => $r['layer']);
    }
    ngb_out(200, array('ok' => true, 'pins' => $out));
}

function ngb_ticker()
{
    $db = ngb_db();
    $rows = $db->query("SELECT id, title, author, starter, lat, lon FROM topics WHERE status = 'live' ORDER BY active DESC, id DESC LIMIT 80")->fetchAll();
    $out = array();
    foreach ($rows as $r) {
        $out[] = array('id' => (int) $r['id'], 'title' => $r['title'], 'author' => $r['author'], 'starter' => (int) $r['starter'] === 1,
            'lat' => $r['lat'] === null ? null : round((float) $r['lat'], 5), 'lon' => $r['lon'] === null ? null : round((float) $r['lon'], 5));
    }
    ngb_out(200, array('ok' => true, 'items' => $out));
}

function ngb_create_topic()
{
    $in = ngb_body();
    ngb_check_form($in);
    $device = ngb_device($in['device'] ?? '');
    if (ngb_blocked($device)) ngb_fail(403, 'You cannot post on this board.');
    $name = ngb_name($in['name'] ?? '');
    $title = ngb_clean($in['title'] ?? '', false);
    $body = ngb_clean($in['body'] ?? '', true);
    ngb_check_text($title, 'Title', 3, 100);
    if ($body !== '') ngb_check_text($body, 'Text', 1, 3000);
    $lat = $in['lat'] ?? null;
    $lon = $in['lon'] ?? null;
    if ($lat !== null || $lon !== null) {
        if (!is_numeric($lat) || !is_numeric($lon)) ngb_fail(422, 'Bad map spot.');
        $lat = (float) $lat;
        $lon = (float) $lon;
        if ($lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) ngb_fail(422, 'Bad map spot.');
    }
    ngb_rate('topic', NGB_TOPIC_RATE, 600);
    $db = ngb_db();
    $now = time();
    $db->prepare('INSERT INTO topics (author, device, ip_hash, title, body, lat, lon, created, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute(array($name, $device, ngb_ip_hash(), $title, $body, $lat, $lon, $now, $now));
    $id = (int) $db->lastInsertId();
    $q = $db->prepare('SELECT * FROM topics WHERE id = ?');
    $q->execute(array($id));
    ngb_out(201, array('ok' => true, 'topic' => ngb_topic_out($q->fetch(), true)));
}

function ngb_create_comment($id)
{
    $in = ngb_body();
    ngb_check_form($in);
    $device = ngb_device($in['device'] ?? '');
    if (ngb_blocked($device)) ngb_fail(403, 'You cannot post on this board.');
    $name = ngb_name($in['name'] ?? '');
    $body = ngb_clean($in['body'] ?? '', true);
    ngb_check_text($body, 'Comment', 1, 1500);
    $db = ngb_db();
    $q = $db->prepare("SELECT id FROM topics WHERE id = ? AND status = 'live'");
    $q->execute(array($id));
    if (!$q->fetch()) ngb_fail(404, 'This topic is not available.');
    ngb_rate('comment', NGB_COMMENT_RATE, 600);
    $now = time();
    $db->beginTransaction();
    $db->prepare('INSERT INTO comments (topic_id, author, device, ip_hash, body, created) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute(array($id, $name, $device, ngb_ip_hash(), $body, $now));
    $cid = (int) $db->lastInsertId();
    ngb_recount($db, $id);
    $db->prepare('UPDATE topics SET active = ? WHERE id = ?')->execute(array($now, $id));
    $db->commit();
    $c = $db->prepare('SELECT * FROM comments WHERE id = ?');
    $c->execute(array($cid));
    ngb_out(201, array('ok' => true, 'comment' => ngb_comment_out($c->fetch())));
}

function ngb_recount($db, $topicId)
{
    $db->prepare("UPDATE topics SET comments = (SELECT COUNT(*) FROM comments WHERE topic_id = ? AND status = 'live') WHERE id = ?")
        ->execute(array($topicId, $topicId));
}

function ngb_report()
{
    $in = ngb_body();
    $kind = ($in['kind'] ?? '') === 'comment' ? 'comment' : 'topic';
    $id = (int) ($in['id'] ?? 0);
    if ($id <= 0) ngb_fail(422, 'Bad request.');
    ngb_rate('report', 20, 3600);
    $db = ngb_db();
    $table = $kind === 'comment' ? 'comments' : 'topics';
    $db->prepare('INSERT OR IGNORE INTO reports (kind, item_id, ip_hash, created) VALUES (?, ?, ?, ?)')
        ->execute(array($kind, $id, ngb_ip_hash(), time()));
    $n = $db->prepare('SELECT COUNT(*) FROM reports WHERE kind = ? AND item_id = ?');
    $n->execute(array($kind, $id));
    $count = (int) $n->fetchColumn();
    $db->prepare("UPDATE $table SET reports = ? WHERE id = ?")->execute(array($count, $id));
    if ($count >= NGB_REPORT_HIDE) {
        $db->prepare("UPDATE $table SET status = 'hidden' WHERE id = ? AND status = 'live'")->execute(array($id));
        if ($kind === 'comment') {
            $t = $db->prepare('SELECT topic_id FROM comments WHERE id = ?');
            $t->execute(array($id));
            $tid = (int) $t->fetchColumn();
            if ($tid) ngb_recount($db, $tid);
        }
    }
    ngb_out(200, array('ok' => true));
}

// ------------------------------------------------------------------ admin
function ngb_admin_token()
{
    $exp = (string) (time() + 12 * 3600);
    return $exp . '.' . ngb_sign('admin|' . $exp);
}

function ngb_require_admin()
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    $tok = $_SERVER['HTTP_X_BOARD_ADMIN'] ?? '';
    if ($tok === '' && stripos($h, 'Bearer ') === 0) $tok = substr($h, 7);
    $parts = explode('.', (string) $tok);
    if (count($parts) !== 2 || (int) $parts[0] < time() || !hash_equals(ngb_sign('admin|' . $parts[0]), $parts[1])) {
        ngb_fail(401, 'Please sign in again.');
    }
}

function ngb_admin_login()
{
    $in = ngb_body();
    ngb_rate('login', 8, 900);
    $cfg = ngb_config();
    $pw = is_string($in['password'] ?? null) ? $in['password'] : '';
    if (empty($cfg['admin_hash']) || $pw === '' || !password_verify($pw, $cfg['admin_hash'])) {
        usleep(400000);
        ngb_fail(401, 'Wrong password.');
    }
    ngb_out(200, array('ok' => true, 'token' => ngb_admin_token()));
}

function ngb_admin_items()
{
    ngb_require_admin();
    $db = ngb_db();
    $kind = ($_GET['kind'] ?? '') === 'comments' ? 'comments' : 'topics';
    $status = $_GET['status'] ?? 'all';
    $where = in_array($status, array('live', 'hidden', 'deleted'), true) ? "WHERE x.status = '" . $status . "'" : '';
    if ($status === 'reported') $where = 'WHERE x.reports > 0';
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $per = 50;
    if ($kind === 'topics') {
        $sql = "SELECT x.*, NULL AS topic_title FROM topics x $where ORDER BY x.id DESC LIMIT $per OFFSET " . (($page - 1) * $per);
    } else {
        $sql = "SELECT x.*, t.title AS topic_title FROM comments x JOIN topics t ON t.id = x.topic_id $where ORDER BY x.id DESC LIMIT $per OFFSET " . (($page - 1) * $per);
    }
    $rows = $db->query($sql)->fetchAll();
    $out = array();
    foreach ($rows as $r) {
        $out[] = array('id' => (int) $r['id'], 'author' => $r['author'], 'title' => $r['title'] ?? null,
            'topic_id' => isset($r['topic_id']) ? (int) $r['topic_id'] : null, 'topic_title' => $r['topic_title'],
            'body' => $r['body'], 'status' => $r['status'], 'reports' => (int) $r['reports'], 'starter' => (int) $r['starter'] === 1,
            'created' => (int) $r['created'], 'who' => substr($r['ip_hash'], 0, 8) . ($r['device'] !== '' ? '/' . substr($r['device'], 0, 6) : ''));
    }
    ngb_out(200, array('ok' => true, 'kind' => $kind, 'items' => $out, 'page' => $page));
}

function ngb_admin_moderate()
{
    ngb_require_admin();
    $in = ngb_body();
    $kind = ($in['kind'] ?? '') === 'comment' ? 'comment' : 'topic';
    $id = (int) ($in['id'] ?? 0);
    $map = array('hide' => 'hidden', 'delete' => 'deleted', 'restore' => 'live');
    $action = $in['action'] ?? '';
    if ($id <= 0 || !isset($map[$action])) ngb_fail(422, 'Bad request.');
    $db = ngb_db();
    $table = $kind === 'comment' ? 'comments' : 'topics';
    $db->prepare("UPDATE $table SET status = ?" . ($action === 'restore' ? ', reports = 0' : '') . ' WHERE id = ?')->execute(array($map[$action], $id));
    if ($action === 'restore') $db->prepare('DELETE FROM reports WHERE kind = ? AND item_id = ?')->execute(array($kind, $id));
    if ($kind === 'comment') {
        $t = $db->prepare('SELECT topic_id FROM comments WHERE id = ?');
        $t->execute(array($id));
        $tid = (int) $t->fetchColumn();
        if ($tid) ngb_recount($db, $tid);
    }
    ngb_out(200, array('ok' => true));
}

function ngb_admin_block()
{
    ngb_require_admin();
    $in = ngb_body();
    $db = ngb_db();
    $action = $in['action'] ?? 'block';
    if ($action === 'unblock') {
        $db->prepare('UPDATE blocks SET active = 0 WHERE id = ?')->execute(array((int) ($in['block_id'] ?? 0)));
        ngb_out(200, array('ok' => true));
    }
    $kind = ($in['kind'] ?? '') === 'comment' ? 'comment' : 'topic';
    $table = $kind === 'comment' ? 'comments' : 'topics';
    $q = $db->prepare("SELECT author, ip_hash, device FROM $table WHERE id = ?");
    $q->execute(array((int) ($in['id'] ?? 0)));
    $r = $q->fetch();
    if (!$r) ngb_fail(404, 'Not found.');
    if ($r['ip_hash'] === '' && $r['device'] === '') ngb_fail(422, 'Starter posts cannot be blocked. Hide or delete them instead.');
    $reason = ngb_clean($in['reason'] ?? '', false);
    $db->prepare('INSERT INTO blocks (ip_hash, device, author, reason, created) VALUES (?, ?, ?, ?, ?)')
        ->execute(array($r['ip_hash'], $r['device'], $r['author'], mb_substr($reason, 0, 200, 'UTF-8'), time()));
    $hidden = 0;
    if (!empty($in['hide_all'])) {
        foreach (array('topics', 'comments') as $tb) {
            $u = $db->prepare("UPDATE $tb SET status = 'hidden' WHERE status = 'live' AND ((ip_hash <> '' AND ip_hash = ?) OR (device <> '' AND device = ?))");
            $u->execute(array($r['ip_hash'], $r['device'] === '' ? '-' : $r['device']));
            $hidden += $u->rowCount();
        }
        $db->exec("UPDATE topics SET comments = (SELECT COUNT(*) FROM comments c WHERE c.topic_id = topics.id AND c.status = 'live')");
    }
    ngb_out(200, array('ok' => true, 'hidden' => $hidden));
}

function ngb_admin_blocks()
{
    ngb_require_admin();
    $rows = ngb_db()->query('SELECT id, author, reason, created, active, ip_hash, device FROM blocks ORDER BY id DESC LIMIT 200')->fetchAll();
    $out = array();
    foreach ($rows as $r) {
        $out[] = array('id' => (int) $r['id'], 'author' => $r['author'], 'reason' => $r['reason'], 'created' => (int) $r['created'],
            'active' => (int) $r['active'] === 1, 'who' => substr($r['ip_hash'], 0, 8) . ($r['device'] !== '' ? '/' . substr($r['device'], 0, 6) : ''));
    }
    ngb_out(200, array('ok' => true, 'blocks' => $out));
}

// ------------------------------------------------------------------ routing
function ngb_route($path, $method)
{
    try {
        if ($path === '/api/board/health' && $method === 'GET') {
            $db = ngb_db();
            ngb_out(200, array('ok' => true, 'driver' => $db->getAttribute(PDO::ATTR_DRIVER_NAME),
                'topics' => (int) $db->query("SELECT COUNT(*) FROM topics WHERE status = 'live'")->fetchColumn(),
                'admin' => !empty(ngb_config()['admin_hash'])));
        }
        if ($path === '/api/board/topics' && $method === 'GET') ngb_list_topics();
        if ($path === '/api/board/topics' && $method === 'POST') ngb_create_topic();
        if ($path === '/api/board/pins' && $method === 'GET') ngb_pins();
        if ($path === '/api/board/ticker' && $method === 'GET') ngb_ticker();
        if ($path === '/api/board/report' && $method === 'POST') ngb_report();
        if (preg_match('~^/api/board/topics/(\d+)$~', $path, $m) && $method === 'GET') ngb_get_topic((int) $m[1]);
        if (preg_match('~^/api/board/topics/(\d+)/comments$~', $path, $m) && $method === 'POST') ngb_create_comment((int) $m[1]);
        if ($path === '/api/board/admin/login' && $method === 'POST') ngb_admin_login();
        if ($path === '/api/board/admin/items' && $method === 'GET') ngb_admin_items();
        if ($path === '/api/board/admin/moderate' && $method === 'POST') ngb_admin_moderate();
        if ($path === '/api/board/admin/block' && $method === 'POST') ngb_admin_block();
        if ($path === '/api/board/admin/blocks' && $method === 'GET') ngb_admin_blocks();
    } catch (Throwable $e) {
        error_log('bigfoot board: ' . $e->getMessage());
        ngb_fail(500, 'The board is having trouble. Please try again soon.');
    }
    ngb_fail(404, 'Not found.');
}

function ngb_backup()
{
    $db = ngb_db();
    $dir = ngb_dir() . '/backups';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/board-' . strtolower(date('D')) . '.sqlite';
    if (is_file($file)) @unlink($file);
    $db->exec('VACUUM INTO ' . $db->quote($file));
    @chmod($file, 0600);
    echo 'backup ', $file, ' ', (int) @filesize($file), " bytes\n";
}

if (PHP_SAPI === 'cli' && isset($argv) && realpath($argv[0]) === __FILE__ && ($argv[1] ?? '') === 'backup') {
    ngb_backup();
}
