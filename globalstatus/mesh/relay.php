<?php
declare(strict_types=1);

/**
 * Global Status mesh text relay (GLOBAL CHAT in the Mesh Workbench).
 *
 * Built from the SuperGrok stage 1 + stage 2 drafts (docs/mesh/).
 * Short PHP request on shared Apache. No WebSockets and no long-running process.
 *   POST /mesh/relay.php?action=send   JSON {room, nick, text, lat?, lon?, radio?}
 *   GET  /mesh/relay.php?action=poll&room=..&since=<id>
 *   POST /mesh/relay.php?action=mesh   bridge only, HMAC header, source=mesh
 *   GET  /mesh/relay.php?action=outbox bridge only, HMAC header, radio text, no positions
 *
 * A browser cannot set source to mesh. radio is stored only when the sender
 * asks, and text over 200 bytes is rejected for that path. The outbox omits
 * latitude and longitude. Since=0 on the outbox returns no history.
 *
 * RADIO BRIDGE IS DORMANT BY DEFAULT. action=mesh and action=outbox answer 403
 * and the radio flag is dropped from website sends until a secret file exists
 * OUTSIDE the web root: GSA_MESH_SECRET_FILE, or by default
 * <parent of DOCUMENT_ROOT>/gsa-private/mesh-relay.secret. A file inside the web
 * root and the placeholder string are both rejected.
 *
 * Runtime data lives in globalstatus/data/mesh-chat/ (data/ is denied by the root
 * .htaccess, git-ignored, and skipped by the FTP deploy), falling back to
 * mesh/data/ (its own deny .htaccess). Deploys never overwrite or delete it.
 *
 * Storage is SQLite when PDO sqlite is available, otherwise one JSON file.
 * Messages live 24 hours, 500 per room. The client IP is hashed with a server
 * salt and the raw address is never stored. Location is optional and rounded
 * to a 0.25 degree grid before it is saved. Mesh-sourced rows store no location.
 */

const GSA_MESH_MAX_BODY = 8192;
const GSA_MESH_MAX_TEXT = 280;
const GSA_MESH_MAX_MESH_BYTES = 200;
const GSA_MESH_KEEP_SECONDS = 86400;
const GSA_MESH_ROOM_CAP = 500;
const GSA_MESH_RATE_GAP = 3;
const GSA_MESH_RATE_HOUR = 30;
const GSA_MESH_MESH_GAP = 1;
const GSA_MESH_MESH_HOUR = 60;
const GSA_MESH_HMAC_SKEW = 120;
const GSA_MESH_BLUR_DEG = 0.25;
const GSA_MESH_SECRET_PLACEHOLDER = 'REPLACE_WITH_LONG_RANDOM_SECRET';
const GSA_MESH_TOTAL_CAP = 5000;
const GSA_MESH_ROOM_LIMIT = 200;
const GSA_MESH_PRESENCE_TTL = 180;
const GSA_MESH_PRESENCE_CAP = 500;
const GSA_MESH_NEIGHBORS_CAP = 64;
const GSA_MESH_PRESENCE_GAP = 1;
const GSA_MESH_PRESENCE_HOUR = 360;
const GSA_MESH_CLAIM_TTL = 600;
const GSA_MESH_DEDUP_TTL = 600;
const GSA_MESH_TEXT_DEDUP_TTL = 60;

function gsa_mesh_data_dir(): string
{
    static $resolved = null;
    $env = getenv('GSA_MESH_DATA_DIR');
    if (is_string($env) && $env !== '') {
        if (!is_dir($env) && !@mkdir($env, 0700, true) && !is_dir($env)) {
            throw new RuntimeException('data');
        }
        return $env;
    }
    if (is_string($resolved)) {
        return $resolved;
    }
    $candidates = array(dirname(__DIR__) . '/data/mesh-chat', __DIR__ . '/data');
    foreach ($candidates as $dir) {
        if (!is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
        if (is_dir($dir) && is_writable($dir)) {
            $deny = $dir . '/.htaccess';
            if (!is_file($deny)) {
                @file_put_contents($deny, "Require all denied
", LOCK_EX);
            }
            $resolved = $dir;
            return $dir;
        }
    }
    throw new RuntimeException('data');
}

function gsa_mesh_sqlite_usable(): bool
{
    if (!class_exists('PDO')) {
        return false;
    }
    try {
        return in_array('sqlite', PDO::getAvailableDrivers(), true);
    } catch (Throwable $ignore) {
        return false;
    }
}

function gsa_mesh_backend(): string
{
    $force = getenv('GSA_MESH_BACKEND');
    if ($force === 'json') {
        return 'json';
    }
    if ($force === 'sqlite') {
        return gsa_mesh_sqlite_usable() ? 'sqlite' : 'json';
    }
    return gsa_mesh_sqlite_usable() ? 'sqlite' : 'json';
}

function gsa_mesh_json(int $code, array $body, array $headers = []): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    foreach ($headers as $name => $value) {
        header($name . ': ' . $value);
    }
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function gsa_mesh_fail(int $code, string $error, int $retrySec = 0): void
{
    $body = array('ok' => false, 'error' => $error);
    $headers = array();
    if ($code === 429) {
        if ($retrySec < 1) {
            $retrySec = 1;
        }
        $body['retrySec'] = $retrySec;
        $headers['Retry-After'] = (string) $retrySec;
    }
    gsa_mesh_json($code, $body, $headers);
}

function gsa_mesh_origin_ok(): bool
{
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
    if ($origin === '') {
        return true;
    }
    $host = isset($_SERVER['HTTP_HOST']) ? (string) $_SERVER['HTTP_HOST'] : '';
    if ($host === '') {
        return true;
    }
    $parts = parse_url($origin);
    if (!is_array($parts) || empty($parts['host'])) {
        return false;
    }
    $originHost = (string) $parts['host'];
    if (!empty($parts['port'])) {
        $originHost .= ':' . $parts['port'];
    }
    if (strcasecmp($originHost, $host) === 0) {
        return true;
    }
    $bare = preg_replace('/:\d+$/', '', $host);
    return is_string($bare) && strcasecmp((string) $parts['host'], $bare) === 0;
}

function gsa_mesh_client_ip(): string
{
    $ip = isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : '';
    if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
        return '0';
    }
    return $ip;
}

function gsa_mesh_salt(): string
{
    $path = gsa_mesh_data_dir() . '/salt.bin';
    if (is_file($path)) {
        $saved = file_get_contents($path);
        if (is_string($saved) && strlen($saved) >= 16) {
            return $saved;
        }
    }
    $salt = random_bytes(32);
    if (file_put_contents($path, $salt, LOCK_EX) === false) {
        throw new RuntimeException('salt');
    }
    return $salt;
}

function gsa_mesh_ip_hash(string $ip): string
{
    return hash('sha256', gsa_mesh_salt() . '|' . $ip);
}

function gsa_mesh_clean_text(string $text): string
{
    if (function_exists('mb_check_encoding') && !mb_check_encoding($text, 'UTF-8')) {
        return '';
    }
    $text = str_replace("\0", '', $text);
    $text = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = strip_tags($text);
    $text = preg_replace('/https?:\/\/\S+/iu', '', $text) ?? '';
    $text = preg_replace('/www\.\S+/iu', '', $text) ?? '';
    $text = preg_replace('/[\r\n\t\f\v]+/', ' ', $text) ?? '';
    $text = preg_replace('/\p{Cc}+/u', '', $text) ?? '';
    $text = preg_replace('/[<>]/', '', $text) ?? '';
    $text = preg_replace('/\s+/u', ' ', $text) ?? '';
    return trim($text);
}

function gsa_mesh_text_length(string $text): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($text, 'UTF-8');
    }
    return strlen($text);
}

function gsa_mesh_valid_nick(string $nick): bool
{
    return preg_match('/^[A-Za-z0-9_-]{2,24}$/', $nick) === 1;
}

function gsa_mesh_valid_room(string $room): bool
{
    return preg_match('/^[A-Za-z0-9_-]{1,32}$/', $room) === 1;
}

/** Match JavaScript Math.round (halves go toward +infinity). */
function gsa_mesh_js_round(float $n): float
{
    $floor = floor($n);
    $frac = $n - $floor;
    if ($frac > 0.5 || abs($frac - 0.5) < 1e-9) {
        return $floor + 1.0;
    }
    return $floor;
}

/**
 * Round a fix to the 0.25 degree grid. Returns null when the pair is missing
 * or outside the geographic range. The precise input is not returned.
 */
function gsa_mesh_blur($lat, $lon): ?array
{
    if (!is_numeric($lat) || !is_numeric($lon)) {
        return null;
    }
    $lat = (float) $lat;
    $lon = (float) $lon;
    if (!is_finite($lat) || !is_finite($lon)) {
        return null;
    }
    if ($lat < -90.0 || $lat > 90.0 || $lon < -180.0 || $lon > 180.0) {
        return null;
    }
    $grid = GSA_MESH_BLUR_DEG;
    $lat = gsa_mesh_js_round($lat / $grid) * $grid;
    $lon = gsa_mesh_js_round($lon / $grid) * $grid;
    if ($lat > 90.0) {
        $lat = 90.0;
    }
    if ($lat < -90.0) {
        $lat = -90.0;
    }
    if ($lon > 180.0) {
        $lon = 180.0;
    }
    if ($lon < -180.0) {
        $lon = -180.0;
    }
    return array(
        'lat' => (float) number_format($lat, 2, '.', ''),
        'lon' => (float) number_format($lon, 2, '.', ''),
    );
}

/**
 * @param array<int, int> $stamps Unix times of earlier accepts for one hash.
 * @return array{ok: bool, retrySec: int}
 */
function gsa_mesh_rate_decision(array $stamps, int $now, int $gapNeed = GSA_MESH_RATE_GAP, int $hourCap = GSA_MESH_RATE_HOUR): array
{
    $recent = array();
    foreach ($stamps as $ts) {
        $ts = (int) $ts;
        if ($now - $ts < 3600 && $now - $ts >= 0) {
            $recent[] = $ts;
        }
    }
    sort($recent);
    $count = count($recent);
    if ($count > 0) {
        $last = $recent[$count - 1];
        $gap = $now - $last;
        if ($gap < $gapNeed) {
            return array('ok' => false, 'retrySec' => $gapNeed - $gap);
        }
    }
    if ($count >= $hourCap) {
        $retry = 3600 - ($now - $recent[0]);
        if ($retry < 1) {
            $retry = 1;
        }
        return array('ok' => false, 'retrySec' => $retry);
    }
    return array('ok' => true, 'retrySec' => 0);
}

function gsa_mesh_pdo(): PDO
{
    $pdo = new PDO('sqlite:' . gsa_mesh_data_dir() . '/mesh.sqlite', null, null, array(
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ));
    $pdo->exec('PRAGMA busy_timeout = 3000');
    $pdo->exec('PRAGMA journal_mode = DELETE');
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room TEXT NOT NULL,
            nick TEXT NOT NULL,
            body TEXT NOT NULL,
            lat REAL,
            lon REAL,
            created INTEGER NOT NULL,
            source TEXT NOT NULL DEFAULT \'web\',
            node TEXT,
            radio INTEGER NOT NULL DEFAULT 0
        )'
    );
    gsa_mesh_sqlite_migrate($pdo);
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_msg_room_id ON messages(room, id)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS rates (ip_hash TEXT NOT NULL, ts INTEGER NOT NULL)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_rate_hash_ts ON rates(ip_hash, ts)');
    return $pdo;
}

function gsa_mesh_sqlite_migrate(PDO $pdo): void
{
    $have = array();
    foreach ($pdo->query('PRAGMA table_info(messages)') as $col) {
        if (is_array($col) && isset($col['name'])) {
            $have[(string) $col['name']] = true;
        }
    }
    if (!isset($have['source'])) {
        $pdo->exec("ALTER TABLE messages ADD COLUMN source TEXT NOT NULL DEFAULT 'web'");
    }
    if (!isset($have['node'])) {
        $pdo->exec('ALTER TABLE messages ADD COLUMN node TEXT');
    }
    if (!isset($have['radio'])) {
        $pdo->exec('ALTER TABLE messages ADD COLUMN radio INTEGER NOT NULL DEFAULT 0');
    }
}

function gsa_mesh_prune_sqlite(PDO $pdo, int $now): void
{
    $pdo->prepare('DELETE FROM messages WHERE created < ?')->execute(array($now - GSA_MESH_KEEP_SECONDS));
    $pdo->prepare('DELETE FROM rates WHERE ts < ?')->execute(array($now - 3600));
    $rooms = $pdo->query('SELECT DISTINCT room FROM messages')->fetchAll(PDO::FETCH_COLUMN);
    $pick = $pdo->prepare('SELECT id FROM messages WHERE room = ? ORDER BY id DESC LIMIT -1 OFFSET ' . GSA_MESH_ROOM_CAP);
    foreach ($rooms as $room) {
        $pick->execute(array((string) $room));
        $ids = $pick->fetchAll(PDO::FETCH_COLUMN);
        if (!$ids) {
            continue;
        }
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $pdo->prepare('DELETE FROM messages WHERE id IN (' . $marks . ')')->execute($ids);
    }
}

/**
 * @param array<string, mixed> $data
 */
function gsa_mesh_prune_data(array &$data, int $now): void
{
    $cut = $now - GSA_MESH_KEEP_SECONDS;
    $hour = $now - 3600;
    $messages = array();
    foreach ($data['messages'] as $row) {
        if (is_array($row) && (int) ($row['created'] ?? 0) >= $cut) {
            $messages[] = $row;
        }
    }
    $rates = array();
    foreach ($data['rates'] as $row) {
        if (is_array($row) && (int) ($row['ts'] ?? 0) >= $hour) {
            $rates[] = $row;
        }
    }
    $byRoom = array();
    foreach ($messages as $row) {
        $byRoom[(string) $row['room']][] = $row;
    }
    $kept = array();
    foreach ($byRoom as $list) {
        usort($list, static function ($a, $b) {
            return ((int) $a['id']) <=> ((int) $b['id']);
        });
        if (count($list) > GSA_MESH_ROOM_CAP) {
            $list = array_slice($list, -GSA_MESH_ROOM_CAP);
        }
        foreach ($list as $row) {
            $kept[] = $row;
        }
    }
    usort($kept, static function ($a, $b) {
        return ((int) $a['id']) <=> ((int) $b['id']);
    });
    if (count($kept) > GSA_MESH_TOTAL_CAP) {
        $kept = array_slice($kept, -GSA_MESH_TOTAL_CAP);
    }
    $data['messages'] = $kept;
    $data['rates'] = $rates;
}

/**
 * @param array<string, mixed>|null $decoded
 * @return array<string, mixed>
 */
function gsa_mesh_blank_store($decoded): array
{
    if (!is_array($decoded)) {
        $decoded = array();
    }
    if (!isset($decoded['nextId']) || (int) $decoded['nextId'] < 1) {
        $decoded['nextId'] = 1;
    }
    if (!isset($decoded['messages']) || !is_array($decoded['messages'])) {
        $decoded['messages'] = array();
    }
    if (!isset($decoded['rates']) || !is_array($decoded['rates'])) {
        $decoded['rates'] = array();
    }
    if (!isset($decoded['peers']) || !is_array($decoded['peers'])) {
        $decoded['peers'] = array();
    }
    if (!isset($decoded['claims']) || !is_array($decoded['claims'])) {
        $decoded['claims'] = array();
    }
    if (!isset($decoded['dedup']) || !is_array($decoded['dedup'])) {
        $decoded['dedup'] = array();
    }
    if (!isset($decoded['peerRates']) || !is_array($decoded['peerRates'])) {
        $decoded['peerRates'] = array();
    }
    return $decoded;
}

/**
 * @template T
 * @param callable(array<string, mixed>): T $fn
 * @return T
 */
function gsa_mesh_with_json(callable $fn)
{
    $path = gsa_mesh_data_dir() . '/store.json';
    $handle = fopen($path, 'c+');
    if ($handle === false) {
        throw new RuntimeException('store');
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            throw new RuntimeException('store');
        }
        $raw = stream_get_contents($handle);
        $raw = is_string($raw) ? $raw : '';
        $data = gsa_mesh_blank_store(json_decode($raw, true));
        $returned = $fn($data);
        if (!is_array($returned) || !array_key_exists(0, $returned) || !array_key_exists(1, $returned)) {
            throw new RuntimeException('store');
        }
        $data = $returned[0];
        $result = $returned[1];
        $encoded = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if (!is_string($encoded)) {
            throw new RuntimeException('store');
        }
        if ($encoded !== $raw) {
            rewind($handle);
            ftruncate($handle, 0);
            fwrite($handle, $encoded);
            fflush($handle);
        }
        flock($handle, LOCK_UN);
    } finally {
        fclose($handle);
    }
    return $result;
}

/**
 * @param array<string, mixed> $row
 * @return array{id: int, nick: string, text: string, lat: float|null, lon: float|null, ts: int, source: string, node: string|null, radio: bool}
 */
function gsa_mesh_public_row(array $row): array
{
    $lat = $row['lat'] ?? null;
    $lon = $row['lon'] ?? null;
    $has = $lat !== null && $lon !== null && $lat !== '' && $lon !== '';
    $source = (string) ($row['source'] ?? 'web');
    if ($source !== 'mesh') {
        $source = 'web';
    }
    $node = isset($row['node']) ? trim((string) $row['node']) : '';
    return array(
        'id' => (int) $row['id'],
        'nick' => (string) $row['nick'],
        'text' => (string) ($row['body'] ?? $row['text'] ?? ''),
        'lat' => $has ? (float) $lat : null,
        'lon' => $has ? (float) $lon : null,
        'ts' => (int) ($row['created'] ?? $row['ts'] ?? 0),
        'source' => $source,
        'node' => $node !== '' ? $node : null,
        'radio' => !empty($row['radio']),
    );
}

/**
 * @param array<int, array<string, mixed>> $rows
 * @return array<int, array<string, mixed>>
 */
function gsa_mesh_latest_window(array $rows): array
{
    if (count($rows) > 50) {
        $rows = array_slice($rows, -50);
    }
    return array_values($rows);
}

/**
 * @return array<int, array<string, mixed>>
 */
function gsa_mesh_poll_room(string $room, int $since): array
{
    if (gsa_mesh_backend() === 'sqlite') {
        $pdo = gsa_mesh_pdo();
        $pdo->beginTransaction();
        try {
            gsa_mesh_prune_sqlite($pdo, time());
            if ($since <= 0) {
                $stmt = $pdo->prepare('SELECT id, nick, body, lat, lon, created, source, node, radio FROM messages WHERE room = ? ORDER BY id DESC LIMIT 50');
                $stmt->execute(array($room));
                $rows = array_reverse($stmt->fetchAll());
            } else {
                $stmt = $pdo->prepare('SELECT id, nick, body, lat, lon, created, source, node, radio FROM messages WHERE room = ? AND id > ? ORDER BY id ASC LIMIT 100');
                $stmt->execute(array($room, $since));
                $rows = $stmt->fetchAll();
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }
        $out = array();
        foreach ($rows as $row) {
            $out[] = gsa_mesh_public_row($row);
        }
        return $out;
    }

    return gsa_mesh_with_json(static function (array $data) use ($room, $since) {
        gsa_mesh_prune_data($data, time());
        $rows = array();
        foreach ($data['messages'] as $row) {
            if (!is_array($row) || (string) ($row['room'] ?? '') !== $room) {
                continue;
            }
            if ($since > 0 && (int) $row['id'] <= $since) {
                continue;
            }
            $rows[] = $row;
        }
        usort($rows, static function ($a, $b) {
            return ((int) $a['id']) <=> ((int) $b['id']);
        });
        if ($since <= 0) {
            $rows = gsa_mesh_latest_window($rows);
        } elseif (count($rows) > 100) {
            $rows = array_slice($rows, 0, 100);
        }
        $out = array();
        foreach ($rows as $row) {
            $out[] = gsa_mesh_public_row($row);
        }
        return array($data, $out);
    });
}

/**
 * Validate, rate-limit, blur, and store one message.
 * The raw IP is hashed here and dropped. It is not written to the store.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_valid_node(string $node): bool
{
    return preg_match('/^![0-9a-fA-F]{8}$/', $node) === 1;
}

/**
 * Website send. Client source and node fields are ignored.
 * radio is stored only when the cleaned text is 1 to 200 bytes.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_accept(array $input, string $ip, int $now, bool $rateLimit = true): array
{
    $prepared = gsa_mesh_prepare_web($input);
    if (empty($prepared['ok'])) {
        return $prepared;
    }
    return gsa_mesh_store_row($prepared['row'], $ip, $now, $rateLimit, GSA_MESH_RATE_GAP, GSA_MESH_RATE_HOUR);
}

/**
 * Bridge ingest. Call this only after the HMAC check. Location is dropped.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_accept_mesh(array $input, int $now): array
{
    $room = isset($input['room']) ? trim((string) $input['room']) : '';
    $nick = isset($input['nick']) ? trim((string) $input['nick']) : '';
    $text = isset($input['text']) ? gsa_mesh_clean_text((string) $input['text']) : '';
    $node = isset($input['node']) ? trim((string) $input['node']) : '';
    if (!gsa_mesh_valid_room($room)) {
        return array('ok' => false, 'status' => 400, 'error' => 'room');
    }
    if (!gsa_mesh_valid_nick($nick)) {
        return array('ok' => false, 'status' => 400, 'error' => 'nick');
    }
    if (!gsa_mesh_valid_node($node)) {
        return array('ok' => false, 'status' => 400, 'error' => 'node');
    }
    $length = gsa_mesh_text_length($text);
    if ($length < 1 || $length > GSA_MESH_MAX_TEXT || strlen($text) > GSA_MESH_MAX_MESH_BYTES) {
        return array('ok' => false, 'status' => 400, 'error' => 'text');
    }
    return gsa_mesh_store_row(array(
        'room' => $room,
        'nick' => $nick,
        'body' => $text,
        'lat' => null,
        'lon' => null,
        'source' => 'mesh',
        'node' => strtolower($node),
        'radio' => 0,
    ), 'mesh|' . strtolower($node), $now, true, GSA_MESH_MESH_GAP, GSA_MESH_MESH_HOUR);
}

/**
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_prepare_web(array $input): array
{
    $room = isset($input['room']) ? trim((string) $input['room']) : '';
    $nick = isset($input['nick']) ? trim((string) $input['nick']) : '';
    $text = isset($input['text']) ? gsa_mesh_clean_text((string) $input['text']) : '';
    if (!gsa_mesh_valid_room($room)) {
        return array('ok' => false, 'status' => 400, 'error' => 'room');
    }
    if (!gsa_mesh_valid_nick($nick)) {
        return array('ok' => false, 'status' => 400, 'error' => 'nick');
    }
    $length = gsa_mesh_text_length($text);
    if ($length < 1 || $length > GSA_MESH_MAX_TEXT) {
        return array('ok' => false, 'status' => 400, 'error' => 'text');
    }
    // Radio queueing only exists while the bridge secret is configured. Until then
    // the flag is dropped so nothing piles up for a bridge that is not connected.
    $radio = !empty($input['radio']) && gsa_mesh_bridge_enabled();
    if ($radio && strlen($text) > GSA_MESH_MAX_MESH_BYTES) {
        return array('ok' => false, 'status' => 400, 'error' => 'meshsize');
    }
    $blurred = null;
    if (array_key_exists('lat', $input) || array_key_exists('lon', $input)) {
        $blurred = gsa_mesh_blur($input['lat'] ?? null, $input['lon'] ?? null);
    }
    return array('ok' => true, 'row' => array(
        'room' => $room,
        'nick' => $nick,
        'body' => $text,
        'lat' => $blurred['lat'] ?? null,
        'lon' => $blurred['lon'] ?? null,
        'source' => 'web',
        'node' => null,
        'radio' => $radio ? 1 : 0,
    ));
}

/**
 * @param array<string, mixed> $row
 * @return array<string, mixed>
 */
function gsa_mesh_store_row(array $row, string $ip, int $now, bool $rateLimit, int $gapNeed, int $hourCap): array
{
    $hash = $rateLimit ? gsa_mesh_ip_hash($ip) : '';
    $stored = array(
        'room' => (string) $row['room'],
        'nick' => (string) $row['nick'],
        'body' => (string) $row['body'],
        'lat' => $row['lat'],
        'lon' => $row['lon'],
        'source' => (string) $row['source'],
        'node' => $row['node'],
        'radio' => !empty($row['radio']) ? 1 : 0,
    );

    if (gsa_mesh_backend() === 'sqlite') {
        $pdo = gsa_mesh_pdo();
        $pdo->beginTransaction();
        try {
            gsa_mesh_prune_sqlite($pdo, $now);
            if ($rateLimit) {
                $stampStmt = $pdo->prepare('SELECT ts FROM rates WHERE ip_hash = ? AND ts >= ?');
                $stampStmt->execute(array($hash, $now - 3600));
                $stamps = $stampStmt->fetchAll(PDO::FETCH_COLUMN);
                $decision = gsa_mesh_rate_decision($stamps, $now, $gapNeed, $hourCap);
                if (!$decision['ok']) {
                    $pdo->commit();
                    return array('ok' => false, 'status' => 429, 'error' => 'rate', 'retrySec' => $decision['retrySec']);
                }
                $pdo->prepare('INSERT INTO rates (ip_hash, ts) VALUES (?, ?)')->execute(array($hash, $now));
            }
            $insert = $pdo->prepare('INSERT INTO messages (room, nick, body, lat, lon, created, source, node, radio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $insert->execute(array(
                $stored['room'],
                $stored['nick'],
                $stored['body'],
                $stored['lat'],
                $stored['lon'],
                $now,
                $stored['source'],
                $stored['node'],
                $stored['radio'],
            ));
            $id = (int) $pdo->lastInsertId();
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }
        $stored['id'] = $id;
        $stored['created'] = $now;
        return array('ok' => true, 'status' => 200, 'message' => gsa_mesh_public_row($stored));
    }

    return gsa_mesh_with_json(static function (array $data) use ($stored, $hash, $now, $rateLimit, $gapNeed, $hourCap) {
        gsa_mesh_prune_data($data, $now);
        $rooms = array();
        foreach ($data['messages'] as $existing) {
            $rooms[(string) ($existing['room'] ?? '')] = true;
        }
        if (!isset($rooms[$stored['room']]) && count($rooms) >= GSA_MESH_ROOM_LIMIT) {
            return array($data, array('ok' => false, 'status' => 503, 'error' => 'rooms'));
        }
        if ($rateLimit) {
            $stamps = array();
            foreach ($data['rates'] as $rate) {
                if (is_array($rate) && isset($rate['h']) && is_string($rate['h']) && hash_equals($hash, $rate['h'])) {
                    $stamps[] = (int) $rate['ts'];
                }
            }
            $decision = gsa_mesh_rate_decision($stamps, $now, $gapNeed, $hourCap);
            if (!$decision['ok']) {
                return array($data, array('ok' => false, 'status' => 429, 'error' => 'rate', 'retrySec' => $decision['retrySec']));
            }
            $data['rates'][] = array('h' => $hash, 'ts' => $now);
        }
        $id = (int) $data['nextId'];
        $data['nextId'] = $id + 1;
        $saved = $stored;
        $saved['id'] = $id;
        $saved['created'] = $now;
        $data['messages'][] = $saved;
        return array($data, array('ok' => true, 'status' => 200, 'message' => gsa_mesh_public_row($saved)));
    });
}

/**
 * In-process plug from stage 1. Stores a website message with source web and
 * radio off. The off-host bridge uses action=mesh with an HMAC header instead.
 *
 * @param array{lat: float, lon: float}|null $blurred
 */
function gsa_mesh_store_message(string $room, string $nick, string $text, ?array $blurred, int $now): int
{
    $input = array(
        'room' => $room,
        'nick' => $nick,
        'text' => $text,
    );
    if ($blurred !== null) {
        $input['lat'] = $blurred['lat'];
        $input['lon'] = $blurred['lon'];
    }
    $result = gsa_mesh_accept($input, '0', $now, false);
    if (empty($result['ok'])) {
        throw new InvalidArgumentException((string) ($result['error'] ?? 'store'));
    }
    return (int) $result['message']['id'];
}

function gsa_mesh_secret_path(): string
{
    $path = getenv('GSA_MESH_SECRET_FILE');
    if (is_string($path) && $path !== '') {
        return $path;
    }
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? (string) $_SERVER['DOCUMENT_ROOT'] : '';
    if ($docroot === '') {
        return '';
    }
    return dirname(rtrim($docroot, '/')) . '/gsa-private/mesh-relay.secret';
}

/** True when the file is under the web root (never trust a secret there). */
function gsa_mesh_in_web_root(string $path): bool
{
    $real = realpath($path);
    if ($real === false) {
        return true;
    }
    $roots = array(dirname(__DIR__));
    if (!empty($_SERVER['DOCUMENT_ROOT'])) {
        $roots[] = (string) $_SERVER['DOCUMENT_ROOT'];
    }
    foreach ($roots as $root) {
        $rootReal = realpath($root);
        if ($rootReal !== false && strpos($real . '/', rtrim($rootReal, '/') . '/') === 0) {
            return true;
        }
    }
    return false;
}

function gsa_mesh_bridge_enabled(): bool
{
    return gsa_mesh_secret() !== '';
}

function gsa_mesh_secret(): string
{
    $path = gsa_mesh_secret_path();
    if ($path === '' || !is_file($path) || gsa_mesh_in_web_root($path)) {
        return '';
    }
    $raw = file_get_contents($path);
    if (!is_string($raw)) {
        return '';
    }
    $line = strtok($raw, "\r\n");
    $line = is_string($line) ? trim($line) : '';
    if (strlen($line) < 16 || $line === GSA_MESH_SECRET_PLACEHOLDER) {
        return '';
    }
    return $line;
}

function gsa_mesh_hmac_hex(string $secret, string $ts, string $signed): string
{
    return hash_hmac('sha256', $ts . '.' . $signed, $secret);
}

function gsa_mesh_header(string $name): string
{
    $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    return isset($_SERVER[$key]) ? trim((string) $_SERVER[$key]) : '';
}

function gsa_mesh_hmac_ok(string $signed, ?int $now = null): bool
{
    $secret = gsa_mesh_secret();
    if ($secret === '') {
        return false;
    }
    $ts = gsa_mesh_header('X-Gsa-Mesh-Ts');
    $mac = strtolower(gsa_mesh_header('X-Gsa-Mesh-Hmac'));
    if ($ts === '' || $mac === '' || preg_match('/^[0-9]{10,12}$/', $ts) !== 1) {
        return false;
    }
    $now = $now === null ? time() : $now;
    if (abs($now - (int) $ts) > GSA_MESH_HMAC_SKEW) {
        return false;
    }
    return hash_equals(gsa_mesh_hmac_hex($secret, $ts, $signed), $mac);
}

/**
 * Radio-bound website text only. since <= 0 returns nothing, plus the current
 * high-water id, so a new bridge does not dump chat history onto the mesh.
 * Latitude and longitude are not included.
 *
 * @return array{since: int, next?: int, messages: array<int, array<string, mixed>>}
 */
function gsa_mesh_outbox(string $room, int $since): array
{
    $rows = gsa_mesh_poll_room($room, $since > 0 ? $since : 0);
    if ($since <= 0) {
        $next = 0;
        foreach ($rows as $row) {
            if ((int) $row['id'] > $next) {
                $next = (int) $row['id'];
            }
        }
        return array('since' => 0, 'next' => $next, 'messages' => array());
    }
    $out = array();
    foreach ($rows as $row) {
        if (($row['source'] ?? '') !== 'web' || empty($row['radio'])) {
            continue;
        }
        $out[] = array(
            'id' => (int) $row['id'],
            'nick' => (string) $row['nick'],
            'text' => (string) $row['text'],
            'ts' => (int) $row['ts'],
        );
    }
    return array('since' => $since, 'messages' => $out);
}

function gsa_mesh_read_raw(): string
{
    $length = isset($_SERVER['CONTENT_LENGTH']) ? (int) $_SERVER['CONTENT_LENGTH'] : 0;
    if ($length > GSA_MESH_MAX_BODY) {
        gsa_mesh_fail(413, 'size');
    }
    $raw = file_get_contents('php://input', false, null, 0, GSA_MESH_MAX_BODY + 1);
    if (!is_string($raw) || $raw === '') {
        gsa_mesh_fail(400, 'json');
    }
    if (strlen($raw) > GSA_MESH_MAX_BODY) {
        gsa_mesh_fail(413, 'size');
    }
    return $raw;
}

function gsa_mesh_read_input(): array
{
    $data = json_decode(gsa_mesh_read_raw(), true);
    if (!is_array($data)) {
        gsa_mesh_fail(400, 'json');
    }
    return $data;
}


function gsa_mesh_valid_peer_id(string $id): bool
{
    return preg_match('/^[!A-Za-z0-9_.:-]{1,40}$/', $id) === 1;
}

/**
 * Exact GPS coordinate validation (no blurring). Rejects non-numeric, out-of-range,
 * and uninitialized (0, 0) fixes.
 *
 * @param mixed $lat
 * @param mixed $lon
 * @return array{lat: float, lon: float}|null
 */
function gsa_mesh_valid_coord($lat, $lon): ?array
{
    if (!is_numeric($lat) || !is_numeric($lon)) {
        return null;
    }
    $la = (float) $lat;
    $lo = (float) $lon;
    if (!is_finite($la) || !is_finite($lo)) {
        return null;
    }
    if ($la < -90.0 || $la > 90.0 || $lo < -180.0 || $lo > 180.0) {
        return null;
    }
    if (abs($la) < 0.0001 && abs($lo) < 0.0001) {
        return null;
    }
    return array('lat' => round($la, 6), 'lon' => round($lo, 6));
}

function gsa_mesh_clean_label($value, int $maxLen): string
{
    $s = gsa_mesh_clean_text((string) ($value ?? ''));
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $maxLen, 'UTF-8');
    }
    return substr($s, 0, $maxLen);
}

function gsa_mesh_sanitize_nick(string $raw, string $fallback = ''): string
{
    $clean = preg_replace('/[^A-Za-z0-9_-]+/', '_', trim($raw));
    $clean = is_string($clean) ? trim($clean, '_') : '';
    if (strlen($clean) > 24) {
        $clean = substr($clean, 0, 24);
    }
    if (gsa_mesh_valid_nick($clean)) {
        return $clean;
    }
    $fb = preg_replace('/[^A-Za-z0-9_-]+/', '', trim($fallback));
    $fb = is_string($fb) ? substr($fb, 0, 20) : '';
    if (strlen($fb) >= 2 && gsa_mesh_valid_nick($fb)) {
        return $fb;
    }
    return 'mesh_' . substr(hash('sha256', $raw . $fallback), 0, 6);
}

function gsa_mesh_prune_ephemeral(array &$data, int $now): void
{
    if (isset($data['peers']) && is_array($data['peers'])) {
        foreach ($data['peers'] as $id => $peer) {
            $ts = is_array($peer) ? (int) ($peer['updatedAt'] ?? 0) : 0;
            if ($now - $ts > GSA_MESH_PRESENCE_TTL) {
                unset($data['peers'][$id]);
            }
        }
        if (count($data['peers']) > GSA_MESH_PRESENCE_CAP) {
            uasort($data['peers'], function ($a, $b) {
                return ((int) ($b['updatedAt'] ?? 0)) <=> ((int) ($a['updatedAt'] ?? 0));
            });
            $data['peers'] = array_slice($data['peers'], 0, GSA_MESH_PRESENCE_CAP, true);
        }
    }
    if (isset($data['claims']) && is_array($data['claims'])) {
        foreach ($data['claims'] as $key => $claim) {
            $ts = is_array($claim) ? (int) ($claim['ts'] ?? 0) : 0;
            if ($now - $ts > GSA_MESH_CLAIM_TTL) {
                unset($data['claims'][$key]);
            }
        }
    }
    if (isset($data['dedup']) && is_array($data['dedup'])) {
        foreach ($data['dedup'] as $key => $exp) {
            if ((int) $exp < $now) {
                unset($data['dedup'][$key]);
            }
        }
    }
    if (isset($data['peerRates']) && is_array($data['peerRates'])) {
        foreach ($data['peerRates'] as $key => $stamps) {
            $fresh = array();
            if (is_array($stamps)) {
                foreach ($stamps as $s) {
                    if ($now - (int) $s < 3600) {
                        $fresh[] = (int) $s;
                    }
                }
            }
            if ($fresh === array()) {
                unset($data['peerRates'][$key]);
            } else {
                $data['peerRates'][$key] = $fresh;
            }
        }
    }
}

/**
 * GS-247: optional node telemetry (battery %, voltage, channel / air utilization, uptime).
 * Only finite, in-range numbers are kept.
 *
 * @param array<string, mixed> $src
 * @return array<string, float|int>
 */
function gsa_mesh_clean_telemetry(array $src): array
{
    $out = array();
    $ranges = array(
        'battery' => array(0, 101, true),
        'voltage' => array(0, 60, false),
        'chUtil' => array(0, 100, false),
        'airUtilTx' => array(0, 100, false),
        'uptime' => array(0, 4294967295, true),
    );
    foreach ($ranges as $key => $rule) {
        if (!isset($src[$key]) || !is_numeric($src[$key])) {
            continue;
        }
        $v = (float) $src[$key];
        if (!is_finite($v) || $v < $rule[0] || $v > $rule[1]) {
            continue;
        }
        $out[$key] = $rule[2] ? (int) round($v) : round($v, 2);
    }
    return $out;
}

/**
 * Store or remove live presence for a connected site mesh radio and its over-the-air neighbors.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_accept_presence(array $input, string $ip, int $now, bool $rateLimit = true): array
{
    $nodeId = trim((string) ($input['nodeId'] ?? ''));
    if (!gsa_mesh_valid_peer_id($nodeId)) {
        return array('ok' => false, 'status' => 400, 'error' => 'node');
    }
    $offline = !empty($input['offline']);
    if ($offline) {
        return gsa_mesh_with_json(function (array $data) use ($nodeId, $now): array {
            gsa_mesh_prune_ephemeral($data, $now);
            unset($data['peers'][$nodeId]);
            return array($data, array('ok' => true, 'removed' => true, 'nodeId' => $nodeId, 'count' => count($data['peers'])));
        });
    }
    $coord = gsa_mesh_valid_coord($input['lat'] ?? null, $input['lon'] ?? null);
    if ($coord === null) {
        return array('ok' => false, 'status' => 400, 'error' => 'location');
    }
    $protoRaw = strtolower(trim((string) ($input['protocol'] ?? 'meshtastic')));
    $protocol = $protoRaw === 'meshcore' ? 'meshcore' : 'meshtastic';
    $locRaw = strtolower(trim((string) ($input['locSource'] ?? 'radio-gps')));
    $locSource = $locRaw === 'site-geo' ? 'site-geo' : 'radio-gps';
    $shortName = gsa_mesh_clean_label($input['shortName'] ?? '', 16);
    $longName = gsa_mesh_clean_label($input['longName'] ?? '', 48);

    $neighbors = array();
    if (isset($input['neighbors']) && is_array($input['neighbors'])) {
        foreach ($input['neighbors'] as $nb) {
            if (!is_array($nb)) {
                continue;
            }
            if (!empty($nb['viaMqtt'])) {
                continue;
            }
            $nbId = trim((string) ($nb['nodeId'] ?? ''));
            if (!gsa_mesh_valid_peer_id($nbId) || $nbId === $nodeId) {
                continue;
            }
            $nbCoord = gsa_mesh_valid_coord($nb['lat'] ?? null, $nb['lon'] ?? null);
            if ($nbCoord === null) {
                continue;
            }
            $item = array(
                'nodeId' => $nbId,
                'shortName' => gsa_mesh_clean_label($nb['shortName'] ?? '', 16),
                'longName' => gsa_mesh_clean_label($nb['longName'] ?? '', 48),
                'lat' => $nbCoord['lat'],
                'lon' => $nbCoord['lon'],
            );
            if (isset($nb['snr']) && is_numeric($nb['snr']) && is_finite((float) $nb['snr'])) {
                $item['snr'] = round((float) $nb['snr'], 2);
            }
            if (isset($nb['rssi']) && is_numeric($nb['rssi']) && is_finite((float) $nb['rssi'])) {
                $item['rssi'] = (int) round((float) $nb['rssi']);
            }
            $hopsRaw = $nb['hopsAway'] ?? ($nb['hops'] ?? null);
            if ($hopsRaw !== null && is_numeric($hopsRaw) && (int) $hopsRaw >= 0 && (int) $hopsRaw <= 15) {
                $item['hops'] = (int) $hopsRaw;
                $item['hopsAway'] = (int) $hopsRaw;
            }
            foreach (gsa_mesh_clean_telemetry($nb) as $tk => $tv) {
                $item[$tk] = $tv;
            }
            $neighbors[] = $item;
            if (count($neighbors) >= GSA_MESH_NEIGHBORS_CAP) {
                break;
            }
        }
    }

    $telemetry = gsa_mesh_clean_telemetry(isset($input['telemetry']) && is_array($input['telemetry']) ? $input['telemetry'] : $input);
    $ipHash = gsa_mesh_ip_hash($ip);
    return gsa_mesh_with_json(function (array $data) use ($nodeId, $shortName, $longName, $protocol, $coord, $locSource, $neighbors, $telemetry, $ipHash, $now, $rateLimit): array {
        gsa_mesh_prune_ephemeral($data, $now);
        if ($rateLimit) {
            $rateKey = $ipHash . ':' . $nodeId;
            $stamps = $data['peerRates'][$rateKey] ?? array();
            $decision = gsa_mesh_rate_decision($stamps, $now, GSA_MESH_PRESENCE_GAP, GSA_MESH_PRESENCE_HOUR);
            if (!$decision['ok']) {
                return array($data, array('ok' => false, 'status' => 429, 'error' => 'rate', 'retrySec' => $decision['retrySec']));
            }
            $stamps[] = $now;
            $data['peerRates'][$rateKey] = $stamps;
        }
        $data['peers'][$nodeId] = array(
            'nodeId' => $nodeId,
            'shortName' => $shortName,
            'longName' => $longName,
            'protocol' => $protocol,
            'lat' => $coord['lat'],
            'lon' => $coord['lon'],
            'locSource' => $locSource,
            'updatedAt' => $now,
            'neighbors' => $neighbors,
            'telemetry' => $telemetry,
        );
        gsa_mesh_prune_ephemeral($data, $now);
        return array($data, array(
            'ok' => true,
            'nodeId' => $nodeId,
            'updatedAt' => $now,
            'count' => count($data['peers']),
        ));
    });
}

/**
 * List all live site mesh radios (auto-pruning entries older than GSA_MESH_PRESENCE_TTL).
 *
 * @return array<int, array<string, mixed>>
 */
function gsa_mesh_list_peers(int $now): array
{
    return gsa_mesh_with_json(function (array $data) use ($now): array {
        gsa_mesh_prune_ephemeral($data, $now);
        $list = array();
        foreach ($data['peers'] as $peer) {
            if (!is_array($peer)) {
                continue;
            }
            $list[] = array(
                'nodeId' => (string) ($peer['nodeId'] ?? ''),
                'shortName' => (string) ($peer['shortName'] ?? ''),
                'longName' => (string) ($peer['longName'] ?? ''),
                'protocol' => (string) ($peer['protocol'] ?? 'meshtastic'),
                'lat' => (float) ($peer['lat'] ?? 0),
                'lon' => (float) ($peer['lon'] ?? 0),
                'locSource' => (string) ($peer['locSource'] ?? 'radio-gps'),
                'updatedAt' => (int) ($peer['updatedAt'] ?? 0),
                'neighbors' => is_array($peer['neighbors'] ?? null) ? $peer['neighbors'] : array(),
                'telemetry' => is_array($peer['telemetry'] ?? null) ? $peer['telemetry'] : array(),
            );
        }
        return array($data, $list);
    });
}

/**
 * Atomic gateway lease/claim so only one browser gateway transmits a given web message over LoRa.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_claim_message(array $input, int $now): array
{
    $room = trim((string) ($input['room'] ?? ''));
    if (!gsa_mesh_valid_room($room)) {
        return array('ok' => false, 'status' => 400, 'error' => 'room');
    }
    $messageId = isset($input['messageId']) ? (int) $input['messageId'] : 0;
    if ($messageId <= 0) {
        return array('ok' => false, 'status' => 400, 'error' => 'messageId');
    }
    $gatewayId = trim((string) ($input['gatewayId'] ?? ''));
    if (preg_match('/^[!A-Za-z0-9_.:-]{1,64}$/', $gatewayId) !== 1) {
        return array('ok' => false, 'status' => 400, 'error' => 'gatewayId');
    }
    $claimKey = $room . ':' . $messageId;
    return gsa_mesh_with_json(function (array $data) use ($claimKey, $gatewayId, $now): array {
        gsa_mesh_prune_ephemeral($data, $now);
        if (isset($data['claims'][$claimKey]) && is_array($data['claims'][$claimKey])) {
            $owner = (string) ($data['claims'][$claimKey]['gatewayId'] ?? '');
            return array($data, array(
                'ok' => true,
                'claimed' => false,
                'owner' => $owner,
                'already' => ($owner === $gatewayId),
            ));
        }
        $data['claims'][$claimKey] = array('gatewayId' => $gatewayId, 'ts' => $now);
        return array($data, array(
            'ok' => true,
            'claimed' => true,
            'owner' => $gatewayId,
        ));
    });
}

/**
 * Browser-gateway LoRa -> Site message ingestion with server-side deduplication.
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function gsa_mesh_accept_gateway(array $input, string $ip, int $now, bool $rateLimit = true): array
{
    $room = trim((string) ($input['room'] ?? ''));
    if (!gsa_mesh_valid_room($room)) {
        return array('ok' => false, 'status' => 400, 'error' => 'room');
    }
    $nodeId = trim((string) ($input['nodeId'] ?? ''));
    if (!gsa_mesh_valid_peer_id($nodeId)) {
        return array('ok' => false, 'status' => 400, 'error' => 'node');
    }
    $text = gsa_mesh_clean_text((string) ($input['text'] ?? ''));
    $len = gsa_mesh_text_length($text);
    if ($len < 1 || $len > GSA_MESH_MAX_TEXT) {
        return array('ok' => false, 'status' => 400, 'error' => 'text');
    }
    $nick = gsa_mesh_sanitize_nick((string) ($input['nick'] ?? ''), $nodeId);
    $packetIdRaw = isset($input['packetId']) ? trim((string) $input['packetId']) : '';
    if (strlen($packetIdRaw) > 48) {
        $packetIdRaw = substr($packetIdRaw, 0, 48);
    }

    $dedupKeys = array();
    if ($packetIdRaw !== '' && $packetIdRaw !== '0') {
        $dedupKeys['pkt:' . $room . ':' . $nodeId . ':' . $packetIdRaw] = $now + GSA_MESH_DEDUP_TTL;
        if (ctype_digit($packetIdRaw) && (int) $packetIdRaw > 0) {
            $dedupKeys['pktid:' . $room . ':' . $packetIdRaw] = $now + GSA_MESH_DEDUP_TTL;
        }
    }
    $textKey = 'txt:' . $room . ':' . strtolower($nick) . ':' . hash('sha256', strtolower($text));
    $dedupKeys[$textKey] = $now + GSA_MESH_TEXT_DEDUP_TTL;

    $isDup = gsa_mesh_with_json(function (array $data) use ($dedupKeys, $now): array {
        gsa_mesh_prune_ephemeral($data, $now);
        foreach ($dedupKeys as $k => $exp) {
            if (isset($data['dedup'][$k]) && (int) $data['dedup'][$k] >= $now) {
                return array($data, true);
            }
        }
        foreach ($dedupKeys as $k => $exp) {
            $data['dedup'][$k] = $exp;
        }
        return array($data, false);
    });

    if ($isDup) {
        return array('ok' => true, 'duplicate' => true);
    }

    $row = array(
        'room' => $room,
        'nick' => $nick,
        'body' => $text,
        'lat' => null,
        'lon' => null,
        'ts' => $now,
        'source' => 'mesh',
        'node' => $nodeId,
        'radio' => 0,
    );
    $stored = gsa_mesh_store_row($row, $ip, $now, $rateLimit, GSA_MESH_MESH_GAP, GSA_MESH_MESH_HOUR);
    if (empty($stored['ok'])) {
        return $stored;
    }
    return array(
        'ok' => true,
        'duplicate' => false,
        'message' => $stored['message'],
    );
}

function gsa_mesh_handle(): void
{
    if (!gsa_mesh_origin_ok()) {
        gsa_mesh_fail(403, 'origin');
    }
    $action = isset($_GET['action']) ? (string) $_GET['action'] : '';
    $method = isset($_SERVER['REQUEST_METHOD']) ? (string) $_SERVER['REQUEST_METHOD'] : 'GET';
    if ($action === 'send') {
        if ($method !== 'POST') {
            gsa_mesh_fail(405, 'method');
        }
        $input = gsa_mesh_read_input();
        $result = gsa_mesh_accept($input, gsa_mesh_client_ip(), time());
        if (empty($result['ok'])) {
            gsa_mesh_fail((int) $result['status'], (string) $result['error'], (int) ($result['retrySec'] ?? 0));
        }
        $message = $result['message'];
        gsa_mesh_json(200, array(
            'ok' => true,
            'id' => $message['id'],
            'room' => trim((string) $input['room']),
            'message' => $message,
        ));
    }
    if ($action === 'poll') {
        if ($method !== 'GET') {
            gsa_mesh_fail(405, 'method');
        }
        $room = isset($_GET['room']) ? trim((string) $_GET['room']) : '';
        if (!gsa_mesh_valid_room($room)) {
            gsa_mesh_fail(400, 'room');
        }
        $sinceRaw = isset($_GET['since']) ? (string) $_GET['since'] : '0';
        if ($sinceRaw !== (string) (int) $sinceRaw || (int) $sinceRaw < 0) {
            gsa_mesh_fail(400, 'since');
        }
        $messages = gsa_mesh_poll_room($room, (int) $sinceRaw);
        gsa_mesh_json(200, array(
            'ok' => true,
            'room' => $room,
            'since' => (int) $sinceRaw,
            'messages' => $messages,
        ));
    }
    if ($action === 'mesh') {
        if ($method !== 'POST') {
            gsa_mesh_fail(405, 'method');
        }
        $raw = gsa_mesh_read_raw();
        if (!gsa_mesh_hmac_ok($raw)) {
            gsa_mesh_fail(403, 'secret');
        }
        $input = json_decode($raw, true);
        if (!is_array($input)) {
            gsa_mesh_fail(400, 'json');
        }
        unset($input['lat'], $input['lon'], $input['radio']);
        $result = gsa_mesh_accept_mesh($input, time());
        if (empty($result['ok'])) {
            gsa_mesh_fail((int) $result['status'], (string) $result['error'], (int) ($result['retrySec'] ?? 0));
        }
        gsa_mesh_json(200, array(
            'ok' => true,
            'id' => $result['message']['id'],
            'message' => $result['message'],
        ));
    }
    if ($action === 'outbox') {
        if ($method !== 'GET') {
            gsa_mesh_fail(405, 'method');
        }
        $room = isset($_GET['room']) ? trim((string) $_GET['room']) : '';
        if (!gsa_mesh_valid_room($room)) {
            gsa_mesh_fail(400, 'room');
        }
        $sinceRaw = isset($_GET['since']) ? (string) $_GET['since'] : '0';
        if ($sinceRaw !== (string) (int) $sinceRaw || (int) $sinceRaw < 0) {
            gsa_mesh_fail(400, 'since');
        }
        $signed = 'outbox.' . $room . '.' . $sinceRaw;
        if (!gsa_mesh_hmac_ok($signed)) {
            gsa_mesh_fail(403, 'secret');
        }
        $box = gsa_mesh_outbox($room, (int) $sinceRaw);
        $box['ok'] = true;
        $box['room'] = $room;
        gsa_mesh_json(200, $box);
    }
    if ($action === 'presence') {
        if ($method !== 'POST') {
            gsa_mesh_fail(405, 'method');
        }
        $input = gsa_mesh_read_input();
        $result = gsa_mesh_accept_presence($input, gsa_mesh_client_ip(), time());
        if (empty($result['ok'])) {
            gsa_mesh_fail((int) $result['status'], (string) $result['error'], (int) ($result['retrySec'] ?? 0));
        }
        gsa_mesh_json(200, $result);
    }
    if ($action === 'peers') {
        if ($method !== 'GET') {
            gsa_mesh_fail(405, 'method');
        }
        $now = time();
        $peers = gsa_mesh_list_peers($now);
        gsa_mesh_json(200, array(
            'ok' => true,
            'ttl' => GSA_MESH_PRESENCE_TTL,
            'updatedAt' => $now,
            'peers' => $peers,
        ));
    }
    if ($action === 'claim') {
        if ($method !== 'POST') {
            gsa_mesh_fail(405, 'method');
        }
        $input = gsa_mesh_read_input();
        $result = gsa_mesh_claim_message($input, time());
        if (empty($result['ok'])) {
            gsa_mesh_fail((int) $result['status'], (string) $result['error']);
        }
        gsa_mesh_json(200, $result);
    }
    if ($action === 'gateway') {
        if ($method !== 'POST') {
            gsa_mesh_fail(405, 'method');
        }
        $input = gsa_mesh_read_input();
        $result = gsa_mesh_accept_gateway($input, gsa_mesh_client_ip(), time());
        if (empty($result['ok'])) {
            gsa_mesh_fail((int) $result['status'], (string) $result['error'], (int) ($result['retrySec'] ?? 0));
        }
        $resp = array('ok' => true, 'duplicate' => !empty($result['duplicate']));
        if (!empty($result['message'])) {
            $resp['id'] = $result['message']['id'];
            $resp['message'] = $result['message'];
        }
        gsa_mesh_json(200, $resp);
    }
    if ($action === 'status') {
        gsa_mesh_json(200, array('ok' => true, 'radio' => gsa_mesh_bridge_enabled()));
    }
    gsa_mesh_fail(400, 'action');
}

if (!defined('GSA_MESH_RELAY_LIBRARY')) {
    ini_set('display_errors', '0');
    try {
        gsa_mesh_handle();
    } catch (Throwable $error) {
        error_log('mesh relay: ' . $error->getMessage());
        gsa_mesh_fail(500, 'store');
    }
}
