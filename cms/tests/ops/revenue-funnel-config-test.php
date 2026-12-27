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
  $ok("$app routes campaign paths", str_contains($conf, '|explore|articles|terminal|puzzles|donate|ma)'));
  $ok("$app proxies funnel cron before globe /api/", strpos($conf, 'location ^~ /api/funnel/') < strpos($conf, 'location /api/'));
  $ok("$app keeps landing and map shell", str_contains($conf, 'try_files /brand-home.html =404;') && str_contains($conf, 'try_files $uri $uri/ /index.html;'));
}

$caddy = file_get_contents($repo . '/cms/docker/Caddyfile');
$ok('Caddy keeps funnel cron on Drupal', str_contains($caddy, '/api/funnel /api/funnel/*'));
$ok('Caddy private headers apply on every domain', !str_contains($caddy, '@gsPrivateCms {
		host globalstatus-cms-stage.fly.dev'));

$start = file_get_contents($repo . '/cms/docker/start.sh');
$ok('CMS boot still restores /data/multisite', str_contains($start, '/data/multisite/restore.sh --from-start'));
$ok('Control-plane boot can preview billing, marketing, funnel, tools, digest, and gs_ma', str_contains($start, 'gs_billing gs_marketing gs_funnel gs_tools gs_digest gs_ma'));
$ok('Default brand boot does not enable modules', !str_contains($start, 'en gs_auth gs_search') && str_contains($start, 'GS_BRAND_BOOTSTRAP'));
$ok('Controlled brand rollout uses brand-rollout.php and does not seed on every boot', str_contains($start, 'brand-rollout.php') && str_contains($start, 'GS_BRAND_BOOTSTRAP'));
$ok('Brand rollout script repairs the support role and enables discovery modules', str_contains(file_get_contents($repo . '/cms/docker/brand-rollout.php'), 'gs_support_agent') && str_contains(file_get_contents($repo . '/cms/docker/brand-rollout.php'), 'gs_tools') && str_contains(file_get_contents($repo . '/cms/docker/brand-rollout.php'), 'gs_marketing'));
$ok('Brand databases run updatedb on image change', str_contains($start, 'drush --uri="https://${domain}" updatedb -y'));
$donate = file_get_contents($repo . '/cms/web/modules/custom/gs_billing/src/Form/DonateForm.php');
$ok('Donate form rate-limits checkout attempts', str_contains($donate, 'gs_billing.donate') && str_contains($donate, 'flood->isAllowed'));
$cronAuth = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/src/FunnelCronAuth.php');
$cronCtl = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/src/Controller/FunnelCronController.php');
$ok('Funnel cron requires a timestamped HMAC and rejects replay', str_contains($cronAuth, 'verifyTimedHmac') && str_contains($cronCtl, 'X-GS-Timestamp') && str_contains($cronCtl, 'replay'));
$ok('Funnel cron stays per-site because brand databases are separate', !str_contains($cronCtl, 'isControlPlane'));
$dam = file_get_contents($repo . '/cms/web/modules/custom/gs_dam/assets/beauty/manifest.json');
$ok('DAM manifest uses repo-relative paths', !str_contains($dam, '/workspace') && str_contains($dam, 'cms/web/modules/custom/gs_dam/assets/beauty'));

$billing = file_get_contents($repo . '/cms/web/modules/custom/gs_billing/gs_billing.routing.yml');
$ok('Donate route exists', str_contains($billing, "path: '/donate'"));
$stripe = file_get_contents($repo . '/cms/web/modules/custom/gs_billing/src/Gateway/StripeGateway.php');
$ok('Donation checkout uses payment mode', str_contains($stripe, "'mode' => 'payment'"));
$ok('Stripe still refuses live keys', str_contains($stripe, 'sk_live_'));

$funnel = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/gs_funnel.routing.yml');
$ok('Funnel cron route exists', str_contains($funnel, '/api/funnel/cron'));
$cron = file_get_contents($repo . '/cms/web/modules/custom/gs_funnel/src/Controller/FunnelCronController.php');
$ok('Funnel cron also runs gs_ma batches', str_contains($cron, 'MaHooks::runBatches'));
$maRoutes = file_get_contents($repo . '/cms/web/modules/custom/gs_ma/gs_ma.routing.yml');
$ok('Marketing automation public routes exist', str_contains($maRoutes, "path: '/ma/{slug}'") && str_contains($maRoutes, "path: '/gs/ma/unsubscribe'") && str_contains($maRoutes, "path: '/gs/ma/track'"));
$unsub = file_get_contents($repo . '/cms/web/modules/custom/gs_ma/src/Controller/PublicController.php');
$ok('Unsubscribe requires a token', str_contains($unsub, 'unsubscribeByToken') && !str_contains($unsub, "query->get('email')"));
$ok('Bounce webhook requires HMAC', str_contains($unsub, 'verifyHmac'));
$ok('Public tracking ignores email and conversion events', str_contains($unsub, "unset(\$in['email']") && str_contains($unsub, "['visit', 'wiki', 'map', 'tour', 'quiz']"));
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
