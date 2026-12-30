<?php

/**
 * @file
 * Pricing plan titles are plain text. Markup is escaped, and "&" is escaped once.
 *
 * Run: vendor/bin/drush php:script tests/billing/pricing-escape-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass) use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . "\n";
  if (!$pass) {
    $fail++;
  }
};

$plans = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => 'gs_plan']);
$plan = NULL;
foreach ($plans as $candidate) {
  if ($candidate->isPublished()) {
    $plan = $candidate;
    break;
  }
}
$ok('an active plan exists', $plan !== NULL);
if (!$plan) {
  exit(1);
}
$original = $plan->label();
$plan->setTitle('Home & <b>bold</b>');
$plan->save();
$controller = \Drupal\gs_billing\Controller\BillingController::create(\Drupal::getContainer());
$build = $controller->pricing();
$html = (string) \Drupal::service('renderer')->renderRoot($build);
$plan->setTitle($original);
$plan->save();

$ok('plan title markup is not rendered as an element', !str_contains($html, '<b>bold</b>') && str_contains($html, '&lt;b&gt;bold&lt;/b&gt;'));
$ok('ampersand in a plan title is escaped once', str_contains($html, 'Home &amp;') && !str_contains($html, 'Home &amp;amp;'));

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
