<?php

/**
 * Single-origin front door: serves the globe app's HTML shell at /globe.
 *
 * Caddy routes /globe here (never through Drupal). The shell is fetched from
 * the app over Fly's private network (GS_APP_UPSTREAM), and one small script
 * tag is added before </body>: the "back to the site" bar (Home, Pricing,
 * Sign in). Everything else the page loads (assets, /api, /sw.js, manifest)
 * is proxied by Caddy unchanged. The app's own URL keeps working on its own.
 *
 * ETag: the upstream ETag gets a "-gsf<ver>" suffix, If-None-Match is mapped
 * back, so a 304 from the app is a 304 here. No cookies are forwarded.
 */

declare(strict_types=1);

const GSF_VER = '3';

$upstream = getenv('GS_APP_UPSTREAM') ?: 'globalstatus-stage.internal:8080';
if (!preg_match('/^[A-Za-z0-9.\-]+(:\d+)?$|^\[[0-9a-fA-F:]+\](:\d+)?$/', $upstream)) {
  http_response_code(500);
  exit('Bad GS_APP_UPSTREAM');
}

$uri = (string) ($_SERVER['REQUEST_URI'] ?? '/globe');
$path = (string) parse_url($uri, PHP_URL_PATH);
$qs = (string) ($_SERVER['QUERY_STRING'] ?? '');
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

// One canonical address: /globe (no trailing slash, so the app's relative
// asset paths resolve from the site root).
if ($path !== '/globe') {
  header('Location: /globe' . ($qs !== '' ? '?' . $qs : ''), TRUE, 308);
  exit;
}
if ($method !== 'GET' && $method !== 'HEAD') {
  http_response_code(405);
  header('Allow: GET, HEAD');
  exit;
}

$suffix = '-gsf' . GSF_VER;
$send = [
  'Accept: text/html',
  'Accept-Encoding: identity',
  'User-Agent: gs-front-door/' . GSF_VER,
  'X-Forwarded-Proto: https',
  'X-Forwarded-Host: ' . preg_replace('/[^A-Za-z0-9.:\-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')),
];
foreach (['HTTP_FLY_CLIENT_IP' => 'Fly-Client-IP', 'HTTP_ACCEPT_LANGUAGE' => 'Accept-Language'] as $k => $h) {
  if (!empty($_SERVER[$k])) {
    $send[] = $h . ': ' . substr(preg_replace('/[\r\n]/', '', (string) $_SERVER[$k]), 0, 200);
  }
}
$inm = (string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '');
if ($inm !== '' && str_contains($inm, $suffix) && empty($_COOKIE['gs_sg'])) {
  $send[] = 'If-None-Match: ' . str_replace($suffix . '"', '"', preg_replace('/[\r\n]/', '', $inm));
}

$ctx = stream_context_create(['http' => [
  'method' => 'GET',
  'header' => implode("\r\n", $send),
  'timeout' => 8,
  'ignore_errors' => TRUE,
  'follow_location' => 0,
  'protocol_version' => 1.1,
]]);
$body = @file_get_contents('http://' . $upstream . '/' . ($qs !== '' ? '?' . $qs : ''), FALSE, $ctx);
$hdrs = $http_response_header ?? [];

$status = 0;
$fwd = [];
foreach ($hdrs as $i => $line) {
  if ($i === 0 || preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
    if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
      $status = (int) $m[1];
      $fwd = [];
    }
    continue;
  }
  [$name, $value] = array_pad(explode(':', $line, 2), 2, '');
  $fwd[strtolower(trim($name))] = trim($value);
}

if ($body === FALSE || $status === 0 || $status >= 500) {
  http_response_code(502);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-store');
  echo '<!doctype html><meta charset="utf-8"><title>Global Status</title><p>The live globe is restarting. Try again in a moment, or <a href="/">go home</a>.</p>';
  exit;
}

http_response_code($status);
foreach (['content-type', 'cache-control', 'content-security-policy', 'x-frame-options', 'referrer-policy', 'x-content-type-options', 'last-modified'] as $h) {
  if (isset($fwd[$h])) {
    header(ucwords($h, '-') . ': ' . $fwd[$h]);
  }
}
if (isset($fwd['etag'])) {
  $et = $fwd['etag'];
  header('ETag: ' . (str_ends_with($et, '"') ? substr($et, 0, -1) . $suffix . '"' : $et . $suffix));
}
header('Vary: Accept-Encoding');

if ($status === 304 || $method === 'HEAD') {
  exit;
}

$host = preg_replace('/[^A-Za-z0-9.:\-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''));
$inject = '';
if ($host !== '' && stripos($body, 'rel="canonical"') === FALSE) {
  $inject .= '<link rel="canonical" href="https://' . $host . '/globe">';
}
$head_pos = stripos($body, '</head>');
if ($inject !== '' && $head_pos !== FALSE) {
  $body = substr_replace($body, $inject, $head_pos, 0);
}
// Hold layer activations until package permissions are known (globe-gate.js).
// Synchronous and in <head>, so it wraps the layer APIs before the app scripts run.
$gate = '<script src="/gs-front/globe-gate.js?v=' . GSF_VER . '"></script>';
$head_pos = stripos($body, '</head>');
$body = $head_pos === FALSE ? $gate . $body : substr_replace($body, $gate, $head_pos, 0);
// Brand preview (/globe?...&brand_preview=<brand>): the staging globe lacks the
// brand-only scripts and styles (Bible scripts, site-layers.js, ...). Keep the
// staging page and its core scripts, and add the brand page's own tags for files
// the staging page does not load. Those files, and the brand data folders, are
// passed through to the brand's public site by the Caddy rules (gs_brand query
// on root scripts/styles, gs_brand cookie for data and image folders).
$gsBrands = ['noglobe.app', 'quietearth.app', 'sdr-mesh.app', 'globalsims.app', 'globalhistory.app', 'globalbiblehistory.app', 'globalwarhistory.app', 'globalbigfootsightings.app'];
$gsBrand = strtolower(trim((string) ($_GET['brand_preview'] ?? '')));
if ($gsBrand !== '' && in_array($gsBrand, $gsBrands, TRUE) && $status === 200) {
  $bctx = stream_context_create(['http' => [
    'method' => 'GET',
    'header' => "Accept: text/html\r\nAccept-Encoding: identity\r\nUser-Agent: gs-front-door/" . GSF_VER,
    'timeout' => 8,
    'ignore_errors' => TRUE,
    'follow_location' => 0,
  ]]);
  $brandHtml = @file_get_contents('https://' . $gsBrand . '/globe', FALSE, $bctx);
  $brandOk = FALSE;
  foreach ($http_response_header ?? [] as $line) {
    if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $bm)) {
      $brandOk = ((int) $bm[1] === 200);
    }
  }
  if (is_string($brandHtml) && $brandOk) {
    $stagingPaths = [];
    if (preg_match_all('#<(?:script|link)\b[^>]*?\s(?:src|href)="(/[^"?]*)#i', $body, $sm)) {
      foreach ($sm[1] as $sp) {
        $stagingPaths[$sp] = TRUE;
      }
    }
    $css = '';
    $js = '';
    $late = '';
    $siteLayers = '';
    if (preg_match_all('#<script\b(?![^>]*\ssrc=)[^>]*>.*?<\/script>|<script\b[^>]*\ssrc="/[^"]*"[^>]*>\s*<\/script>|<link\b[^>]*\shref="/[^"]*"[^>]*>#is', $brandHtml, $tm)) {
      foreach ($tm[0] as $tag) {
        if (preg_match('#\s(?:src|href)="(/[^"?]*)([^"]*)"#i', $tag, $am)) {
          $ap = $am[1];
          if (isset($stagingPaths[$ap]) || !preg_match('#^/[A-Za-z0-9._-]+\.(?:js|css|mjs)$#', $ap)) {
            continue;
          }
          $q = $am[2];
          $nq = $q === '' ? '?gs_brand=' . $gsBrand : $q . '&amp;gs_brand=' . $gsBrand;
          $newTag = str_replace($am[0], ' ' . (stripos($am[0], 'src=') !== FALSE && stripos($am[0], 'href=') === FALSE ? 'src' : 'href') . '="' . $ap . $nq . '"', $tag);
          if (stripos($tag, '<link') === 0) {
            $css .= '  ' . $newTag . "\n";
          }
          elseif ($ap === '/site-layers.js') {
            $siteLayers .= '  ' . $newTag . "\n";
          }
          else {
            $js .= '  ' . $newTag . "\n";
          }
        }
        elseif (str_contains($tag, 'window.SITE_LAYERS')) {
          $late .= '  ' . $tag . "\n";
        }
      }
    }
    $late .= $siteLayers;
    if ($css !== '') {
      $hp = stripos($body, '</head>');
      if ($hp !== FALSE) {
        $body = substr_replace($body, $css, $hp, 0);
      }
    }
    if ($js !== '') {
      // Brand layer scripts register before extra-layers.js builds the layers.
      $ep = stripos($body, '<script src="/extra-layers.js');
      if ($ep !== FALSE) {
        $ls = strrpos(substr($body, 0, $ep), "\n");
        $body = substr_replace($body, $js, $ls === FALSE ? $ep : $ls + 1, 0);
      }
      else {
        $bp = strripos($body, '</body>');
        $body = $bp === FALSE ? $body . $js : substr_replace($body, $js, $bp, 0);
      }
    }
    if ($late !== '') {
      $bp = strripos($body, '</body>');
      $body = $bp === FALSE ? $body . $late : substr_replace($body, $late, $bp, 0);
    }
    setcookie('gs_brand', $gsBrand, ['expires' => 0, 'path' => '/', 'secure' => TRUE, 'httponly' => FALSE, 'samesite' => 'Lax']);
    header('Cache-Control: private, no-store');
  }
}

$hasSg = !empty($_COOKIE['gs_sg']);
if ($hasSg) {
  header('Cache-Control: private, no-store');
  header('Vary: Accept-Encoding, Cookie');
}
$tag = '<script src="/gs-front/gs-search.js?v=' . GSF_VER . '" defer></script>'
  . '<script src="/gs-front/globe-nav.js?v=' . GSF_VER . '"' . ($hasSg ? ' data-gs-sg="1"' : '') . ' defer></script>';
$pos = strripos($body, '</body>');
$body = $pos === FALSE ? $body . $tag : substr_replace($body, $tag, $pos, 0);
echo $body;
