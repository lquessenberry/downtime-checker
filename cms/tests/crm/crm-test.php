<?php

/**
 * @file
 * gs_crm: inbound forms, contact upsert, scoring, attribution, ABM, privacy, retention.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/crm/crm-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_crm\Crm;
use Drupal\gs_crm\Form\InboundForm;
use Drupal\gs_support\Form\SupportRequestForm;
use Drupal\user\Entity\User;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$crm = \Drupal::service('gs_crm.crm');
$switcher = \Drupal::service('account_switcher');
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$made = [];
$mk = static function (array $v) use ($nodes, &$made) {
  $n = $nodes->create($v + ['status' => 1, 'uid' => 1]);
  $n->save();
  $made[] = $n->id();
  return $n;
};
$q = static fn (string $bundle) => $nodes->getQuery()->accessCheck(FALSE)->condition('type', $bundle);

$ok('no personal data is seeded', (int) $q('gs_contact')->count()->execute() === 0);

// Setup: two campaigns, one inbound form.
$news = $mk(['type' => 'gs_campaign', 'title' => 'Newsletter', 'field_machine_name' => 'newsletter', 'field_campaign_channel' => 'email', 'field_budget_cents' => 0, 'field_status' => 'active']);
$storm = $mk(['type' => 'gs_campaign', 'title' => 'Winter storm ads', 'field_machine_name' => 'winter-storm', 'field_campaign_channel' => 'paid_social', 'field_budget_cents' => 50000, 'field_status' => 'active']);
$form = $mk(['type' => 'gs_inbound_form', 'title' => 'Storm briefing', 'field_machine_name' => 'storm-briefing', 'field_campaign' => $storm,
  'field_lifecycle' => 'lead', 'field_consent_text' => 'Email me the briefing.', 'field_ask_company' => TRUE, 'field_body_md' => 'Get the **briefing**.', 'field_status' => 'active']);

$switcher->switchTo(new AnonymousUserSession());
[$c, $b] = $get('/go/storm-briefing?utm_source=newsletter&utm_medium=email&utm_campaign=newsletter');
$ok('/go/<form> renders for visitors with intro and consent text', $c === 200 && str_contains($b, '<strong>briefing</strong>') && str_contains($b, 'Email me the briefing.'), (string) $c);
[$c] = $get('/go/no-such-form');
$ok('unknown form is 404', $c === 404, (string) $c);

$submit = static function (array $values, array $input = []) {
  $fs = new FormState();
  // Programmatic submits use values as the user input (hidden UTM fields
  // included). An unticked checkbox is NULL, as in a real POST.
  $fs->setValues($values + $input + ['name' => '', 'company' => '', 'consent' => NULL, 'website' => '']);
  $fs->setProgrammed();
  $fs->addBuildInfo('args', ['storm-briefing']);
  \Drupal::formBuilder()->submitForm(InboundForm::class, $fs);
  return $fs;
};
\Drupal::service('flood')->clear(InboundForm::FLOOD, SupportRequestForm::floodId('127.0.0.1'));
$fs = $submit(['email' => ' Pat@Acme-Utility.com ', 'name' => 'Pat Lee', 'company' => 'Acme Utility', 'consent' => 1],
  ['utm_source' => 'Newsletter', 'utm_medium' => 'email', 'utm_campaign' => 'newsletter', 'ref_host' => 'news.example.org']);
$ok('inbound form submits', !$fs->getErrors(), json_encode(array_map('strval', $fs->getErrors())));
$pat = $crm->findOne('gs_contact', 'field_email', 'pat@acme-utility.com');
$ok('contact created with a normalized email', $pat !== NULL);
$ok('consent stored with its source', $pat && $pat->get('field_consent_marketing')->value && str_contains((string) $pat->get('field_consent_source')->value, 'form:storm-briefing') && !$pat->get('field_consent_on')->isEmpty());
$org = $pat ? $pat->get('field_organization')->entity : NULL;
$ok('organization linked from the email domain', $org && $org->get('field_domain')->value === 'acme-utility.com' && $org->label() === 'Acme Utility');
$tp = $nodes->loadMultiple($q('gs_touchpoint')->condition('field_contact', $pat->id())->execute());
$t1 = reset($tp);
$ok('form touchpoint: UTM campaign overrides the form default', $t1 && (int) $t1->get('field_campaign')->target_id === (int) $news->id() && $t1->get('field_utm_source')->value === 'newsletter');
$ok('touchpoint keeps the referring host only, never an IP', $t1 && $t1->get('field_referrer_host')->value === 'news.example.org' && !str_contains(json_encode($t1->toArray()), '127.0.0.1'));
$ok('lifecycle set from the form (lead)', $pat->get('field_lifecycle')->value === 'lead');

$submit(['email' => 'pat@acme-utility.com', 'consent' => NULL], []);
$pat = $nodes->load($pat->id());
$ok('a second submission updates, never duplicates or drops consent', (int) $q('gs_contact')->condition('field_email', 'pat@acme-utility.com')->count()->execute() === 1 && $pat->get('field_consent_marketing')->value);
$submit(['email' => 'someone@gmail.com', 'consent' => NULL], []);
$free = $crm->findOne('gs_contact', 'field_email', 'someone@gmail.com');
$ok('free-mail contacts get no organization', $free && $free->get('field_organization')->isEmpty());
$fs = $submit(['email' => 'bot@spam.example', 'website' => 'x'], []);
$ok('honeypot blocks bots', (bool) $fs->getErrors() && !$crm->findOne('gs_contact', 'field_email', 'bot@spam.example'));

// Privacy as a visitor.
[$c] = $get('/node/' . $pat->id());
$ok('contact page denied to visitors', $c === 403, (string) $c);
$ok('node-access queries hide contacts from visitors', (int) $nodes->getQuery()->accessCheck(TRUE)->condition('type', 'gs_contact')->count()->execute() === 0);
foreach (['contact', 'organization', 'opportunity', 'touchpoint', 'campaign', 'inbound-form', 'abm-list'] as $p) {
  [$c] = $get("/jsonapi/$p");
  $ok("/jsonapi/$p is not exposed", $c === 404, (string) $c);
}
[$c] = $get('/admin/reports/gs-attribution');
$ok('attribution report not public', $c === 403, (string) $c);
$switcher->switchBack();

// Scoring.
$crm->touch('trial', $pat, ['utm_campaign' => 'winter-storm']);
$crm->touch('demo', $pat, ['utm_campaign' => 'winter-storm']);
$pat = $nodes->load($pat->id());
$ok('lead score = form 5 + trial 15 + demo 20 (+ repeat form 5)', (int) $pat->get('field_lead_score')->value === 45, (string) $pat->get('field_lead_score')->value);
$ok('30+ points makes a lead marketing-qualified', $pat->get('field_lifecycle')->value === 'mql');

// Attribution.
$opp = $mk(['type' => 'gs_opportunity', 'title' => 'Acme team plan', 'field_contact' => $pat, 'field_organization' => $org, 'field_opp_stage' => 'proposal', 'field_amount_cents' => 120000]);
$ok('opportunity gets first-touch and last-touch campaigns', (int) $opp->get('field_first_campaign')->target_id === (int) $news->id() && (int) $opp->get('field_last_campaign')->target_id === (int) $storm->id());
$opp->set('field_opp_stage', 'won')->save();
$pat = $nodes->load($pat->id());
$org = $nodes->load($org->id());
$ok('won deal makes the contact and organization customers', $pat->get('field_lifecycle')->value === 'customer' && $org->get('field_org_tier')->value === 'customer');
$rep = $crm->report();
$lin_n = $rep[$news->id()]['linear_won'];
$lin_s = $rep[$storm->id()]['linear_won'];
$ok('report: first touch credits Newsletter, last touch credits Winter storm', $rep[$news->id()]['first_won'] === 120000 && $rep[$storm->id()]['last_won'] === 120000);
// Touches: form (utm newsletter), form (no utm: the form's default, Winter storm), trial, demo (Winter storm).
$ok('report: linear credit is shared per touch (1/4 Newsletter, 3/4 Winter storm)', abs($lin_n - 30000) < 1 && abs($lin_s - 90000) < 1, "$lin_n / $lin_s");

// ABM.
$list = $mk(['type' => 'gs_abm_list', 'title' => 'US utilities', 'field_machine_name' => 'us-utilities', 'field_min_score' => 10]);
$org->set('field_abm_lists', [$list])->save();
$score = $crm->scoreOrganization($org);
$ok('ABM score = people at the org + tier bonus', $score === 45 + 5, (string) $score);
$admin = User::load(1);
$switcher->switchTo($admin);
[$c, $b] = $get('/admin/reports/gs-attribution');
$ok('attribution report lists campaigns and the ABM focus account', $c === 200 && str_contains($b, 'Winter storm ads') && str_contains($b, 'Acme Utility'), (string) $c);
$switcher->switchBack();

// Roles.
$mkuser = static function (string $role) {
  $u = User::create(['name' => $role . '-' . random_int(1000, 9999), 'status' => 1, 'roles' => [$role]]);
  $u->save();
  return $u;
};
$mgr = $mkuser('gs_crm_manager');
$mkt = $mkuser('gs_marketer');
$agent = $mkuser('gs_support_agent');
$ok('CRM manager sees contacts and campaigns', $pat->access('view', $mgr) && $storm->access('view', $mgr) && $pat->access('update', $mgr));
$ok('marketer sees campaigns but not contacts', $storm->access('view', $mkt) && !$pat->access('view', $mkt));
$ok('support agent sees no CRM data', !$pat->access('view', $agent) && !$storm->access('view', $agent));
foreach ([$mgr, $mkt, $agent] as $u) {
  $u->delete();
}

// Unsubscribe.
[$c] = $get('/unsubscribe/' . $pat->id() . '/' . str_repeat('0', 32));
$ok('unsubscribe with a wrong token is 404', $c === 404, (string) $c);
[$c] = $get('/unsubscribe/' . $pat->id() . '/' . Crm::unsubscribeToken((int) $pat->id(), 'pat@acme-utility.com'));
$pat = $nodes->load($pat->id());
$ok('unsubscribe link works and clears consent', $c === 200 && $pat->get('field_unsubscribed')->value && !$pat->get('field_consent_marketing')->value, (string) $c);

// Domain normalization.
$o2 = $mk(['type' => 'gs_organization', 'title' => 'Example Co', 'field_domain' => 'https://www.Example-Co.com/about', 'field_org_tier' => 'prospect']);
$ok('organization domain is stored bare', $o2->get('field_domain')->value === 'example-co.com', (string) $o2->get('field_domain')->value);

// Retention.
$quiet = $free;
$quiet->set('field_last_activity_on', gmdate('Y-m-d\TH:i:s', time() - 3 * 365 * 86400))->save();
$quiet_t = $q('gs_touchpoint')->condition('field_contact', $quiet->id())->execute();
$res = $crm->purge(time());
$qv = $nodes->load($quiet->id());
$ok('quiet contacts without consent are deleted after two years, with their touchpoints', $qv === NULL && !$nodes->loadMultiple($quiet_t), json_encode($res) . ($qv ? json_encode([$qv->get('field_last_activity_on')->value, $qv->get('field_consent_marketing')->value, $qv->get('field_unsubscribed')->value]) : ''));
$pat = $nodes->load($pat->id());
$ok('unsubscribed contact kept as a suppression record (email only)', $pat && $pat->get('field_person_name')->isEmpty() && $pat->get('field_email')->value === 'pat@acme-utility.com');

// Export never carries CRM data.
$blob = json_encode(\Drupal::service('gs_core.app_exporter')->build()['files']);
$ok('export has no CRM data', !str_contains($blob, 'acme-utility') && !str_contains($blob, 'winter-storm') && !str_contains($blob, 'storm-briefing'));

// Help.
$help = \Drupal::service('gs_core.help_catalog');
$missing = array_filter(['gs_contact', 'gs_organization', 'gs_opportunity', 'gs_campaign', 'gs_touchpoint', 'gs_abm_list', 'gs_inbound_form'], static fn ($b) => empty($help->form('node', $b)['intro']));
$ok('every CRM form has an intro', !$missing, implode(', ', $missing));

// Clean up everything this test made.
foreach (['gs_touchpoint', 'gs_opportunity', 'gs_contact', 'gs_organization', 'gs_abm_list', 'gs_inbound_form', 'gs_campaign'] as $b) {
  $nodes->delete($nodes->loadMultiple($q($b)->execute()));
}

echo "\n$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails CRM test(s) failed");
}
