<?php

/**
 * @file
 * Full marketing-automation loop in dry-run mode. PHP + SQLite only.
 *
 * Run from cms/: php tests/ma/ma-flow-test.php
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

use Drupal\gs_ma\Engine\Automation;
use Drupal\gs_ma\Engine\Catalog;
use Drupal\gs_ma\Engine\Copy;
use Drupal\gs_ma\Engine\Flag;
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

$ok('feature flag is off by default', Flag::enabled([]) === FALSE);
$ok('feature flag turns on only for explicit truthy values', Flag::enabled(['GS_MA_ENABLED' => '1']) === TRUE);
$ok('Resend dry run is the default', Flag::resendDryRun([]) === TRUE);
$ok('Resend dry run stays on for empty and junk values', Flag::resendDryRun(['GS_RESEND_DRY_RUN' => '']) && Flag::resendDryRun(['GS_RESEND_DRY_RUN' => 'maybe']));
$ok('push dry run is the default', Flag::pushDryRun([]) === TRUE);
$ok('QuietEarth is the only quietearth-list domain', Catalog::listForDomain('quietearth.app') === 'quietearth' && Catalog::listForDomain('globalstatus.app') === 'globalstatus' && Catalog::listForDomain('globalsims.app') === 'globalstatus');
$ok('nine domains are catalogued', count(Catalog::DOMAINS) === 9);
$ok('default campaigns cover every domain', count(Catalog::campaigns()) === 36);

$banned = FALSE;
foreach (Copy::domains() as $row) {
  $blob = strtolower(json_encode($row));
  if (str_contains($blob, 'osint')) {
    $banned = TRUE;
  }
}
foreach (Copy::pendingWopr() as $row) {
  if (str_contains(strtolower($row['text']), 'osint')) {
    $banned = TRUE;
  }
}
$ok('customer-facing catalog copy never uses the banned jargon term', !$banned);
$ok('SDR Mesh copy keeps PyrateRadio', str_contains(Copy::domains()['sdr-mesh.app']['headline'], 'PyrateRadio'));
$ok('QuietEarth CTA stays on the QuietEarth list wording', Copy::domains()['quietearth.app']['cta'] === 'Request QuietEarth Dispatches');

$pdo = new PDO('sqlite::memory:');
$sql = new PdoSql($pdo);
$liveCalls = 0;
$ma = new Automation($sql, 'test-salt', TRUE, static function () use (&$liveCalls): void {
  $liveCalls++;
});
$ma->installAndSeed();

$t0 = strtotime('2026-12-01 12:00:00 UTC');

// Anonymous visit with UTM, then wiki / map / tour / quiz on the same visitor.
$vid = 'vis-gs-1';
$ma->track(['type' => 'visit', 'visitor_id' => $vid, 'domain' => 'globalstatus.app', 'path' => '/l/ma-globalstatus-app', 'utm_source' => 'newsletter', 'utm_medium' => 'email', 'utm_campaign' => 'welcome-gs'], $t0);
$ma->track(['type' => 'wiki', 'visitor_id' => $vid, 'domain' => 'globalstatus.app', 'path' => '/wiki'], $t0 + 10);
$ma->track(['type' => 'map', 'visitor_id' => $vid, 'domain' => 'globalstatus.app', 'path' => '/globe'], $t0 + 20);
$ma->track(['type' => 'tour', 'visitor_id' => $vid, 'domain' => 'globalstatus.app', 'path' => '/explore/tour'], $t0 + 30);
$ma->track(['type' => 'quiz', 'visitor_id' => $vid, 'domain' => 'globalstatus.app', 'path' => '/explore/quiz'], $t0 + 40);

$noConsent = $ma->signup(['email' => 'pat@example.test', 'domain' => 'globalstatus.app', 'consent' => 0], $t0 + 50);
$ok('signup without consent is refused', $noConsent['ok'] === FALSE && ($noConsent['error'] ?? '') === 'consent');

$gs = $ma->signup([
  'email' => 'Pat@Example.Test',
  'domain' => 'globalstatus.app',
  'consent' => 1,
  'visitor_id' => $vid,
  'persona' => 'storm-spotter',
  'utm_source' => 'newsletter',
  'utm_medium' => 'email',
  'utm_campaign' => 'welcome-gs',
  'path' => '/l/ma-globalstatus-app',
], $t0 + 60);
$ok('Global Status signup creates a contact on the globalstatus list', $gs['ok'] && ($gs['list'] ?? '') === 'globalstatus' && !empty($gs['created']));
$cid = (int) $gs['contact_id'];
$contact = $ma->contactByEmail('pat@example.test');
$ok('email is normalized and UTM is stored on the contact', $contact && $contact['email'] === 'pat@example.test' && $contact['utm_campaign'] === 'welcome-gs' && $contact['persona'] === 'storm-spotter');

$timeline = $ma->timeline($cid);
$types = array_column($timeline, 'type');
$ok('anonymous visit, wiki, map, tour and quiz stitch onto the contact', in_array('visit', $types, TRUE) && in_array('wiki', $types, TRUE) && in_array('map', $types, TRUE) && in_array('tour', $types, TRUE) && in_array('quiz', $types, TRUE) && in_array('signup', $types, TRUE), json_encode($types));

$ma->rebuildSegments($t0 + 60);
$ok('dynamic domain segment includes the new Global Status contact', count($ma->members('domain-globalstatus-app')) === 1);
$ok('QuietEarth list segment stays empty', count($ma->members('list-quietearth')) === 0);
$ok('lead score includes visit, wiki, map, tour, quiz and signup', (int) $contact['score'] >= 1 + 2 + 2 + 4 + 4 + 10, (string) ($ma->contactByEmail('pat@example.test')['score'] ?? ''));

$run1 = $ma->runDue($t0 + 60, 50);
$ok('welcome campaign sends the first email in dry run', ($run1['emailed'] ?? 0) >= 1, json_encode($run1));
$ok('dry run never calls a live transport', $liveCalls === 0);
$ok('dry-run log recorded the welcome', count($ma->dryRunLog) >= 1 && ($ma->dryRunLog[0]['list'] ?? '') === 'globalstatus');

$sends = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'welcome'", [$cid]);
$ok('welcome send is stored once', count($sends) === 1, (string) count($sends));
$dup = $ma->runDue($t0 + 61, 50);
$sends2 = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'welcome'", [$cid]);
$ok('a second cron pass does not duplicate the welcome send', count($sends2) === 1, json_encode($dup));

$token = $ma->tokenForSend((int) $sends[0]['id']);
$ok('open pixel records an email_open', $ma->open($token, $t0 + 120) === TRUE);
$ok('click tracker records an email_click', $ma->click($token, $t0 + 130) === TRUE);
$ok('open and click raise the score', (int) $ma->contactByEmail('pat@example.test')['score'] >= 23);

// Day 2 nurture after the open decision.
$ma->runDue($t0 + 60 + 48 * 3600, 50);
$nurture = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'nurture'", [$cid]);
$ok('opened contacts take the nurture branch', count($nurture) === 1, (string) count($nurture));

$ab = $sql->all("SELECT * FROM gs_ma_ab WHERE campaign_id = 'welcome-globalstatus-app'");
$ok('A/B counters recorded the welcome variant', count($ab) >= 1 && (int) $ab[0]['sends'] >= 1 && (int) $ab[0]['opens'] >= 1);

// QuietEarth contact on the separate list.
$qeVid = 'vis-qe-1';
$ma->track(['type' => 'visit', 'visitor_id' => $qeVid, 'domain' => 'quietearth.app', 'path' => '/', 'utm_source' => 'wiki', 'utm_medium' => 'inbound', 'utm_campaign' => 'qe-home'], $t0 + 200);
$qe = $ma->signup([
  'email' => 'sam@example.test',
  'domain' => 'quietearth.app',
  'consent' => 1,
  'visitor_id' => $qeVid,
  'path' => '/',
], $t0 + 210);
$ok('QuietEarth signup lands on the quietearth list', $qe['ok'] && ($qe['list'] ?? '') === 'quietearth');
$noAlso = $ma->signup(['email' => 'pat@example.test', 'domain' => 'quietearth.app', 'consent' => 0, 'list' => 'quietearth'], $t0 + 220);
$ok('the other list is not joined without its own consent', $noAlso['ok'] === FALSE && ($noAlso['error'] ?? '') === 'consent');
$alsoQe = $ma->signup(['email' => 'pat@example.test', 'domain' => 'globalstatus.app', 'consent' => 1, 'list' => 'quietearth'], $t0 + 221);
$ok('an explicit QuietEarth opt-in can join the second list', $alsoQe['ok'] === TRUE && ($alsoQe['list'] ?? '') === 'quietearth' && !empty($alsoQe['created']));
$alsoGs = $ma->signup(['email' => 'sam@example.test', 'domain' => 'quietearth.app', 'consent' => 1, 'list' => 'globalstatus'], $t0 + 222);
$ok('an explicit Global Status opt-in can join the second list', $alsoGs['ok'] === TRUE && ($alsoGs['list'] ?? '') === 'globalstatus' && !empty($alsoGs['created']));

$ma->runDue($t0 + 210, 50);
$qeContact = $ma->contactByEmail('sam@example.test');
$qeSends = $sql->all('SELECT s.*, c.list FROM gs_ma_send s INNER JOIN gs_ma_campaign c ON c.id = s.campaign_id WHERE s.contact_id = ?', [$qeContact['id']]);
$qeLists = array_unique(array_column($qeSends, 'list'));
$ok('QuietEarth mail stays on QuietEarth campaigns', $qeSends !== [] && $qeLists === ['quietearth'], json_encode($qeLists));
$gsSends = $sql->all('SELECT c.list FROM gs_ma_send s INNER JOIN gs_ma_campaign c ON c.id = s.campaign_id WHERE s.contact_id = ?', [$cid]);
$ok('Global Status mail never uses a QuietEarth campaign', array_unique(array_column($gsSends, 'list')) === ['globalstatus']);

$ma->rebuildSegments($t0 + 210);
$ok('lists stay separate in segment membership', count($ma->members('list-globalstatus')) === 2 && count($ma->members('list-quietearth')) === 2);

// Frequency cap: two marketing emails per contact per UTC day.
$before = count($sql->all('SELECT id FROM gs_ma_send WHERE contact_id = ? AND created >= ? AND created < ?', [$cid, $t0 - ($t0 % 86400), $t0 - ($t0 % 86400) + 86400]));
$ok('frequency cap is two sends per contact per day', $before <= 2, (string) $before);

// Conversion to a subscription (Stripe test-mode amounts are synthetic).
// Later UTC days so the two-a-day frequency cap does not hide the campaign.
$tConv = $t0 + 4 * 86400;
$conv = $ma->convert(['email' => 'pat@example.test', 'kind' => 'subscription', 'value_cents' => 700, 'path' => '/subscribe/supporter'], $tConv);
$ok('subscription conversion is recorded', $conv['ok'] === TRUE && $ma->contactByEmail('pat@example.test')['lifecycle'] === 'customer');
$don = $ma->convert(['email' => 'sam@example.test', 'kind' => 'donation', 'value_cents' => 500, 'path' => '/donate'], $tConv + 10);
$ok('donation conversion is recorded on QuietEarth', $don['ok'] === TRUE);

$ma->runDue($tConv + 10, 50);
$retain = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'retain'", [$cid]);
$ok('retention campaign fires after conversion', count($retain) === 1);

$report = $ma->report();
$ok('dashboard reports Global Status revenue', ($report['domains']['globalstatus.app']['revenue_cents'] ?? 0) === 700);
$ok('dashboard reports QuietEarth revenue separately', ($report['domains']['quietearth.app']['revenue_cents'] ?? 0) === 500);
$ok('dashboard keeps list counts separate', ($report['lists']['globalstatus'] ?? 0) === 2 && ($report['lists']['quietearth'] ?? 0) === 2);
$ok('dashboard signup counts exist per domain', ($report['domains']['globalstatus.app']['signups'] ?? 0) >= 1 && ($report['domains']['quietearth.app']['signups'] ?? 0) >= 1);

// Bounce stops mail.
$ma->bounce('sam@example.test', $tConv + 400);
$ok('bounce marks the QuietEarth contact', (int) $ma->contactByEmail('sam@example.test')['bounced'] === 1);

// Win-back: quiet for 14 days, still consented, Global Status only.
$sql->exec('UPDATE gs_ma_contact SET last_activity = ? WHERE id = ?', [$t0 - 20 * 86400, $cid]);
$tWin = $t0 + 20 * 86400;
$ma->rebuildSegments($tWin);
$ok('quiet Global Status contact enters the win-back segment', count($ma->members('quiet-globalstatus')) === 1);
$ma->enrollFromTriggers($tWin);
$ma->runDue($tWin, 50);
$ma->runDue($tWin + 86400, 50);
$win = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'winback'", [$cid]);
$ok('win-back email is queued in dry run', count($win) === 1, (string) count($win));

// Daily digest enrollment for the domain segment. last_activity was backdated,
// so put the contact back in the domain segment (consent still on).
$tDig = $t0 + 23 * 86400;
$sql->exec('UPDATE gs_ma_contact SET last_activity = ?, consent = 1, unsubscribed = 0 WHERE id = ?', [$tDig, $cid]);
$ma->rebuildSegments($tDig);
$ma->enrollFromTriggers($tDig);
$ma->runDue($tDig, 80);
$digest = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'digest'", [$cid]);
$ok('daily digest campaign can send for the domain', count($digest) >= 1, (string) count($digest));
$ma->runDue($tDig, 80);
$digest2 = $sql->all("SELECT * FROM gs_ma_send WHERE contact_id = ? AND template = 'digest'", [$cid]);
$ok('digest send is not duplicated on the same day', count($digest2) === count($digest));

// Unsubscribe exits campaigns and blocks further mail.
$tok = $ma->unsubscribeToken($cid, 'pat@example.test', 'globalstatus');
$ok('unsubscribe token is required and verifies', $ma->parseUnsubscribeToken($tok) !== NULL && $ma->parseUnsubscribeToken('1.deadbeef') === NULL);
$ok('unsubscribe succeeds', $ma->unsubscribeByToken($tok, $tDig + 100) === TRUE);
$after = $ma->contactByEmail('pat@example.test');
$ok('unsubscribed contact loses consent', (int) $after['unsubscribed'] === 1 && (int) $after['consent'] === 0);
$active = $sql->one("SELECT COUNT(*) AS n FROM gs_ma_enrollment WHERE contact_id = ? AND status = 'active'", [$cid]);
$ok('unsubscribe exits active campaigns', (int) $active['n'] === 0);
$logBefore = count($ma->dryRunLog);
$ma->runDue($tDig + 100 + 10 * 86400, 80);
$gsNew = array_values(array_filter(array_slice($ma->dryRunLog, $logBefore), static fn ($row) => ($row['to'] ?? '') === 'pat@example.test' && ($row['list'] ?? '') === 'globalstatus'));
$ok('no further Global Status dry-run mail after that list is unsubscribed', $gsNew === []);
$rejoin = $ma->signup(['email' => 'pat@example.test', 'domain' => 'globalstatus.app', 'consent' => 1, 'list' => 'globalstatus'], $tDig + 200);
$ok('an unsubscribed address is not silently re-subscribed', $rejoin['ok'] === FALSE);
$stillQe = $ma->contactByEmailAndList('pat@example.test', 'quietearth');
$ok('unsubscribing one list leaves the other list membership', $stillQe && (int) $stillQe['unsubscribed'] === 0);

$ok('live transport was never used', $liveCalls === 0);
$ok('every dry-run payload names a list', $ma->dryRunLog !== [] && !in_array('', array_column($ma->dryRunLog, 'list'), TRUE));

$forms = $sql->all('SELECT domain FROM gs_ma_form');
$pages = $sql->all('SELECT domain, seo_title, seo_description FROM gs_ma_page');
$ok('a signup form exists for every domain', count($forms) === 9);
$ok('a landing page exists for every domain', count($pages) === 9);
$seoOk = TRUE;
foreach ($pages as $p) {
  if (strlen($p['seo_title']) > 60 || strlen($p['seo_description']) > 155) {
    $seoOk = FALSE;
  }
}
$ok('landing SEO titles and descriptions stay within search limits', $seoOk);

echo "1.." . $count . "\n";
echo $fails ? "# $fails failed\n" : "# all passed\n";
exit($fails ? 1 : 0);
