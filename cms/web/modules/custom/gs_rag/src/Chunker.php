<?php

declare(strict_types=1);

namespace Drupal\gs_rag;

/**
 * Splits text into chunks with a context header; hashes what gets embedded.
 */
final class Chunker {

  /** Bump to force every vector to be re-made. */
  public const VERSION = 'c1';
  public const MAX_CHARS = 1400;
  public const OVERLAP = 0.12;

  /**
   * @return string[]
   *   Bodies of at most MAX_CHARS, split on paragraph then sentence then space.
   */
  public function split(string $text): array {
    $text = trim(preg_replace("/[ \t]+/", ' ', str_replace("\r", '', $text)) ?? '');
    if ($text === '') {
      return [];
    }
    if (mb_strlen($text) <= self::MAX_CHARS) {
      return [$text];
    }
    $out = [];
    $cur = '';
    foreach (preg_split("/\n{2,}|(?<=[.!?])\s+/u", $text) ?: [] as $piece) {
      $piece = trim($piece);
      while (mb_strlen($piece) > self::MAX_CHARS) {
        $cut = mb_strrpos(mb_substr($piece, 0, self::MAX_CHARS), ' ') ?: self::MAX_CHARS;
        $this->push($out, $cur, mb_substr($piece, 0, $cut));
        $piece = trim(mb_substr($piece, $cut));
      }
      if ($cur !== '' && mb_strlen($cur) + mb_strlen($piece) + 1 > self::MAX_CHARS) {
        $out[] = $cur;
        $tail = mb_substr($cur, -(int) (self::MAX_CHARS * self::OVERLAP));
        $sp = mb_strpos($tail, ' ');
        $cur = $sp === FALSE ? '' : trim(mb_substr($tail, $sp));
      }
      $cur = trim($cur . ' ' . $piece);
    }
    if ($cur !== '') {
      $out[] = $cur;
    }
    return $out;
  }

  private function push(array &$out, string &$cur, string $part): void {
    $cur = trim($cur . ' ' . $part);
    if (mb_strlen($cur) >= self::MAX_CHARS * 0.8) {
      $out[] = $cur;
      $cur = '';
    }
  }

  /** The text a vector is made from. */
  public static function embedText(string $header, string $text): string {
    return $header . "\n" . $text;
  }

  public static function hash(string $header, string $text): string {
    return hash('xxh128', self::VERSION . "\n" . self::embedText($header, $text));
  }

}
