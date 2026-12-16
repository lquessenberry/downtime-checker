<?php
// No Globe (noglobe.app): street view (street.php, Mapillary) and the message board (board.php).
// Everything else on this site is static.

function json_out($code, $payload)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload);
    exit;
}

require __DIR__ . '/street.php';
require __DIR__ . '/board.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (strncmp($path, '/api/board/', 11) === 0) {
    ngb_route($path, $method);
}
if ($path === '/api/street' && $method === 'GET') {
    gsa_street_near();
}
if (strncmp($path, '/api/street/', 12) === 0 && $method === 'GET') {
    gsa_street_routes($path);
}
json_out(404, array('ok' => false, 'error' => 'not found'));
