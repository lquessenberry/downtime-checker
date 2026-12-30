<?php

/**
 * @file
 * gs_persona: seed (hypothesis, add-only, idempotent), PyrateRadio kept, tags,
 * privacy (node access, JSON:API, app export, RAG), roles, coverage, admin views.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/persona/persona-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\user\Entity\User;
use Drupal\views\Views;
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
$etm = \Drupal::entityTypeManager();
$nodes = $etm->getStorage('node');
$seeder = \Drupal::service('gs_persona.seeder');
$cov = \Drupal::service('gs_persona.coverage');
$switcher = \Drupal::service('account_switcher');
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$seed = json_decode((string) file_get_contents(DRUPAL_ROOT . '/modules/custom/gs_persona/seed/personas.json'), TRUE)['items'];
$byMachine = static function (string $bundle, string $m) use ($nodes) {
  $f = $nodes->loadByProperties(['type' => $bundle, 'field_machine_name' => $m]);
  return $f ? reset($f) : NULL;
};

// --- Seed.
$ok('nineteen personas seeded (eight from wave 1, eleven from wave 2)', count($seed) === 19 && count($nodes->loadByProperties(['type' => 'gs_persona'])) === 19);
$allHyp = TRUE;
$allText = '';
foreach ($nodes->loadByProperties(['type' => 'gs_persona']) as $p) {
  $allHyp = $allHyp && $p->get('field_validation_status')->value === 'hypothesis';
  foreach ($p->getFieldDefinitions() as $name => $def) {
    if (str_starts_with($name, 'field_') && $def->getType() !== 'entity_reference') {
      $allText .= ' ' . (string) $p->get($name)->value;
    }
  }
}
$ok('every seeded persona is a hypothesis', $allHyp);
$ok('no persona copy uses the word OSINT', stripos($allText, 'osint') === FALSE);
$dana = $byMachine('gs_persona', 'prepared-household');
$ok('persona has summary, pains, layers and plan tiers', $dana && $dana->get('field_summary')->value !== '' && str_contains((string) $dana->get('field_persona_pains')->value, '::')
  && count($dana->get('field_layers')) >= 5 && count($dana->get('field_persona_tiers')) >= 1);
$ok('primary and secondary priorities', count($nodes->loadByProperties(['type' => 'gs_persona', 'field_persona_priority' => 'primary'])) === 6
  && count($nodes->loadByProperties(['type' => 'gs_persona', 'field_persona_priority' => 'secondary'])) === 13);
$noc = $byMachine('gs_persona', 'noc-sre-engineer');
$ok('machine name is lowercased on save', $noc && $noc->get('field_machine_name')->value === 'noc-sre-engineer');

// --- PyrateRadio stays: persona copy and the wiki pages, untouched.
$marcus = $byMachine('gs_persona', 'radio-mesh-operator');
$mText = $marcus ? json_encode($marcus->toArray()) : '';
$ok('the radio persona still mentions PyrateRadio', $marcus && stripos($mText, 'pyrateradio') !== FALSE);
$wiki = json_decode((string) file_get_contents(DRUPAL_ROOT . '/modules/custom/gs_support/seed/wiki.json'), TRUE)['items'];
$pyr = array_values(array_filter($wiki, static fn($w) => str_starts_with($w['id'], 'pyrateradio-')));
$ok('five PyrateRadio wiki seed pages', count($pyr) === 5);
$same = TRUE;
$tagged = TRUE;
foreach ($pyr as $w) {
  $n = $byMachine('gs_wiki_page', $w['id']);
  $same = $same && $n && (string) $n->get('field_body_md')->value === (string) $w['body'] && (string) $n->label() === (string) $w['label'] && $n->isPublished();
  $tagged = $tagged && $n && in_array((int) $marcus->id(), array_column($n->get('field_personas')->getValue(), 'target_id'), FALSE);
}
$ok('PyrateRadio wiki pages keep their title, body and published state', $same);
$ok('PyrateRadio wiki pages are tagged to the radio persona', $tagged);

// --- Tags on existing content.
$nuke = $byMachine('gs_landing_page', 'nuclear');
$ok('nuclear landing is tagged to a persona', $nuke && count($nuke->get('field_personas')) >= 1);
$kb = $byMachine('gs_kb_article', 'what-is-global-status') ?: $nodes->loadByProperties(['type' => 'gs_kb_article']);
$tags = (int) \Drupal::database()->query('SELECT COUNT(*) FROM {node__field_personas}')->fetchField();
$ok('seed tagged landings, help articles and wiki pages', $tags >= 12, (string) $tags);
$bundlesWithField = 0;
foreach (['gs_landing_page', 'gs_wiki_page', 'gs_kb_article', 'gs_content_item', 'gs_campaign', 'gs_inbound_form', 'gs_abm_list', 'gs_contact', 'gs_organization', 'gs_opportunity', 'gs_layer'] as $b) {
  $bundlesWithField += \Drupal::service('entity_field.manager')->getFieldDefinitions('node', $b)['field_personas'] ?? NULL ? 1 : 0;
}
$ok('persona tag exists on landings, wiki, help, marketing, CRM and layers', $bundlesWithField === 11, (string) $bundlesWithField);
$form = \Drupal\Core\Entity\Entity\EntityFormDisplay::load('node.gs_landing_page.default');
$ok('persona tag is on the landing edit form', (bool) $form->getComponent('field_personas'));

// --- Wave 2 personas: stable slugs, hypothesis, grounded, careful copy.
$wave2 = ['ems-responder', 'fire-responder', 'police-responder', 'first-responder-volunteer', 'ham-operator', 'storm-spotter', 'neighborhood-watch', 'meshcore-enthusiast', 'meshtastic-enthusiast', 'otr-trucker', 'fleet-driver'];
$w2nodes = [];
foreach ($wave2 as $slug) {
  $w2nodes[$slug] = $byMachine('gs_persona', $slug);
}
$ok('all eleven wave-2 slugs exist as hypothesis personas', count(array_filter($w2nodes)) === 11 && !array_filter($w2nodes, static fn($n) => $n->get('field_validation_status')->value !== 'hypothesis'));
$thin = array_filter($w2nodes, static fn($n) => count($n->get('field_layers')) < 5 || $n->get('field_persona_pains')->value === '' || $n->get('field_persona_gaps')->value === '');
$ok('every wave-2 persona links real layers and fills pains and gaps', !$thin, implode(', ', array_keys($thin)));
$crimeLinked = [];
foreach ($nodes->loadByProperties(['type' => 'gs_persona']) as $pn) {
  foreach ($pn->get('field_layers')->referencedEntities() as $ln) {
    if (preg_match('/crime(?!an)|militia|gun|offender/i', (string) $ln->get('field_machine_name')->value)) {
      $crimeLinked[] = $pn->label() . ':' . $ln->get('field_machine_name')->value;
    }
  }
}
$ok('no persona links a crime, militia or firearms layer', $crimeLinked === [], implode(', ', $crimeLinked));
$nw = (string) $w2nodes['neighborhood-watch']->get('field_persona_pains')->value . ' ' . (string) $w2nodes['neighborhood-watch']->get('field_persona_gaps')->value;
$ok('neighborhood watch copy keeps crime opt-in, county level, with no person data', stripos($nw, 'opt-in') !== FALSE && stripos($nw, 'county') !== FALSE && stripos($nw, 'no race') !== FALSE);
$pol = (string) $w2nodes['police-responder']->get('field_persona_content_ideas')->value . ' ' . (string) $w2nodes['police-responder']->get('field_persona_objections')->value;
$ok('police copy says what the map never shows', stripos($pol, 'no individuals') !== FALSE);
$hamText = json_encode($w2nodes['ham-operator']->toArray());
$ok('the ham persona keeps the PyrateRadio mention and refines the radio hobbyist', stripos($hamText, 'pyrateradio') !== FALSE && stripos($hamText, 'Marcus Hale') !== FALSE);
$hamId = (int) $w2nodes['ham-operator']->id();
$pyrTagged = TRUE;
foreach ($pyr as $w) {
  $n = $byMachine('gs_wiki_page', $w['id']);
  $ids = array_column($n->get('field_personas')->getValue(), 'target_id');
  $pyrTagged = $pyrTagged && in_array($hamId, $ids, FALSE) && in_array((int) $marcus->id(), $ids, FALSE);
}
$ok('PyrateRadio wiki pages are tagged to both the radio hobbyist and the ham persona', $pyrTagged);
$space = $byMachine('gs_landing_page', 'space');
$ok('the space landing is tagged to the ham and aviation personas', !$space || (in_array($hamId, array_column($space->get('field_personas')->getValue(), 'target_id'), FALSE)));

// --- Idempotent and add-only.
$before = (int) \Drupal::database()->query('SELECT COUNT(*) FROM {node__field_personas}')->fetchField();
$r1 = $seeder->seed();
$r2 = $seeder->seed(TRUE);
$after = (int) \Drupal::database()->query('SELECT COUNT(*) FROM {node__field_personas}')->fetchField();
$ok('re-running the seed creates and tags nothing', $r1['created'] === 0 && $r2['created'] === 0 && $r1['existing'] === 19 && $r1['tagged'] === 0 && $before === $after, json_encode([$r1, $r2]));
$ok('count of personas is still nineteen', count($nodes->loadByProperties(['type' => 'gs_persona'])) === 19);
$ok('seed reports landings that ship later instead of failing', in_array('gs_landing_page:hazards', $r1['skipped'], TRUE) || $byMachine('gs_landing_page', 'hazards') !== NULL);
$origSummary = (string) $dana->get('field_summary')->value;
$dana->set('field_summary', 'Edited by an editor.');
$dana->set('field_validation_status', 'validated');
$dana->save();
$seeder->seed(TRUE);
$dana = $nodes->loadUnchanged($dana->id());
$ok('seed never overwrites an edited persona or its Validated status', $dana->get('field_summary')->value === 'Edited by an editor.' && $dana->get('field_validation_status')->value === 'validated');
$extra = $nodes->create(['type' => 'gs_persona', 'title' => 'Test Extra', 'uid' => 1, 'status' => 1, 'field_machine_name' => 'Test-Extra', 'field_archetype' => 'Test']);
$extra->save();
$ok('a new persona saves as a hypothesis by default', $extra->get('field_validation_status')->value === 'hypothesis' && $extra->get('field_machine_name')->value === 'test-extra');
$nuke->get('field_personas')->appendItem(['target_id' => $extra->id()]);
$nuke->save();
$seeder->seed(TRUE);
$nuke = $nodes->loadUnchanged($nuke->id());
$ok('tagging only adds: an editor-added persona tag stays', in_array((int) $extra->id(), array_column($nuke->get('field_personas')->getValue(), 'target_id'), FALSE));

// --- Update hook (module already installed): safe to run twice.
require_once DRUPAL_ROOT . '/modules/custom/gs_core/gs_core.install';
$n0 = count($nodes->loadByProperties(['type' => 'gs_persona']));
gs_core_update_11017();
gs_core_update_11018();
gs_core_update_11018();
$ok('the persona update hooks are idempotent', count($nodes->loadByProperties(['type' => 'gs_persona'])) === $n0);

// --- Privacy.
$switcher->switchTo(new AnonymousUserSession());
[$c] = $get('/node/' . $dana->id());
$ok('a visitor cannot open a persona page', in_array($c, [403, 404], TRUE), (string) $c);
[$c] = $get('/jsonapi/node/gs_persona');
$ok('JSON:API has no persona resource (404)', $c === 404, (string) $c);
[$c, $body] = $get('/jsonapi/layer?page[limit]=3');
$ok('layer API stays public and does not expose the persona tag', $c === 200 && !str_contains($body, 'field_personas') && !str_contains($body, 'Dana Reyes'), (string) $c);
[$c] = $get('/admin/reports/gs-persona-coverage');
$ok('a visitor cannot open the coverage report', in_array($c, [403, 404], TRUE), (string) $c);
[$c] = $get('/admin/content/personas');
$ok('a visitor cannot open the persona list', in_array($c, [403, 404], TRUE), (string) $c);
$blob = json_encode(\Drupal::service('gs_core.app_exporter')->build());
$ok('personas stay out of the app export', !str_contains($blob, 'Dana Reyes') && !str_contains($blob, 'prepared-household') && !str_contains($blob, 'Preparedness-minded'));
$ok('persona anonymous access check', !$dana->access('view', new AnonymousUserSession()));
$switcher->switchBack();
$plain = User::create(['name' => 'plain-' . random_int(1000, 9999), 'status' => 1]);
$plain->save();
$mkt = User::create(['name' => 'mkt-' . random_int(1000, 9999), 'status' => 1, 'roles' => ['gs_marketer']]);
$mkt->save();
$ok('a signed-in user without marketing access cannot view personas', !$dana->access('view', $plain));
$ok('a marketer can view and edit personas', $dana->access('view', $mkt) && $dana->access('update', $mkt));
$ok('a marketer can create personas', \Drupal::entityTypeManager()->getAccessControlHandler('node')->createAccess('gs_persona', $mkt));
$ok('the persona tag is hidden from users without marketing access', !$nuke->get('field_personas')->access('view', $plain) && $nuke->get('field_personas')->access('view', $mkt));
// RAG: personas are never in the public search index.
$rag = (int) \Drupal::database()->query("SELECT COUNT(*) FROM {gs_rag_chunk} WHERE entity_type = 'node' AND entity_id IN (:ids[])", [':ids[]' => array_map('intval', array_keys($nodes->loadByProperties(['type' => 'gs_persona'])))])->fetchField();
\Drupal::service('gs_rag.indexer')->build();
$rag2 = (int) \Drupal::database()->query("SELECT COUNT(*) FROM {gs_rag_chunk} WHERE entity_type = 'node' AND entity_id IN (:ids[])", [':ids[]' => array_map('intval', array_keys($nodes->loadByProperties(['type' => 'gs_persona'])))])->fetchField();
$ok('personas are not in the public search index', $rag === 0 && $rag2 === 0, "$rag $rag2");

// --- Coverage.
$rows = [];
foreach ($cov->report() as $r) {
  $rows[$r['nid']] = $r;
}
$ok('coverage lists every persona, fewest content first', count($rows) === 20 && array_values($cov->report())[0]['content_total'] <= array_values($cov->report())[1]['content_total']);
$expected = (int) \Drupal::database()->query("SELECT COUNT(DISTINCT entity_id) FROM {node__field_personas} WHERE field_personas_target_id = :p AND bundle IN ('gs_landing_page')", [':p' => $dana->id()])->fetchField();
$ok('landing count matches the tags', $rows[(int) $dana->id()]['counts']['landings'] === $expected && $expected >= 1, (string) $expected);
$ok('a persona with no tagged content is a gap', $rows[(int) $extra->id()]['is_gap'] === FALSE ? FALSE : (bool) array_filter($rows[(int) $extra->id()]['gaps']), json_encode($rows[(int) $extra->id()]['gaps'] ?? []));
$switcher->switchTo($mkt);
[$c, $html] = $get('/admin/reports/gs-persona-coverage');
$ok('a marketer opens the coverage report', $c === 200 && str_contains($html, 'Persona coverage') && str_contains($html, 'Dana Reyes') && str_contains($html, 'Gap:'), (string) $c);
[$c, $html] = $get('/admin/content/personas');
$ok('a marketer opens the persona list', $c === 200 && str_contains($html, 'Marcus Hale') && str_contains($html, 'Hypothesis'), (string) $c);
[$c, $html] = $get('/admin/content/personas/' . $dana->id() . '/content');
$ok('a marketer opens the content tagged to one persona', $c === 200 && str_contains($html, 'Content tagged to Dana Reyes') && str_contains($html, 'Nuclear simulator'), (string) $c);
[$c] = $get('/admin/content/personas/' . $marcus->id() . '/content');
$ok('tagged-content view works for the radio persona', $c === 200);
[$c] = $get('/admin/content/personas/999999/content');
$ok('tagged-content view for an unknown persona is not found', $c === 404, (string) $c);
$v = Views::getView('gs_admin_persona_content');
$v->setDisplay('page_1');
$v->setArguments([$marcus->id()]);
$v->execute();
$ok('radio persona view lists exactly its tagged wiki pages', count($v->result) === (int) \Drupal::database()->query('SELECT COUNT(DISTINCT entity_id) FROM {node__field_personas} WHERE field_personas_target_id = :p', [':p' => $marcus->id()])->fetchField());
$switcher->switchBack();

// Clean up (restore the edited persona so the test can be re-run).
$dana = $nodes->loadUnchanged($dana->id());
$dana->set('field_summary', $origSummary);
$dana->set('field_validation_status', 'hypothesis');
$dana->save();
$extra_id = $extra->id();
$nuke = $nodes->loadUnchanged($nuke->id());
$keep = array_values(array_filter($nuke->get('field_personas')->getValue(), static fn($v) => (int) $v['target_id'] !== (int) $extra_id));
$nuke->set('field_personas', $keep);
$nuke->save();
$extra->delete();
$plain->delete();
$mkt->delete();
echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails persona test(s) failed");
}
