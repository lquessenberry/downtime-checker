<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Shareable QuietEarth puzzles. Answers are public map or wiki pages.
 */
final class Puzzle {

  public static function normalize(string $raw): string {
    $v = strtoupper(trim($raw));
    $v = (string) preg_replace('/[^A-Z0-9]+/', ' ', $v);
    return trim((string) preg_replace('/\s+/', ' ', $v));
  }

  /**
   * @param array<string, mixed> $puzzle
   */
  public static function solved(array $puzzle, string $guess): bool {
    $want = self::normalize((string) ($puzzle['answer'] ?? ''));
    return $want !== '' && self::normalize($guess) === $want;
  }

  public static function caesar(string $text, int $shift): string {
    $shift = (($shift % 26) + 26) % 26;
    $out = '';
    $len = strlen($text);
    for ($i = 0; $i < $len; $i++) {
      $c = $text[$i];
      if ($c >= 'A' && $c <= 'Z') {
        $out .= chr((ord($c) - 65 + $shift) % 26 + 65);
      }
      elseif ($c >= 'a' && $c <= 'z') {
        $out .= chr((ord($c) - 97 + $shift) % 26 + 97);
      }
      else {
        $out .= $c;
      }
    }
    return $out;
  }

}
