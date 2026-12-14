<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Keyword and copy guardrails shared by every gs_seo tool (plain PHP).
 *
 * These are brand rules, not SEO advice: blocked keywords are never stored,
 * targeted, scored as money terms or put in titles, meta, JSON-LD or FAQs.
 */
final class Guardrails {

  /** Pattern => reason. */
  private const BLOCK = [
    '/\bosint\b/i' => 'Banned word.',
    '/nuke\s*map/i' => 'Never a keyword, title, meta, JSON-LD or FAQ term (inspiration credit only).',
    '/hiroshima|nagasaki/i' => 'Memorial topic: never a keyword target or money page.',
    '/\b(black|white|hispanic|latino|latina|latinx|asian|mexican|arab|muslim|jewish|african|immigrant)s?\b.*\b(crime|crimes|criminal|criminals|gang|gangs|arrests?|thug)/i' => 'Race- or group-based crime targeting is never allowed.',
    '/\b(crime|crimes|criminal|gang|gangs|arrests?)\b.*\b(black|white|hispanic|latino|asian|mexican|arab|muslim|jewish|immigrant)s?\b/i' => 'Race- or group-based crime targeting is never allowed.',
    '/\b(mugshots?|inmate (search|lookup)|who lives at|home address of|people search)\b/i' => 'Crime and people content is county level only; never individuals.',
  ];

  /**
   * Returns the reason a keyword or copy is blocked, or NULL when it is fine.
   */
  public static function blockReason(string $text): ?string {
    foreach (self::BLOCK as $re => $why) {
      if (preg_match($re, $text)) {
        return $why;
      }
    }
    return NULL;
  }

  /**
   * Filters a keyword list, returning [kept, blocked => reason].
   *
   * @param list<string> $keywords
   * @return array{0: list<string>, 1: array<string, string>}
   */
  public static function filter(array $keywords): array {
    $kept = [];
    $blocked = [];
    foreach ($keywords as $k) {
      $k = self::normalize($k);
      if ($k === '') {
        continue;
      }
      $why = self::blockReason($k);
      if ($why === NULL) {
        $kept[$k] = $k;
      }
      else {
        $blocked[$k] = $why;
      }
    }
    return [array_values($kept), $blocked];
  }

  public static function normalize(string $k): string {
    $k = mb_strtolower(trim(preg_replace('/\s+/u', ' ', $k) ?? ''));
    return mb_substr($k, 0, 190);
  }

}
