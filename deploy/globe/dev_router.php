<?php
// Local stand-in for nginx.globe.conf with `php -S`:
//   php -S 127.0.0.1:8820 -t globalstatus deploy/globe/dev_router.php
// with the built site in globalstatus/globe/ (gitignored). Not used in the image.
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$root = $_SERVER['DOCUMENT_ROOT'];
if ($path === '/healthz') { header('Content-Type: text/plain'); echo "ok\n"; return true; }
if (strncmp($path, '/data/', 6) === 0) { http_response_code(403); return true; }
if ($path === '/') { $path = '/globe/index.html'; }
if ($path === '/cesium.html') { $path = '/index.html'; }
if (strncmp($path, '/globe/pkg/', 11) === 0 && is_file($root . $path)) {
    $types = ['wasm' => 'application/wasm', 'js' => 'text/javascript'];
    $ext = pathinfo($path, PATHINFO_EXTENSION);
    header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
    header('Cache-Control: public, max-age=31536000, immutable');
    $accept = $_SERVER['HTTP_ACCEPT_ENCODING'] ?? '';
    foreach (['br' => '.br', 'gzip' => '.gz'] as $enc => $suffix) {
        if (strpos($accept, $enc) !== false && is_file($root . $path . $suffix)) {
            header("Content-Encoding: $enc");
            header('Vary: Accept-Encoding');
            readfile($root . $path . $suffix);
            return true;
        }
    }
    readfile($root . $path);
    return true;
}
if (strncmp($path, '/api/', 5) !== 0) {
    if (is_file($root . $path)) {
        if ($path === '/globe/index.html') { header('Content-Type: text/html; charset=utf-8'); readfile($root . $path); return true; }
        return false;
    }
    http_response_code(404); return true;
}
if (is_file($root . $path . '.json')) {
    header('Content-Type: application/json');
    readfile($root . $path . '.json');
    return true;
}
require $root . '/router.php';
