<?php

/**
 * @file
 * Unit tests for wiki/map redirects, allowlists, and private cache headers.
 *
 * Run: php cms/tests/go-redirect/redirect-unit.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2);
require_once $root . '/web/modules/custom/gs_auth/src/SoftGateEvaluator.php';
require_once $root . '/web/modules/custom/gs_auth/src/MapRedirector.php';
require_once $root . '/web/modules/custom/gs_auth/src/PrivateResponseHeaders.php';

use Drupal\gs_auth\MapRedirector;
use Drupal\gs_auth\PrivateResponseHeaders;
use Drupal\gs_auth\SoftGateEvaluator;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$chicago = SoftGateEvaluator::validateTargetUrl('https://noglobe.app/globe?flat=1&lat=41.8781&lon=-87.6298&z=120000');
$ok('chicago noglobe URL is allowed', is_array($chicago) && $chicago['domain'] === 'noglobe.app');

$indexHtml = SoftGateEvaluator::validateTargetUrl('https://globalstatus.app/index.html?lat=41.8781&lon=-87.6298&z=120000&on=x:demo');
$ok('live hosts accept /index.html map targets on the nine domains', is_array($indexHtml) && str_starts_with($indexHtml['url'], 'https://globalstatus.app/globe?'));
$ok('normalized /index.html keeps camera and layer', is_array($indexHtml) && str_contains($indexHtml['query'], 'lat=41.8781') && str_contains($indexHtml['query'], 'on=x:demo'));

$appPath = SoftGateEvaluator::validateTargetUrl('https://noglobe.app/app/?flat=1&lat=1&lon=2');
$ok('live hosts accept /app/ map targets on the nine domains', is_array($appPath) && $appPath['url'] === 'https://noglobe.app/globe?flat=1&lat=1&lon=2');
$cross = SoftGateEvaluator::validateTargetUrl('https://noglobe.app/globe');
$ok('cross-brand /globe URL is allowed', is_array($cross) && $cross['domain'] === 'noglobe.app');
$www = SoftGateEvaluator::validateTargetUrl('https://www.noglobe.app/globe');
$ok('www on an allowlisted domain normalizes to the apex host', is_array($www) && $www['domain'] === 'noglobe.app');
$ok('non-map path on an allowlisted domain is rejected', SoftGateEvaluator::validateTargetUrl('https://noglobe.app/admin') === NULL);

$ok('arbitrary external URL is rejected', SoftGateEvaluator::validateTargetUrl('https://evil.example/globe') === NULL);
$ok('protocol-relative URL is rejected', SoftGateEvaluator::validateTargetUrl('//noglobe.app/globe') === NULL);
$ok('http URL is rejected', SoftGateEvaluator::validateTargetUrl('http://noglobe.app/globe') === NULL);
$ok('javascript URL is rejected', SoftGateEvaluator::validateTargetUrl('javascript:alert(1)') === NULL);

$query = SoftGateEvaluator::withDirectQueryParams($chicago['query'] ?? '');
$anonLive = MapRedirector::destination('globalstatus.app', $chicago, 'noglobe.app', $query, 'chicago');
$ok('anonymous live cross-domain hop uses Trusted destination host', $anonLive['external'] === TRUE && str_starts_with($anonLive['url'], 'https://noglobe.app/go/map?'));
$ok('anonymous live hop keeps Chicago camera', str_contains(rawurldecode($anonLive['url']), 'lat=41.8781') && str_contains(rawurldecode($anonLive['url']), 'lon=-87.6298'));
$ok('anonymous live hop keeps flat layer flag', str_contains(rawurldecode($anonLive['url']), 'flat=1'));
$ok('anonymous live hop is allowlisted', MapRedirector::isAllowedExternalUrl($anonLive['url']));

$authLive = MapRedirector::destination('globalstatus.app', $chicago, 'noglobe.app', $query, 'chicago');
$ok('authenticated live redirect matches anonymous map state', $authLive['url'] === $anonLive['url']);

$same = SoftGateEvaluator::validateTargetUrl('https://globalstatus.app/globe?lat=41.8781&lon=-87.6298&z=120000');
$sameQuery = SoftGateEvaluator::withDirectQueryParams($same['query'] ?? '');
$sameDest = MapRedirector::destination('globalstatus.app', $same, 'globalstatus.app', $sameQuery, 'chicago');
$ok('same-domain live link stays on /globe', $sameDest['same_origin'] === TRUE && str_starts_with($sameDest['url'], '/globe?'));
$ok('same-domain live link keeps Chicago camera', str_contains($sameDest['url'], 'lat=41.8781') && str_contains($sameDest['url'], 'splash=0') && str_contains($sameDest['url'], 'welcome=0'));

$stage = MapRedirector::destination('globalstatus-cms-stage.fly.dev', $chicago, 'noglobe.app', $query, 'chicago');
$ok('staging keeps same-origin /globe', $stage['same_origin'] === TRUE && str_starts_with($stage['url'], '/globe?'));
$ok('staging adds brand_preview for noglobe', str_contains($stage['url'], 'brand_preview=noglobe.app'));
$ok('staging chicago keeps flat and camera', str_contains($stage['url'], 'flat=1') && str_contains($stage['url'], 'lat=41.8781'));

$gsapp = MapRedirector::destination('gsapp-globalstatus.fly.dev', $chicago, 'noglobe.app', $query, 'chicago');
$ok('gsapp fly host is not treated as CMS staging', $gsapp['external'] === TRUE);

$ok('evil destination is not allowlisted', MapRedirector::isAllowedExternalUrl('https://evil.example/go/map') === FALSE);
$ok('http destination is not allowlisted', MapRedirector::isAllowedExternalUrl('http://noglobe.app/go/map') === FALSE);

$ok('login path is private', PrivateResponseHeaders::matches('/user/login'));
$ok('start path is private', PrivateResponseHeaders::matches('/start'));
$ok('go wiki path is private', PrivateResponseHeaders::matches('/go/wiki/chicago'));
$ok('go map path is private', PrivateResponseHeaders::matches('/go/map'));
$ok('search path is private', PrivateResponseHeaders::matches('/api/gs-search'));
$ok('wiki article path stays cacheable by this rule', PrivateResponseHeaders::matches('/wiki/chicago') === FALSE);
$ok('subscribe path is private', PrivateResponseHeaders::matches('/subscribe/supporter-monthly'));
$ok('donate path is private', PrivateResponseHeaders::matches('/donate') && PrivateResponseHeaders::matches('/donate/thanks'));
$ok('billing cancel and checkout success are private', PrivateResponseHeaders::matches('/billing/cancel/12/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa') && PrivateResponseHeaders::matches('/billing/stripe/success'));
$ok('account path is private', PrivateResponseHeaders::matches('/account'));
$subscriber = file_get_contents($root . '/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php');
$ok('private cache subscriber is not host-gated', !str_contains($subscriber, 'isControlHost'));
$headers = PrivateResponseHeaders::apply(['Cache-Control' => 'max-age=300, public']);
$ok('private helper replaces public max-age', $headers['Cache-Control'] === 'private, no-store');
$ok('private helper adds Vary Cookie', $headers['Vary'] === 'Cookie');

$controller = file_get_contents($root . '/web/modules/custom/gs_auth/src/Controller/MapWrapperController.php');
$ok('controller uses TrustedRedirectResponse', str_contains($controller, 'TrustedRedirectResponse'));
$ok('live cross-brand hops use a trusted redirect', str_contains($controller, 'new TrustedRedirectResponse($dest, 302, $headers)'));
$ok('controller still signs gs_sg cookie', str_contains($controller, 'SoftGateEvaluator::COOKIE'));
$ok('controller still loads published wiki nodes only', str_contains($controller, "condition('status', 1)"));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
