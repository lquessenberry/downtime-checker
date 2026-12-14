<?php

/**
 * @file
 * gs_seo routes on a LOCAL test site only (never staging):
 *   drush php:script tests/seo/seo-routes-test.php
 * Renders every admin page and JSON endpoint as uid 1, checks anonymous gets
 * 403 and that POST needs the CSRF header token.
 */

declare(strict_types=1);

use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$n = 0;
$ok = static function (string $name, bool $pass, string $extra = '') use (&$fails, &$n): void {
  $n++;
  echo ($pass ? 'ok' : 'not ok') . " $n - $name" . ($pass || $extra === '' ? '' : " ($extra)") . "\n";
  $fails += $pass ? 0 : 1;
};
$kernel = \Drupal::service('http_kernel');
$session = \Drupal::service('session');
$req = static function (string $path, string $method = 'GET', array $headers = [], string $body = '') use ($kernel, $session) {
  $r = Request::create($path, $method, [], [], [], [], $body);
  foreach ($headers as $k => $v) {
    $r->headers->set($k, $v);
  }
  $r->setSession($session);
  // One CLI process serves many requests here; keep the router's context in step.
  \Drupal::service('router.request_context')->fromRequest($r);
  return $kernel->handle($r);
};

\Drupal::currentUser()->setAccount(User::load(1));
// POST first: route match, CSRF access check and controller, step by step (the CLI
// kernel keeps a GET request context between sub-requests).
$post = static function (string $op, array $body, ?string $token) {
  $r = Request::create("/admin/gs/api/seo/$op", 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($body));
  if ($token !== NULL) {
    $r->headers->set('X-CSRF-Token', $token);
  }
  $r->setSession(\Drupal::service('session'));
  // Look like a browser with a Drupal session cookie, which is when CSRF applies.
  $r->cookies->set(\Drupal::service('session_configuration')->getOptions($r)['name'], 'test');
  \Drupal::service('router.request_context')->fromRequest($r);
  $r->attributes->add(\Drupal::service('router.no_access_checks')->matchRequest($r));
  \Drupal::requestStack()->push($r);
  $allowed = \Drupal::service('access_manager')->checkRequest($r, \Drupal::currentUser());
  $res = $allowed ? \Drupal\gs_seo\Controller\SeoController::create(\Drupal::getContainer())->apiPost($op, $r) : NULL;
  \Drupal::requestStack()->pop();
  return [$allowed, $res];
};
[$allowed] = $post('score', ['nid' => 1, 'keyword' => 'tornado map'], NULL);
$ok('post without csrf token refused', !$allowed);
[$allowed] = $post('score', ['nid' => 1, 'keyword' => 'tornado map'], 'wrong');
$ok('post with a wrong token refused', !$allowed);
$token = \Drupal::service('csrf_token')->get('X-CSRF-Token request header');
[$allowed, $res] = $post('score', ['nid' => 1, 'keyword' => 'tornado map'], $token);
$j = $res ? json_decode((string) $res->getContent(), TRUE) : [];
$ok('post score with csrf', $allowed && isset($j['score']), $res ? mb_substr((string) $res->getContent(), 0, 200) : 'denied');
[$allowed, $res] = $post('research', ['seed' => 'hiroshima map'], $token);
$ok('memorial seed blocked', $allowed && str_contains((string) $res->getContent(), '"blocked"') && (json_decode((string) $res->getContent(), TRUE)['keywords'] ?? [1]) === []);

\Drupal::currentUser()->setAccount(User::getAnonymousUser());
$ok('anonymous dashboard 403', $req('/admin/reports/gs-seo')->getStatusCode() === 403);
$ok('anonymous api 403', $req('/admin/gs/api/seo/dashboard')->getStatusCode() === 403);

\Drupal::currentUser()->setAccount(User::load(1));
foreach (['/admin/reports/gs-seo', '/admin/reports/gs-seo/keywords', '/admin/reports/gs-seo/ranks', '/admin/reports/gs-seo/audit', '/admin/reports/gs-seo/links', '/admin/reports/gs-seo/gap', '/admin/reports/gs-seo/ppc', '/admin/reports/gs-seo/serps', '/admin/reports/gs-seo/sources', '/admin/config/search/gs-seo', '/node/1/seo'] as $p) {
  $res = $req($p);
  $ok("admin page $p renders", $res->getStatusCode() === 200, (string) $res->getStatusCode() . ' ' . mb_substr(strip_tags((string) $res->getContent()), 0, 300));
}
foreach (['dashboard', 'ranks', 'rank-history', 'lists', 'keywords', 'audit-runs', 'links', 'domains', 'gap', 'ppc', 'serps', 'targets', 'sources'] as $op) {
  $res = $req("/admin/gs/api/seo/$op" . ($op === 'ppc' ? '?list=test' : ''));
  $json = json_decode((string) $res->getContent(), TRUE);
  $ok("api $op is JSON", $res->getStatusCode() === 200 && is_array($json), (string) $res->getStatusCode() . ' ' . mb_substr((string) $res->getContent(), 0, 200));
}
$ok('api unknown op 404', $req('/admin/gs/api/seo/nope')->getStatusCode() === 404);
$ok('api source status hides secrets', !str_contains((string) $req('/admin/gs/api/seo/sources')->getContent(), 'private_key'));
$t = json_decode((string) $req('/admin/gs/api/seo/targets')->getContent(), TRUE);
$ok('target saved', ($t[0]['keyword'] ?? '') === 'tornado map');
echo $fails ? "# FAILED $fails of $n\n" : "# all $n passed\n";
