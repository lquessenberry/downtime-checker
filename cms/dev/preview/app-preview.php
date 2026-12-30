<?php

/**
 * @file
 * Dev sandbox only: serves Lee's App preview frame (gs_preview) on dev.
 *
 * The pane loads gs_preview's app_url, which is the staging globe app
 * (https://globalstatus-stage.fly.dev/). That app only lets the staging CMS
 * frame it (CSP frame-ancestors), so on dev.<domain> the frame stayed blank.
 * On dev the pane points here instead (see settings.dev.php): this script
 * fetches the same preview page from the staging globe app (read-only GET),
 * serves it from the dev host itself so it can be framed, points its preview
 * API origin at this dev host, and serves the app's files under
 * /_dev/app-preview/f/ so nothing depends on the live-app bridge (which has
 * no preview scripts). Nothing here writes anywhere.
 */

declare(strict_types=1);

if ((getenv('DRUPAL_ENV') ?: '') !== 'dev' || !in_array(getenv('FLY_APP_NAME') ?: '', ['', 'globalstatus-cms-dev'], TRUE)) {
  http_response_code(404);
  exit;
}

const GSDEV_PREVIEW_UPSTREAM = 'https://globalstatus-stage.fly.dev';
const GSDEV_PREVIEW_BASE = '/_dev/app-preview';
const GSDEV_PREVIEW_FILES = '/_dev/app-preview/f';

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if (!in_array($method, ['GET', 'HEAD'], TRUE)) {
  header('Allow: GET, HEAD');
  http_response_code(405);
  exit;
}

// The dev front door rewrites to this script and passes the original path in
// gsdev_path (the original query string is kept as is).
$rawPath = $_GET['gsdev_path'] ?? NULL;
if (is_string($rawPath) && $rawPath !== '') {
  $path = $rawPath;
}
else {
  $uri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
  $path = (string) parse_url($uri, PHP_URL_PATH);
}
$params = $_GET;
unset($params['gsdev_path']);
$query = http_build_query($params, '', '&', PHP_QUERY_RFC3986);

if ($path === GSDEV_PREVIEW_BASE . '/boot.js') {
  header('Content-Type: text/javascript; charset=utf-8');
  header('Cache-Control: private, no-store');
  header('X-Robots-Tag: noindex, nofollow, noarchive');
  if ($method !== 'HEAD') {
    readfile(__DIR__ . '/gs-dev-app-preview-boot.js');
  }
  exit;
}

$isShell = in_array($path, [GSDEV_PREVIEW_BASE, GSDEV_PREVIEW_BASE . '/'], TRUE);
$asset = NULL;
if (!$isShell && str_starts_with($path, GSDEV_PREVIEW_FILES . '/')) {
  $asset = substr($path, strlen(GSDEV_PREVIEW_FILES));
  if (!preg_match('#^/[A-Za-z0-9._~!$&\'()*+,;=:@%/-]*$#', $asset) || str_contains($asset, '..') || str_contains($asset, '//')) {
    http_response_code(404);
    exit;
  }
}
// Files the previewed app asks for with a relative URL ("icons/my-location.png")
// resolve against /_dev/app-preview/ itself. Read those from the same upstream.
if (!$isShell && $asset === NULL && str_starts_with($path, GSDEV_PREVIEW_BASE . '/')
  && !str_starts_with($path, GSDEV_PREVIEW_FILES . '/')) {
  $asset = substr($path, strlen(GSDEV_PREVIEW_BASE));
  if (!preg_match('#^/[A-Za-z0-9._~!$&\'()*+,;=:@%/-]*$#', $asset) || str_contains($asset, '..') || str_contains($asset, '//')) {
    http_response_code(404);
    exit;
  }
}
if (!$isShell && $asset === NULL) {
  http_response_code(404);
  exit;
}

$target = GSDEV_PREVIEW_UPSTREAM . ($isShell ? '/' : $asset) . ($query !== '' ? '?' . $query : '');
$headers = ['Accept-Encoding: identity', 'User-Agent: gs-cms-dev-app-preview'];
if (!empty($_SERVER['HTTP_ACCEPT']) && is_string($_SERVER['HTTP_ACCEPT'])) {
  $headers[] = 'Accept: ' . str_replace(["\r", "\n"], '', $_SERVER['HTTP_ACCEPT']);
}
if (!empty($_SERVER['HTTP_RANGE']) && is_string($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=[0-9,-]*$/', $_SERVER['HTTP_RANGE'])) {
  $headers[] = 'Range: ' . $_SERVER['HTTP_RANGE'];
}

$respHeaders = [];
$ch = curl_init($target);
curl_setopt_array($ch, [
  CURLOPT_CUSTOMREQUEST => $method,
  CURLOPT_RETURNTRANSFER => TRUE,
  CURLOPT_FOLLOWLOCATION => FALSE,
  CURLOPT_CONNECTTIMEOUT => 8,
  CURLOPT_TIMEOUT => 60,
  CURLOPT_HTTPHEADER => $headers,
  CURLOPT_HEADERFUNCTION => static function ($ch, string $line) use (&$respHeaders): int {
    $p = strpos($line, ':');
    if ($p !== FALSE) {
      $respHeaders[strtolower(trim(substr($line, 0, $p)))] = trim(substr($line, $p + 1));
    }
    return strlen($line);
  },
]);
$body = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
curl_close($ch);

if ($body === FALSE || $status === 0) {
  http_response_code(502);
  header('Content-Type: text/plain; charset=utf-8');
  echo 'The preview app could not be loaded right now.';
  exit;
}

http_response_code($status);
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
// Only this dev host may frame the preview.
header_remove('X-Frame-Options');
header("Content-Security-Policy: frame-ancestors 'self'");
header('X-Frame-Options: SAMEORIGIN');

if ($isShell && $status === 200) {
  $host = preg_replace('/[^A-Za-z0-9.\-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''));
  $origin = 'https://' . $host;
  $html = (string) $body;
  // Root-relative files come from the preview file route.
  $html = preg_replace('#(\s(?:src|href)=["\'])/(?!/)#i', '$1' . GSDEV_PREVIEW_FILES . '/', $html) ?? $html;
  $html = str_replace('CESIUM_BASE_URL = "/vendor/cesium/"', 'CESIUM_BASE_URL = "' . GSDEV_PREVIEW_FILES . '/vendor/cesium/"', $html);
  // The preview scripts talk to the CMS that frames them: this dev host.
  $html = preg_replace('#(<meta name="gs-cms-preview-origin" content=")[^"]*(")#i', '$1' . $origin . '$2', $html) ?? $html;
  $boot = '<script src="' . GSDEV_PREVIEW_BASE . '/boot.js"></script>';
  $pos = stripos($html, '<head>');
  $html = $pos === FALSE ? $boot . $html : substr_replace($html, "<head>\n  " . $boot, $pos, strlen('<head>'));
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: private, no-store');
  header('Content-Length: ' . strlen($html));
  if ($method !== 'HEAD') {
    echo $html;
  }
  exit;
}

foreach (['content-type', 'cache-control', 'etag', 'last-modified', 'content-range', 'accept-ranges'] as $h) {
  if (isset($respHeaders[$h])) {
    header(ucwords($h, '-') . ': ' . $respHeaders[$h]);
  }
}
if ($status >= 300 && $status < 400 && isset($respHeaders['location'])) {
  $loc = $respHeaders['location'];
  if (str_starts_with($loc, '/')) {
    $loc = GSDEV_PREVIEW_FILES . $loc;
  }
  header('Location: ' . $loc);
}
header('Content-Length: ' . strlen((string) $body));
if ($method !== 'HEAD') {
  echo $body;
}
