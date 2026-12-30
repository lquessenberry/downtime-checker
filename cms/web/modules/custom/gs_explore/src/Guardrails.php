<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Campaign copy checks. Used by tests and the admin save path.
 */
final class Guardrails {

  /**
   * @return list<string>
   */
  public static function issues(string $text): array {
    $out = [];
    if (preg_match('/\bosint\b/i', $text)) {
      $out[] = 'banned-acronym';
    }
    if (preg_match('/nukemap/i', $text)) {
      $out[] = 'nukemap';
    }
    $mesh = $text;
    $mesh = (string) preg_replace('/without off-grid myths/i', '', $mesh);
    $mesh = (string) preg_replace('/not described here as off-grid, RF-only, or encrypted/i', '', $mesh);
    if (preg_match('/off[- ]grid|rf[- ]only|end[- ]to[- ]end encrypt/i', $mesh)) {
      $out[] = 'mesh-overclaim';
    }
    if (preg_match('/\b(militia recruitment|join (the |our )?militia|armed militia)\b/i', $text)) {
      $out[] = 'militia';
    }
    if (preg_match('/\bfree (trial|forever|for life)\b/i', $text)) {
      $out[] = 'unverified-free';
    }
    return $out;
  }

  public static function clean(string $text): bool {
    return self::issues($text) === [];
  }

}
