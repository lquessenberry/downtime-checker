<?php

/**
 * @file
 * Temporary responses while a Fly deploy prepares the CMS. Never serves files
 * or boots Drupal.
 */

declare(strict_types=1);

header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if ($path === '/livez.php') {
  // Keep only the self-ping open briefly so Fly Proxy can observe the traffic.
  if (($_GET['gs_boot_keepalive'] ?? '') === '1') {
    usleep(2000000);
  }
  http_response_code(200);
  echo 'booting';
  return TRUE;
}

http_response_code(503);
header('Retry-After: 30');
echo 'booting';
return TRUE;
