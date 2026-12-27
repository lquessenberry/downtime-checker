<?php

/**
 * @file
 * Combined revenue + marketing-automation loop in dry run.
 *
 * Run from cms/: php tests/ma/combined-loop-test.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2) . '/web/modules/custom/gs_ma/src/Engine';
require $root . '/Sql.php';
require $root . '/PdoSql.php';
require $root . '/Schema.php';
require $root . '/Flag.php';
require $root . '/Copy.php';
require $root . '/Catalog.php';
require $root . '/FrequencyCap.php';
require $root . '/Automation.php';
require dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/Lead/LeadValidator.php';
require dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/Support/Text.php';

use Drupal\gs_funnel\Lead\LeadValidator;
use Drupal\gs_ma\Engine\Automation;
use Drupal\gs_ma\Engine\Flag;
use Drupal\gs_ma\Engine\FrequencyCap;
use Drupal\gs_ma\Engine\PdoSql;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$ok('GS_MA_ENABLED stays off by default', Flag::enabled([]) === FALSE);
$ok('dry run stays on', Flag::resendDryRun(['GS_RESEND_DRY_RUN' => '1']) === TRUE);
$ok('push dry run stays on', Flag::pushDryRun(['GS_PUSH_DRY_RUN' => '1']) === TRUE);

$ok('persona form with consent still asks only for the Global Status list', LeadValidator::requestedLists(['email' => 'a@b.co', 'consent' => '1']) === ['globalstatus']);
$ok('explore results with no list chosen subscribe nobody', LeadValidator::requestedLists(['email' => 'a@b.co', 'consent' => '1', 'list_choice' => '1']) === []);
$ok('explore can request both lists independently', LeadValidator::requestedLists(['consent' => '1', 'list_choice' => '1', 'list_globalstatus' => '1', 'list_quietearth' => '1']) === ['globalstatus', 'quietearth']);
$ok('optional second-list consent is honored', LeadValidator::requestedLists(['consent' => '1', 'list' => 'globalstatus', 'also_consent' => '1', 'also_list' => 'quietearth']) === ['globalstatus', 'quietearth']);
$ok('second list without also_consent is ignored', LeadValidator::requestedLists(['consent' => '1', 'list' => 'globalstatus', 'also_list' => 'quietearth']) === ['globalstatus']);
$ok('second list can be chosen without the main consent', LeadValidator::requestedLists(['also_consent' => '1', 'also_list' => 'quietearth', 'list' => 'globalstatus']) === ['quietearth']);
$ok('tour and article forms do not pre-tick a list', !str_contains(file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_explore/src/PageRenderer.php'), "checked"));

$pdo = new PDO('sqlite::memory:');
$sql = new PdoSql($pdo);
$live = 0;
$ma = new Automation($sql, 'combined-salt', TRUE, static function () use (&$live): void {
  $live++;
});
$ma->installAndSeed();
$t0 = strtotime('2026-12-10 16:00:00 UTC');

$anon = $ma->signup(['email' => 'lee@example.test', 'domain' => 'globalstatus.app', 'consent' => 0], $t0);
$ok('no consent means no list membership', $anon['ok'] === FALSE);

$gs = $ma->signup([
  'email' => 'lee@example.test',
  'domain' => 'noglobe.app',
  'list' => 'globalstatus',
  'consent' => 1,
  'path' => '/',
  'utm_source' => 'landing',
], $t0 + 10);
$ok('landing-style Global Status signup enrolls the consented list', $gs['ok'] && ($gs['list'] ?? '') === 'globalstatus');

$qe = $ma->signup([
  'email' => 'lee@example.test',
  'domain' => 'noglobe.app',
  'list' => 'quietearth',
  'consent' => 1,
  'path' => '/explore/results',
], $t0 + 20);
$ok('the same person can explicitly join QuietEarth later', $qe['ok'] && ($qe['list'] ?? '') === 'quietearth' && count($ma->contactsByEmail('lee@example.test')) === 2);

$ma->enrollFromTriggers($t0 + 20);
$run = $ma->runDue($t0 + 20, 40);
$ok('cron batch sends dry-run welcome mail', ($run['emailed'] ?? 0) >= 1, json_encode($run));
$ok('live transport unused', $live === 0);

$cid = (int) $gs['contact_id'];
$welcome = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'welcome'", [$cid]);
$ok('welcome stored once for the Global Status membership', count($welcome) === 1);

FrequencyCap::record($sql, 'lee@example.test', $t0 + 20);
$ok('shared cap counts the mailbox, not each list', FrequencyCap::count($sql, 'lee@example.test', $t0 + 20) >= 2);
$ok('shared cap blocks a third marketing email the same UTC day', FrequencyCap::allow($sql, 'lee@example.test', $t0 + 20) === FALSE);

$beforeNurture = $sql->all("SELECT id FROM gs_ma_enrollment WHERE contact_id = ? AND status = 'active'", [$cid]);
$don = $ma->convert(['email' => 'lee@example.test', 'kind' => 'donation', 'value_cents' => 1200, 'path' => '/donate'], $t0 + 30);
$ok('donation conversion records without creating a new list', $don['ok'] === TRUE && count($ma->contactsByEmail('lee@example.test')) === 2);
$after = $sql->all("SELECT e.status, c.id FROM gs_ma_enrollment e INNER JOIN gs_ma_campaign c ON c.id = e.campaign_id WHERE e.contact_id = ? AND c.id LIKE 'welcome-%'", [$cid]);
$ok('donation stops welcome nurture', $after !== [] && !in_array('active', array_column($after, 'status'), TRUE), json_encode($after));
$ok('active enrollments existed before conversion', $beforeNurture !== []);

$orphan = $ma->convert(['email' => 'donor-only@example.test', 'kind' => 'donation', 'value_cents' => 800, 'path' => '/donate', 'domain' => 'globalstatus.app'], $t0 + 40);
$ok('a donation from an unknown address does not auto-subscribe', $orphan['ok'] === TRUE && ($orphan['enrolled'] ?? TRUE) === FALSE && $ma->contactsByEmail('donor-only@example.test') === []);

$sub = $ma->convert(['email' => 'lee@example.test', 'kind' => 'subscription', 'value_cents' => 700, 'path' => '/subscribe'], $t0 + 4 * 86400);
$ok('subscription conversion marks the customer lifecycle', $sub['ok'] && $ma->contactByEmailAndList('lee@example.test', 'globalstatus')['lifecycle'] === 'customer');

$tok = $ma->unsubscribeToken($cid, 'lee@example.test', 'globalstatus');
$ok('unsubscribe without a valid token fails', $ma->unsubscribeByToken('nope', $t0 + 50) === FALSE);
$ok('token unsubscribe leaves the other list alone', $ma->unsubscribeByToken($tok, $t0 + 51) && (int) $ma->contactByEmailAndList('lee@example.test', 'quietearth')['unsubscribed'] === 0);

$ok('live transport still unused', $live === 0);

$cron = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/Controller/FunnelCronController.php');
$ok('signed funnel cron runs gs_ma batches', str_contains($cron, 'MaHooks::runBatches'));
$welcomeProc = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/WelcomeProcessor.php');
$ok('funnel welcome yields to gs_ma when the flag is on', str_contains($welcomeProc, 'GS_MA_ENABLED'));
$billing = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_billing/src/Billing.php');
$ok('donate webhook records an automation conversion', str_contains($billing, "recordMaConversion(\$email, 'donation'"));
$ok('DigestStore.php is untouched by this loop', !str_contains(file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_digest/src/DigestStore.php'), 'gs_ma'));

echo "1.." . $count . "\n";
echo $fails ? "# $fails failed\n" : "# all passed\n";
exit($fails ? 1 : 0);
