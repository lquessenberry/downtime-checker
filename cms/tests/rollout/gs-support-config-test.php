<?php

/**
 * @file
 * Brand rollout must keep gs_support config when the module is off, and must
 * restore objects a previous run deleted.
 *
 * Run: vendor/bin/drush php:script tests/rollout/gs-support-config-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$names = [
  'core.entity_form_display.node.gs_kb_article.default',
  'core.entity_form_display.node.gs_ticket.default',
  'core.entity_form_display.node.gs_wiki_page.default',
  'migrate_plus.migration.gs_support_kb',
  'migrate_plus.migration.gs_support_wiki',
  'migrate_plus.migration_group.gs_support',
  'user.role.gs_support_agent',
  'views.view.gs_admin_pages',
  'views.view.gs_admin_tickets',
];

$rollout = dirname(__DIR__, 2) . '/docker/brand-rollout.php';
$source = (string) file_get_contents($rollout);
$ok('rollout does not delete gs_support displays, views, or migrations', !str_contains($source, 'Removed {$removed} leftover gs_support config objects'));

if (!\Drupal::hasContainer()) {
  echo $fail ? "$fail failed\n" : "source checks only\n";
  exit($fail ? 1 : 0);
}

$snapshot = static function () use ($names): array {
  $out = [];
  foreach ($names as $name) {
    $config = \Drupal::config($name);
    $out[$name] = $config->isNew() ? NULL : $config->getRawData();
  }
  return $out;
};

$disableSupport = static function (): void {
  $extension = \Drupal::configFactory()->getEditable('core.extension');
  $modules = $extension->get('module') ?: [];
  unset($modules['gs_support']);
  $extension->set('module', $modules)->save();
  drupal_flush_all_caches();
};

$before = $snapshot();
$missing = array_keys(array_filter($before, static fn ($row) => $row === NULL));
$ok('the nine gs_support config objects exist before rollout', $missing === [], implode(', ', $missing));

$disableSupport();
$ok('gs_support can be off while its config remains', !\Drupal::moduleHandler()->moduleExists('gs_support') && !\Drupal::config('user.role.gs_support_agent')->isNew());

$run = static function () use ($rollout): string {
  ob_start();
  try {
    include $rollout;
  }
  catch (\Throwable $e) {
    echo $e->getMessage();
  }
  return (string) ob_get_clean();
};

$first = $run();
$afterFirst = $snapshot();
$ok('first rollout keeps all nine gs_support config objects', $afterFirst === $before, $first);
$ok('first rollout turns gs_support back on', \Drupal::moduleHandler()->moduleExists('gs_support'));

$disableSupport();
$second = $run();
$afterSecond = $snapshot();
$ok('second rollout still keeps all nine gs_support config objects', $afterSecond === $before, $second);

\Drupal::configFactory()->getEditable('views.view.gs_admin_pages')->delete();
\Drupal::configFactory()->getEditable('core.entity_form_display.node.gs_wiki_page.default')->delete();
$disableSupport();
$repair = $run();
$ok('rollout restores a deleted support view and form display', !\Drupal::config('views.view.gs_admin_pages')->isNew() && !\Drupal::config('core.entity_form_display.node.gs_wiki_page.default')->isNew(), $repair);

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
