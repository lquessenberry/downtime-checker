<?php

/**
 * @file
 * Third-party licence registry, acknowledgement form, attributions, export.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/licence/licence-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_core\Form\LicenceAcknowledgeForm;
use Drupal\gs_core\Licence\LicenceRegistry;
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

$registry = \Drupal::service('gs_core.licence_registry');
$ok('Licence registry service is wired', $registry instanceof LicenceRegistry);

$set = $registry->build();
$ok('Set has a 16-character version hash', isset($set['set_version']) && (bool) preg_match('/^[a-f0-9]{16}$/', $set['set_version']));
$ok('Schema version and title are present', ($set['schema_version'] ?? NULL) === 1 && ($set['title'] ?? '') === 'Third-party licences');
$ok('Intro does not use the word OSINT', !preg_match('/osint/i', $set['intro'] ?? ''));
$ok('Items is a non-empty list', isset($set['items']) && is_array($set['items']) && count($set['items']) >= 10, (string) count($set['items'] ?? []));

$blob = json_encode($set);
$ok('Registry includes the retired EOX Sentinel-2 basemap', (bool) preg_match('/eox|sentinel/i', $blob));
$ok('Registry includes HealthMap', (bool) preg_match('/healthmap/i', $blob));
$ok('Registry includes OpenStreetMap or ODbL', (bool) preg_match('/openstreetmap|odbl/i', $blob));
$ok('Registry includes NASA GIBS', (bool) preg_match('/gibs/i', $blob));
$ok('No OSINT in any item label or attribution', !preg_match('/osint/i', $blob));

$kinds = array_unique(array_column($set['items'], 'kind'));
$ok('Kinds include source, basemap, licence and library', !array_diff(['source', 'basemap', 'licence', 'library'], $kinds), implode(',', $kinds));

$again = $registry->build();
$ok('set_version is stable across builds', $again['set_version'] === $set['set_version']);
$ok('updated timestamp is stable across builds', ($again['updated'] ?? '') === ($set['updated'] ?? ''));

$schema = json_decode((string) file_get_contents(Drupal::root() . '/modules/custom/gs_core/schema/acknowledgement.schema.json'), TRUE);
$ok('acknowledgement.schema.json is present', is_array($schema) && ($schema['required'] ?? []) && in_array('set_version', $schema['required'], TRUE));

$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent()];
};

$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/legal/licences');
$ok('Acknowledgement form is public', $c === 200 && str_contains($html, 'gs_core_licence_acknowledge'), (string) $c);
$ok('Form lists sources and a single accept checkbox', str_contains($html, 'HealthMap') && str_contains($html, 'name="accept"'));
$ok('Form has no OSINT wording', !preg_match('/osint/i', $html));

[$c2, $attr] = $get('/attributions');
$ok('Attributions page is public', $c2 === 200 && (str_contains($attr, 'HealthMap') || str_contains($attr, 'OpenStreetMap')), (string) $c2);
$ok('Attributions links to the acknowledgement form', str_contains($attr, '/legal/licences'));
$ok('Attributions page has no OSINT wording', !preg_match('/osint/i', $attr));
$ok('Attributions do not double-escape entities', !str_contains($attr, '&amp;#039;') && !str_contains($attr, '&amp;amp;'));
$ok('Licence form does not double-escape entities', !str_contains($html, '&amp;#039;') && !str_contains($html, '&amp;amp;'));
$switcher->switchBack();

// Record an acceptance through the form API (same process as a visitor submit).
$schemaOk = \Drupal::database()->schema()->tableExists('gs_licence_acceptance');
$ok('gs_licence_acceptance table exists', $schemaOk);
if ($schemaOk) {
  $form_state = new FormState();
  $form_state->setValue('accept', 1);
  $form_state->setProgrammed();
  $form_state->disableRedirect();
  \Drupal::formBuilder()->submitForm(LicenceAcknowledgeForm::class, $form_state);
  $ok('Form submit has no errors', !$form_state->hasAnyErrors(), implode('; ', array_map('strip_tags', $form_state->getErrors())));
  $version = $set['set_version'];
  $found = (int) \Drupal::database()->select('gs_licence_acceptance', 'a')
    ->condition('set_version', $version)
    ->countQuery()
    ->execute()
    ->fetchField();
  $ok('Acceptance is stored with the set version (no raw IP column)', $found >= 1);
  $sch = \Drupal::database()->schema();
  $ok('Table does not store a raw IP', !$sch->fieldExists('gs_licence_acceptance', 'ip') && !$sch->fieldExists('gs_licence_acceptance', 'hostname'));
}

$jsonapi = $get('/jsonapi/node/gs_data_source');
// Acceptances are a custom table, not a JSON:API resource.
$api404 = $k->handle(Request::create('/jsonapi/gs_licence_acceptance/gs_licence_acceptance', 'GET'));
$ok('Licence acceptances are not a JSON:API resource', $api404->getStatusCode() === 404, (string) $api404->getStatusCode());

$exporter = \Drupal::service('gs_core.app_exporter');
$stats = $exporter->export(FALSE);
$ok('Export lists acknowledgement', isset($stats['entries']['acknowledgement']), implode(',', array_keys($stats['entries'] ?? [])));

$built = $exporter->build();
$ack = $built['files']['acknowledgement'] ?? NULL;
$ok('Export acknowledgement has set_version and items', is_array($ack) && ($ack['set_version'] ?? '') === $set['set_version'] && isset($ack['items'][0]['licence']));
$ok('Export acknowledgement $schema points at acknowledgement.schema.json', ($ack['$schema'] ?? '') === 'schema/acknowledgement.schema.json');

echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails licence test(s) failed");
}
