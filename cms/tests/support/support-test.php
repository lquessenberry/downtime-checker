<?php

/**
 * @file
 * gs_support + gs_privacy: wiki/help portal, private tickets, retention.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/support/support-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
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
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$n = static fn (string $bundle, array $cond = []) => (int) array_reduce(array_keys($cond), static fn ($q, $f) => $q->condition($f, $cond[$f]), $nodes->getQuery()->accessCheck(FALSE)->condition('type', $bundle))->count()->execute();

// 1. Seeds.
$ok('17 wiki pages seeded (5 public PyrateRadio, 12 staff docs)', $n('gs_wiki_page') === 17 && $n('gs_wiki_page', ['field_audience' => 'staff']) === 12);
$ok('8 help articles seeded', $n('gs_kb_article') === 8);

// 2. Public portal.
[$c, $b] = $get('/help');
$ok('/help lists articles by category', $c === 200 && str_contains($b, 'What is Global Status?') && str_contains($b, 'Getting started'), (string) $c);
[$c, $b] = $get('/help/what-is-global-status');
$ok('/help/<slug> renders Markdown', $c === 200 && str_contains($b, '<strong>Credits</strong>'), (string) $c);
[$c, $b] = $get('/wiki');
$ok('/wiki lists public pages only for visitors', $c === 200 && str_contains($b, 'pyrateradio-home') && !str_contains($b, 'ops-fly-deploy'), (string) $c);
[$c, $b] = $get('/wiki/pyrateradio-home');
$ok('public wiki page credits its source', $c === 200 && str_contains($b, 'PyrateRadio') && str_contains($b, 'Original source'), (string) $c);
[$c] = $get('/wiki/ops-fly-deploy');
$ok('staff wiki page is hidden from visitors (404, existence not revealed)', in_array($c, [403, 404], TRUE), (string) $c);
[$c] = $get('/wiki/no-such-page');
$ok('unknown page is 404', $c === 404, (string) $c);
$sid = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_wiki_page')->condition('field_machine_name', 'ops-fly-deploy')->execute();
[$c] = $get('/node/' . reset($sid));
$ok('staff page node URL is denied to visitors', $c === 403, (string) $c);

// 3. Markdown safety.
$switcher->switchBack();
$evil = $nodes->create(['type' => 'gs_kb_article', 'title' => 'XSS probe', 'field_machine_name' => 'xss-probe', 'field_kb_category' => 'troubleshooting',
  'field_audience' => 'public', 'field_body_md' => "<script>alert(1)</script>\n\n[click](javascript:alert(2)) <img src=x onerror=alert(3)>", 'status' => 1]);
$evil->save();
$switcher->switchTo(new AnonymousUserSession());
[$c, $b] = $get('/help/xss-probe');
$ok('raw HTML in Markdown is escaped, javascript: links dropped', $c === 200 && !str_contains($b, '<script>alert(1)') && !str_contains($b, 'javascript:alert') && !str_contains($b, '<img src="x"') && !str_contains($b, '<img src=x'), substr($b, 0, 200));
$evil->delete();

// 4. Support request form (anonymous).
$submit = static function (array $values): FormState {
  $fs = (new FormState())->setValues($values + ['name' => 'Sam Rivera', 'email' => 'sam@example.com', 'subject' => 'Layer is blank', 'message' => 'The outage layer shows nothing.', 'consent' => 1, 'website' => '']);
  $fs->setProgrammed();
  \Drupal::formBuilder()->submitForm(SupportRequestForm::class, $fs);
  return $fs;
};
\Drupal::service('flood')->clear(SupportRequestForm::FLOOD, SupportRequestForm::floodId('127.0.0.1'));
$before = $n('gs_ticket');
$fs = $submit([]);
$ok('visitor can send a support request', !$fs->getErrors() && $n('gs_ticket') === $before + 1, json_encode(array_map('strval', $fs->getErrors())));
$tid = max($nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_ticket')->execute());
$t = $nodes->load($tid);
$ok('ticket is new, web, anonymous owner, consent kept', $t->get('field_ticket_status')->value === 'new' && $t->get('field_ticket_channel')->value === 'web' && (int) $t->getOwnerId() === 0 && (bool) $t->get('field_consent_contact')->value);
$fs = $submit(['website' => 'http://spam.example']);
$ok('honeypot blocks bots', (bool) $fs->getErrors() && $n('gs_ticket') === $before + 1);
[$c] = $get('/node/' . $tid);
$ok('ticket page is denied to visitors', $c === 403, (string) $c);
$visible = (int) $nodes->getQuery()->accessCheck(TRUE)->condition('type', 'gs_ticket')->count()->execute();
$ok('node-access queries hide tickets from visitors', $visible === 0, (string) $visible);
[$c] = $get('/admin/content/tickets');
$ok('ticket list is not public', in_array($c, [403, 404], TRUE), (string) $c);
foreach (['ticket', 'wiki-page', 'kb-article'] as $p) {
  [$c] = $get("/jsonapi/$p");
  $ok("/jsonapi/$p is not exposed", $c === 404, (string) $c);
}
$log = (string) \Drupal::database()->query("SELECT GROUP_CONCAT(variables) FROM {watchdog} WHERE type = 'gs_support'")->fetchField();
$ok('new ticket notification is logged, without personal data', str_contains($log, '"@id";s:' . strlen((string) $tid) . ':"' . $tid . '"') && !str_contains($log, 'sam@example.com') && !str_contains($log, 'Sam Rivera'));
for ($i = 0; $i < 6; $i++) {
  $fs = $submit(['subject' => "flood $i"]);
}
$ok('flood limit: at most 5 requests an hour from one place', (bool) $fs->getErrors() && $n('gs_ticket') <= $before + 5);
$ok('no IP address stored anywhere on the ticket', !str_contains(json_encode($t->toArray()), '127.0.0.1'));
$flood_ids = (string) \Drupal::database()->query("SELECT GROUP_CONCAT(identifier) FROM {flood} WHERE event = :e", [':e' => SupportRequestForm::FLOOD])->fetchField();
$ok('flood table holds a hash, not the IP', $flood_ids !== '' && !str_contains($flood_ids, '127.0.0.1'), $flood_ids);
$switcher->switchBack();

// 5. Support agent role: tickets yes, admin no.
$agent = User::create(['name' => 'agent-' . random_int(1000, 9999), 'status' => 1, 'roles' => ['gs_support_agent']]);
$agent->save();
$ok('support agent can view and edit tickets', $t->access('view', $agent) && $t->access('update', $agent));
$ok('support agent can read staff wiki pages', $nodes->load(reset($sid))->access('view', $agent));
$ok('support agent has no admin powers', !$agent->hasPermission('administer nodes') && !$agent->hasPermission('bypass node access'));
$agent->delete();

// 6. Retention: requester details wiped a year after solving.
$t->set('field_ticket_status', 'solved')->save();
$ok('solving sets the solved date', !$t->get('field_resolved_on')->isEmpty());
$t->set('field_resolved_on', gmdate('Y-m-d\TH:i:s', time() - 400 * 86400))->setNewRevision(FALSE);
$t->save();
$res = gs_support_gs_privacy_purge(time());
$t = $nodes->load($tid);
$ok('retention wipes requester name and email', $res['tickets wiped'] >= 1 && $t->get('field_requester_email')->isEmpty() && $t->get('field_requester_name')->isEmpty());
$left = (int) \Drupal::database()->query("SELECT COUNT(*) FROM {node_revision__field_requester_email} WHERE entity_id = :id AND field_requester_email_value <> ''", [':id' => $tid])->fetchField();
$ok('no old revision still holds the email', $left === 0, (string) $left);

// 7. Export never carries support data.
$files = \Drupal::service('gs_core.app_exporter')->build()['files'];
$blob = json_encode($files);
$ok('export has no ticket data', !str_contains($blob, 'Layer is blank') && !str_contains($blob, 'requester'));

// 8. Help intros.
$help = \Drupal::service('gs_core.help_catalog');
$missing = array_filter(['gs_wiki_page', 'gs_kb_article', 'gs_ticket'], static fn ($b) => empty($help->form('node', $b)['intro']));
$ok('every support form has an intro', !$missing, implode(', ', $missing));

// Clean up test tickets.
$nodes->delete($nodes->loadMultiple($nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_ticket')->execute()));

echo "\n$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails support test(s) failed");
}
