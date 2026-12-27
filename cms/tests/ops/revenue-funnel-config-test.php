<?php

/**
 * @file
 * Config checks for campaign routing, donations, funnel cron, and flags.
 *
 * Run: php cms/tests/ops/revenue-funnel-config-test.php
 */

declare(strict_types=1);

$repo = dirname(__DIR__, 3);
$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$apps = ['gsapp-globalstatus', 'gsapp-noglobe', 'gsapp-bigfoot', 'gsapp-bible', 'gsapp-history', 'gsapp-quietearth', 'gsapp-sdrmesh', 'gsapp-sims', 'gsapp-war'];
foreach ($apps as $app) {
  $conf = file_get_contents($repo . '/deploy/gsapp/' . $app . '/default.conf');
  $ok("$app routes campaign paths", str_contains($conf, '|explore|articles|terminal|puzzles|donate)'));
  $ok("$app proxies funnel cron before globe /api/", strpos($conf, 'location ^~ /api/funnel/') < strpos($conf, 'location /api/'));
  $ok("$app keeps landing and map shell", str_contains($conf, 'try_files /brand-home.html =404;') && str_contains($conf, 'try_files $uri $uri/ /index.html;'));
}

$caddy = file_get_contents($repo . '/cms/docker/Caddyfile');
$ok('Caddy keeps funnel cron on Drupal', str_contains($caddy, '/api/funnel /api/funnel/*'));
$ok('Caddy private headers stay host-gated', str_contains($caddy, 'host globalstatus-cms-stage.fly.dev localhost 127.0.0.1'));

$start = file_get_contents($repo . '/cms/docker/start.sh');
$ok('CMS boot still restores /data/multisite', str_contains($start, '/data/multisite/restore.sh --from-start'));
$ok('Brand boot enables billing, marketing, funnel, and tools', str_contains($start, 'gs_billing gs_marketing gs_funnel gs_tools'));

$billing = file_get_contents($repo . '/cms/web/modules/custom/gs_billing/gs_billing.routing.yml');
$ok('Donate route exists', str_contains($billing, "path: '/donate'"));
$stripe = file_get_contents($repo . '/cms/web/modules/custom/gs_billing/src/Gateway/StripeGateway.php');
$ok('Donation checkout uses payment mode', str_contains($stripe, "'mode' => 'payment'"));
$ok('Stripe still refuses live keys', str_contains($stripe, 'sk_live_'));

$funnel = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/gs_funnel.routing.yml');
$ok('Funnel cron route exists', str_contains($funnel, '/api/funnel/cron'));
$ok('Landing convert flag route exists', str_contains($funnel, '/gs/landing-convert'));
$resend = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/src/Mail/ResendConfig.php');
$ok('Resend dry run stays the default', str_contains($resend, 'GS_RESEND_DRY_RUN'));

$home = file_get_contents($repo . '/deploy/gsapp-landings/globalstatus.app/brand-home.html');
$qe = file_get_contents($repo . '/deploy/gsapp-landings/quietearth.app/brand-home.html');
$ok('Landing conversion block is flagged hidden', str_contains($home, 'data-gs-landing-convert') && str_contains($home, 'hidden'));
$ok('QuietEarth landing keeps a separate list', str_contains($qe, 'name="list" value="quietearth"'));
$ok('Global Status landing keeps PyrateRadio', str_contains($home, 'PyrateRadio'));
$ok('Landing still opens the map at /app/', str_contains($home, 'href="/app/"'));

$fly = file_get_contents($repo . '/cms/fly.toml');
$ok('CMS auto-stop stays on', str_contains($fly, "auto_stop_machines = 'stop'"));
$ok('Public index stays off', str_contains($fly, "GS_PUBLIC_INDEX = '0'"));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
