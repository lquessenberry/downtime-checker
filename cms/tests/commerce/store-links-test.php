<?php

/**
 * @file
 * Classroom store item, home and pricing store links, proration note.
 *
 * Run from cms/ on a throwaway site with gs_commerce installed:
 *   GS_COMMERCE_ENABLED=1 vendor/bin/drush php:script tests/commerce/store-links-test.php
 * Without gs_commerce installed only the "off" checks run.
 */

declare(strict_types=1);

use Drupal\Core\Cache\Cache;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_commerce\StoreCopy;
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
$k = \Drupal::service('http_kernel');
$switcher = \Drupal::service('account_switcher');
$text = static fn (string $h): string => html_entity_decode($h, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$get = static function (string $path) use ($k, $text): array {
  $r = $k->handle(Request::create('http://localhost' . $path, 'GET'));
  return [$r->getStatusCode(), $text((string) $r->getContent())];
};
$brands = \Drupal::moduleHandler()->moduleExists('gs_brand_theme');
$variants = [
  'standard' => ['', 'Browse layer packages', 'Compare single packages in /store'],
];
if ($brands) {
  $variants['quietearth'] = ['?brand_preview=quietearth.app', 'Inspect sector packs', 'Open QuietEarth store packs'];
}
$note = 'Only signed-in members switching from individual layer packages to Member, or from Member down to a single layer package, receive automatic credit for unused prepaid time; the new plan starts a fresh billing period when the switch completes with that credit subtracted from its price, downgrades take effect immediately with only leftover credit applied toward future invoices (never refunded to your card), buying a different individual layer package adds a separate subscription, and Supporter, Pro, and Org plans do not participate in this automatic credit while other subscriptions continue renewing unless canceled.';
$hidden = static function (string $why) use ($get, $ok, $variants, $note): void {
  Cache::invalidateTags(['rendered']);
  foreach ($variants as $name => [$q]) {
    foreach (['/', '/pricing'] as $path) {
      [$c, $h] = $get($path . $q);
      $ok("$why: $path ($name) has no store link or proration note", $c === 200 && !str_contains($h, 'gs-store-cta') && !str_contains($h, 'href="/store') && !str_contains($h, $note), (string) $c);
    }
  }
  [$c] = $get('/store');
  $ok("$why: /store is closed", $c === 404, (string) $c);
};

$switcher->switchTo(new AnonymousUserSession());
$prev = getenv('GS_COMMERCE_ENABLED');
if (!\Drupal::moduleHandler()->moduleExists('gs_commerce')) {
  putenv('GS_COMMERCE_ENABLED=1');
  $hidden('without gs_commerce');
}
else {
  putenv('GS_COMMERCE_ENABLED=1');
  Cache::invalidateTags(['rendered']);
  foreach ($variants as $name => [$q, $home, $pricing]) {
    foreach (['home' => ['/', $home], 'pricing' => ['/pricing', $pricing]] as $page => [$path, $label]) {
      [$c, $h] = $get($path . $q);
      $copy = StoreCopy::LINKS[$name][$page];
      $ok("$path ($name) shows '$label' and its intro", $c === 200 && str_contains($h, 'data-brand="' . $name . '"') && str_contains($h, 'href="/store' . $q . '">' . $label . '</a>') && str_contains($h, $copy['intro']), (string) $c);
      $ok("$path ($name) proration note only on pricing", str_contains($h, $note) === ($page === 'pricing'));
      if ($name === 'quietearth') {
        $ok("$path (quietearth) loads no ad script", !preg_match('/googlesyndication|adsbygoogle/i', $h));
      }
      else {
        $other = StoreCopy::LINKS['quietearth'][$page]['label'];
        $ok("$path (standard) keeps out QuietEarth copy", !str_contains($h, $other));
      }
    }
  }

  [$c, $h] = $get('/store');
  preg_match('#<article[^>]*id="store-classroom".*?</article>#s', $h, $m);
  $card = $m[0] ?? '';
  $ok('/store shows the Classroom card', $c === 200 && str_contains($card, 'Classroom Layer Package') && str_contains($card, "Unlock Will's existing Classroom layer package with a free account sign-in."), (string) $c);
  $ok('signed-out Classroom card asks to sign in', (bool) preg_match('#href="/user/login\?destination=(%2F|/)store">Sign in to unlock</a>#', $card), $card);
  $ok('Classroom card has no checkout', $card !== '' && !preg_match('#/store/buy|/subscribe|stripe|<form#i', $card));
  $ok('/store shows the proration note', str_contains($h, $note));
  $ok('/store keeps the PyrateRadio link', str_contains($h, 'gs-store__grid') && (!str_contains($h, '/store/buy/pkg-radio') || str_contains($h, '/wiki/pyrateradio-home')));
  [$c, $d] = $get('/store/classroom');
  $ok('Classroom detail page shows its description', $c === 200 && str_contains($d, StoreCopy::CLASSROOM_DETAIL) && str_contains($d, 'Sign in to unlock') && !str_contains($d, '/store/buy'), (string) $c);
  foreach (['classroom', 'pkg-classroom'] as $sku) {
    [$c] = $get('/store/buy/' . $sku);
    $ok("/store/buy/$sku does not exist", $c === 404, (string) $c);
    $ok("checkout refuses $sku", !empty(\Drupal::service('gs_commerce.checkout')->start($sku, 'class@example.com', 'subscription')['error']));
  }

  $user = User::create(['name' => 'class' . bin2hex(random_bytes(3)), 'mail' => 'class' . bin2hex(random_bytes(3)) . '@example.com', 'status' => 1]);
  $user->save();
  $switcher->switchTo($user);
  $build = \Drupal\gs_commerce\Controller\StoreController::create(\Drupal::getContainer())->store();
  $in = $text((string) $build['store']['#markup']);
  preg_match('#<article[^>]*id="store-classroom".*?</article>#s', $in, $m);
  $card = $m[0] ?? '';
  $ok('signed-in Classroom card says it is unlocked', str_contains($card, StoreCopy::CLASSROOM_UNLOCKED) && !preg_match('#/user/login|/store/buy#', $card), $card);
  $subs = \Drupal::entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $user->id())->count()->execute();
  $ok('Classroom creates no subscription', (int) $subs === 0);
  $switcher->switchBack();

  putenv('GS_COMMERCE_ENABLED=0');
  $hidden('flag off');
}
putenv($prev === FALSE ? 'GS_COMMERCE_ENABLED' : 'GS_COMMERCE_ENABLED=' . $prev);
$switcher->switchBack();

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
