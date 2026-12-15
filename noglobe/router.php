<?php
// No Globe (noglobe.app): the only backend is street view (street.php, Mapillary).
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

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if ($path === '/api/street' && $method === 'GET') {
    gsa_street_near();
}
if (strncmp($path, '/api/street/', 12) === 0 && $method === 'GET') {
    gsa_street_routes($path);
}
json_out(404, array('ok' => false, 'error' => 'not found'));
