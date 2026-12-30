<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Autopilot;

/**
 * Brand, safety and frequency rules for autopilot drafts (plain PHP, no Drupal).
 *
 * The autopilot only drafts and queues. It never posts, emails or texts anyone:
 * every external send stays behind Lee's approval.
 */
final class BrandRules {

  public const GLOBALSTATUS = 'globalstatus';
  public const QUIETEARTH = 'quietearth';

  /** X posts are limited to 280 characters. */
  public const X_LIMIT = 280;

  /** Drafted items per channel per day (frequency caps). */
  public const DAILY_CAPS = ['x' => 3, 'newsletter' => 1, 'blog' => 1, 'video' => 1, 'press' => 1, 'event' => 1, 'landing' => 1, 'other' => 2];

  /** Send slots in UTC hours: 8 a.m., noon and 4 p.m. US Central, never in quiet hours. */
  public const SLOTS_UTC = [14, 18, 22];

  /** Topics marketed under QuietEarth (brand split is marketing only). */
  private const QE_TOPICS = '/gang territor|chem(ical)?\s*(\/|and|&)?\s*bio|nuke sim|nuclear weapon|weapons simulator|surveillance atlas|\balpr\b|plate reader|license plate|scanner audio|doomsday/i';

  /** Words that must never appear. */
  private const BANNED = ['/\bosint\b/i' => 'banned word', '/nukemap/i' => 'never name it in copy (inspiration credit only, on the page itself)'];

  /** Ad or sponsor wording: no ads in notifications, emails or posts. */
  private const AD_WORDS = '/\b(sponsored|advertisement|adsense|adsterra|promo code|paid partnership)\b/i';

  /** Mesh messaging is an internet relay: no off-grid or encryption claims. */
  private const MESH_OVERCLAIM = '/off[- ]grid|rf[- ]only|no internet (needed|required)|end[- ]to[- ]end encrypt|fully private|untraceable/i';

  /** Street address pattern: never identify an address. */
  private const ADDRESS = '/\b\d{2,6}\s+[A-Z][a-z]+(\s+[A-Z][a-z]+)?\s+(St|Street|Ave|Avenue|Rd|Road|Blvd|Lane|Ln|Dr|Drive|Ct|Court)\b/';

  /**
   * The brand a piece of text belongs to.
   */
  public static function brandFor(string $text): string {
    return preg_match(self::QE_TOPICS, $text) ? self::QUIETEARTH : self::GLOBALSTATUS;
  }

  /**
   * Persona segment for routing, from the 19 persona slugs (or "all").
   */
  public static function personaFor(string $text): string {
    $map = [
      'storm-spotter' => '/tornado|storm|radar|lightning|hurricane|severe|hail/i',
      'aviation-space-watcher' => '/aircraft|aviation|flight|plane|satellite|aurora|launch|iss\b|space/i',
      'radio-mesh-operator' => '/mesh|meshtastic|meshcore|sdr|radio|ads-b|aprs|pyrateradio/i',
      'otr-trucker' => '/road|camera|traffic|truck|smoke|highway/i',
      'prepared-household' => '/outage|power|flood|earthquake|wildfire|fire|evacuat/i',
      'civics-geography-teacher' => '/history|ancient|census|classroom|population|shipwreck/i',
      'noc-sre-engineer' => '/internet|cable|routing|status page|downtime/i',
    ];
    foreach ($map as $slug => $re) {
      if (preg_match($re, $text)) {
        return $slug;
      }
    }
    return 'all';
  }

  /**
   * Checks a draft. Returns issues; any "block" issue keeps it out of the approval queue.
   *
   * @return list<array{level: string, code: string, message: string}>
   */
  public static function check(string $text, string $brand, string $channel): array {
    $out = [];
    foreach (self::BANNED as $re => $why) {
      if (preg_match($re, $text)) {
        $out[] = ['level' => 'block', 'code' => 'banned', 'message' => 'Banned term: ' . $why . '.'];
      }
    }
    if (preg_match(self::AD_WORDS, $text)) {
      $out[] = ['level' => 'block', 'code' => 'ad', 'message' => 'No ads or sponsor lines in posts, emails or notifications.'];
    }
    if ($brand === self::GLOBALSTATUS && preg_match(self::QE_TOPICS, $text)) {
      $out[] = ['level' => 'block', 'code' => 'brand', 'message' => 'QuietEarth topic in a GlobalStatus draft; route it to QuietEarth.'];
    }
    if ($channel === 'x' && mb_strlen($text) > self::X_LIMIT) {
      $out[] = ['level' => 'block', 'code' => 'length', 'message' => 'Over 280 characters for X.'];
    }
    if (preg_match('/mesh/i', $text) && preg_match(self::MESH_OVERCLAIM, $text)) {
      $out[] = ['level' => 'block', 'code' => 'mesh', 'message' => 'Mesh messaging is an internet relay: no off-grid, RF-only or encryption claims.'];
    }
    if (preg_match(self::ADDRESS, $text)) {
      $out[] = ['level' => 'block', 'code' => 'address', 'message' => 'Looks like a street address. County level only; never identify a person or address.'];
    }
    if (preg_match('/hiroshima|nagasaki/i', $text)) {
      $out[] = ['level' => 'review', 'code' => 'memorial', 'message' => 'Memorial tone only, never a hook. Needs a human read.'];
    }
    if (preg_match('/\b(crime|gang|arrest|suspect)\b/i', $text)) {
      $out[] = ['level' => 'review', 'code' => 'crime', 'message' => 'Crime content: county level only, never individuals, never by race.'];
    }
    return $out;
  }

  /**
   * True when any issue blocks the draft.
   */
  public static function blocked(array $issues): bool {
    foreach ($issues as $i) {
      if ($i['level'] === 'block') {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * Next free send slot (UTC timestamp) at or after $from, respecting the daily cap.
   *
   * @param array<int, int> $taken
   *   Timestamps already scheduled on this channel.
   */
  public static function nextSlot(string $channel, int $from, array $taken): int {
    $cap = self::DAILY_CAPS[$channel] ?? 1;
    $perDay = [];
    foreach ($taken as $t) {
      $perDay[gmdate('Y-m-d', $t)][] = $t;
    }
    $day = strtotime(gmdate('Y-m-d', $from) . ' 00:00:00 UTC');
    for ($d = 0; $d < 60; $d++, $day += 86400) {
      $used = $perDay[gmdate('Y-m-d', $day)] ?? [];
      if (count($used) >= $cap) {
        continue;
      }
      foreach (self::SLOTS_UTC as $h) {
        $slot = $day + $h * 3600;
        if ($slot >= $from && !in_array($slot, $used, TRUE)) {
          return $slot;
        }
      }
    }
    return $from;
  }

}
