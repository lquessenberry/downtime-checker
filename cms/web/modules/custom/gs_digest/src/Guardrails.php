<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

/**
 * Copy and brand guardrails for digests and wiki entries.
 *
 * Mirrors scripts/feature-drop/lib/guardrails.mjs and gs_feature_drops\Guardrails.
 * Never strips PyrateRadio mentions.
 */
final class Guardrails {

  private const QE_TOPICS = '/gang territor|chem(ical)?\s*(\/|and|&)?\s*bio|nuke sim|nuclear weapon|weapons simulator|surveillance atlas|\balpr\b|plate reader|license plate|scanner audio|doomsday/i';
  private const AD_WORDS = '/\b(sponsored|advertisement|adsense|adsterra|promo code|paid partnership)\b/i';
  private const MESH_OVERCLAIM = '/off[- ]grid|rf[- ]only|no internet (needed|required)|end[- ]to[- ]end encrypt|fully private|untraceable/i';
  private const ADDRESS = '/\b\d{2,6}\s+[A-Z][a-z]+(\s+[A-Z][a-z]+)?\s+(St|Street|Ave|Avenue|Rd|Road|Blvd|Lane|Ln|Dr|Drive|Ct|Court)\b/';
  private const RACE_TARGET = '/\b(by race|racial breakdown|black neighborhoods|white neighborhoods|hispanic areas)\b/i';

  /**
   * Removes banned terms from text without ever touching PyrateRadio.
   */
  public static function scrub(string $text): string {
    $t = preg_replace('/\bosint\b/i', '', $text) ?? $text;
    $t = preg_replace('/\bnukemap\b/i', '', $t) ?? $t;
    $t = preg_replace('/[ \t]{2,}/', ' ', $t) ?? $t;
    $t = preg_replace('/\s+([,.:;)])/', '$1', $t) ?? $t;
    return trim($t);
  }

  /**
   * Checks a digest or wiki text for standing policy rules.
   *
   * @return list<array{level: string, code: string, message: string}>
   */
  public static function check(string $text, string $domain = ''): array {
    $issues = [];
    if (preg_match('/\bosint\b/i', $text)) {
      $issues[] = ['level' => 'block', 'code' => 'banned_osint', 'message' => 'Banned term OSINT found.'];
    }
    if (preg_match('/\bnukemap\b/i', $text)) {
      $issues[] = ['level' => 'block', 'code' => 'banned_nukemap', 'message' => 'NUKEMAP must only appear as inspiration credit, never in digest/wiki copy.'];
    }
    if (preg_match(self::AD_WORDS, $text)) {
      $issues[] = ['level' => 'block', 'code' => 'ad_words', 'message' => 'No ads or sponsor terms in digests or wiki entries.'];
    }
    if (preg_match(self::ADDRESS, $text)) {
      $issues[] = ['level' => 'block', 'code' => 'address', 'message' => 'Possible street address found; county-level only.'];
    }
    if (preg_match(self::RACE_TARGET, $text)) {
      $issues[] = ['level' => 'block', 'code' => 'race', 'message' => 'Never target by race.'];
    }
    if (preg_match('/\bmesh\b/i', $text) && preg_match(self::MESH_OVERCLAIM, $text)) {
      $issues[] = ['level' => 'block', 'code' => 'mesh_overclaim', 'message' => 'Mesh messaging is an internet relay; avoid off-grid/encryption overclaims.'];
    }
    if ($domain === 'globalstatus.app' && preg_match(self::QE_TOPICS, $text)) {
      $issues[] = ['level' => 'review', 'code' => 'quietearth_topic', 'message' => 'QuietEarth topic detected on globalstatus.app; verify segmentation.'];
    }
    if (preg_match('/hiroshima|nagasaki/i', $text)) {
      $issues[] = ['level' => 'review', 'code' => 'memorial', 'message' => 'Hiroshima/Nagasaki must stay memorial tone only.'];
    }
    if (preg_match('/\b(daniel 9:27|antichrist|patmos|tribulation|sept\.?\s*11,\s*3\s*bc|dna|heraldry|lost tribes)\b/i', $text)) {
      $issues[] = ['level' => 'review', 'code' => 'contested_framing', 'message' => 'Frame as what the app displays rather than a doctrinal or settled stance.'];
    }
    return $issues;
  }

  public static function isProtectedWikiSlug(string $slug): bool {
    return str_starts_with($slug, 'pyrateradio-') || str_starts_with($slug, 'ops-');
  }

  public static function isBlocked(array $issues): bool {
    foreach ($issues as $i) {
      if (($i['level'] ?? '') === 'block') {
        return TRUE;
      }
    }
    return FALSE;
  }

}
