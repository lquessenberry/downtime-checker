<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Seeds for autocomplete expansion: questions, modifiers and alphabet soup.
 */
final class KeywordExpander {

  public const QUESTIONS = ['what', 'how', 'why', 'where', 'when', 'who', 'which', 'can', 'is', 'does', 'will', 'are'];

  /** Modifiers that fit a live-map, tools and alerts product. */
  public const MODIFIERS = ['map', 'live', 'near me', 'today', 'tracker', 'app', 'free', 'real time', 'history', 'radar', 'vs', 'best', 'alternative', 'simulator', 'calculator', 'by county'];

  /**
   * @return list<string>
   */
  public static function questions(string $seed): array {
    return array_map(static fn (string $q) => $q . ' ' . $seed, self::QUESTIONS);
  }

  /**
   * @return list<string>
   */
  public static function modifiers(string $seed): array {
    return array_map(static fn (string $m) => $seed . ' ' . $m, self::MODIFIERS);
  }

  /**
   * "seed a" .. "seed z": the classic autocomplete expansion.
   *
   * @return list<string>
   */
  public static function alphabet(string $seed): array {
    return array_map(static fn (string $c) => $seed . ' ' . $c, range('a', 'z'));
  }

  /**
   * Intent label from the wording alone.
   */
  public static function intent(string $keyword): string {
    $k = mb_strtolower($keyword);
    if (preg_match('/^(what|how|why|where|when|who|which|can|is|does|will|are)\b/', $k)) {
      return 'question';
    }
    if (preg_match('/\b(buy|price|pricing|cost|cheap|deal|subscription|premium|pro|discount|coupon)\b/', $k)) {
      return 'transactional';
    }
    if (preg_match('/\b(best|top|vs|versus|alternative|alternatives|review|reviews|compare|comparison)\b/', $k)) {
      return 'commercial';
    }
    if (preg_match('/\b(login|sign in|globalstatus|global status|quietearth|pyrateradio)\b/', $k)) {
      return 'navigational';
    }
    return 'informational';
  }

}
