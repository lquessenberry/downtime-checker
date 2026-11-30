<?php
// Local php -S front door. Fly uses nginx; GoDaddy uses .htaccess.
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$root = __DIR__;
if ($path === '/') {
    $path = '/index.html';
}
$file = $root . $path;
// CMS export mirror (same as the Caddyfile /cms/v1 handlers).
if (strncmp($path, '/cms/', 5) === 0) {
    $rel = substr($path, strlen('/cms/v1/'));
    $ok = strncmp($path, '/cms/v1/', 8) === 0 && ($rel === 'app-config.json'
        || preg_match('#^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)?\.[0-9a-f]{16}\.(json|geojson)$#', $rel));
    $src = $root . '/data/cms/v1/' . $rel;
    if (!$ok || strpos($rel, '..') !== false || !is_file($src)) {
        http_response_code(404);
        header('Content-Type: application/json');
        echo '{"error":"Not found"}';
        return true;
    }
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: ' . ($rel === 'app-config.json' ? 'public, max-age=60' : 'public, max-age=31536000, immutable'));
    readfile($src);
    return true;
}
if (strncmp($path, '/api', 4) !== 0 && is_file($file)) {
    return false;
}
require $root . '/router.php';
