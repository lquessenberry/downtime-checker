<?php

declare(strict_types=1);

namespace Drupal\gs_search;

/**
 * Public search query limits. Kept free of Drupal so unit tests can run
 * without a database.
 */
final class SearchLimits {

  public const MAX_QUERY_LENGTH = 200;

  public const FLOOD_LIMIT = 60;

  public const FLOOD_WINDOW = 60;

  public const FLOOD_NAME = 'gs_search.query';

  public static function normalizeQuery(string $raw): string {
    return trim($raw);
  }

  public static function queryTooLong(string $query): bool {
    return mb_strlen($query) > self::MAX_QUERY_LENGTH;
  }

}
