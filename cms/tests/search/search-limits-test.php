<?php

/**
 * @file
 * Search query length and flood constants. No Drupal, no Meilisearch.
 *
 * Run: php cms/tests/search/search-limits-test.php
 */

declare(strict_types=1);

require dirname(__DIR__, 2) . '/web/modules/custom/gs_search/src/SearchLimits.php';

use Drupal\gs_search\SearchLimits;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
  }
};

$ok('empty query stays empty after trim', SearchLimits::normalizeQuery('   ') === '');
$ok('200 character query is allowed', !SearchLimits::queryTooLong(str_repeat('a', 200)));
$ok('201 character query is refused', SearchLimits::queryTooLong(str_repeat('a', 201)));
$ok('flood allows 60 searches per minute', SearchLimits::FLOOD_LIMIT === 60 && SearchLimits::FLOOD_WINDOW === 60);
$controller = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_search/src/Controller/SearchController.php');
$ok('search controller enforces the length cap', str_contains($controller, 'queryTooLong'));
$ok('search controller rate-limits with flood', str_contains($controller, 'SearchLimits::FLOOD_NAME') && str_contains($controller, 'flood->register'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
