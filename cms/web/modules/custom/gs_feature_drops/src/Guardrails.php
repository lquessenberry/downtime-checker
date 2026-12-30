<?php

declare(strict_types=1);

namespace Drupal\gs_feature_drops;

use Drupal\gs_marketing\Autopilot\BrandRules;

/**
 * Server-side copy guardrails for feature-drop signals (re-checked on ingest).
 *
 * Uses gs_marketing's BrandRules when present and adds the feature-drop rules.
 */
final class Guardrails {

  public const APPS = [
    'globalstatus.app' => 'globalstatus',
    'noglobe.app' => 'quietearth',
    'quietearth.app' => 'quietearth',
    'sdr-mesh.app' => 'globalstatus',
    'globalsims.app' => 'globalstatus',
    'globalhistory.app' => 'globalstatus',
    'globalbiblehistory.app' => 'globalstatus',
    'globalwarhistory.app' => 'globalstatus',
    'globalbigfootsightings.app' => 'globalstatus',
  ];

  private const QE_TOPICS = '/gang territor|chem(ical)?\s*(\/|and|&)?\s*bio|nuke sim|nuclear weapon|weapons simulator|surveillance atlas|\balpr\b|plate reader|licen[cs]e plate|scanner audio|doomsday/i';

  /**
   * Lints generated fields of a signal.
   *
   * @return list<array{level: string, code: string, message: string, field: string}>
   */
  public static function checkSignal(array $sig): array {
    $drafts = is_array($sig['drafts'] ?? NULL) ? $sig['drafts'] : [];
    $catalog = is_array($sig['catalog_diff_note'] ?? NULL) ? $sig['catalog_diff_note'] : [];
    $entries = is_array($catalog['entries'] ?? NULL) ? $catalog['entries'] : [];
    $fields = [
      'title' => (string) ($sig['title'] ?? ''),
      'changelog_entry' => (string) ($sig['changelog_entry'] ?? ''),
      'catalog_note' => (string) ($catalog['note'] ?? '') . ' ' . implode(' ', array_map(static fn ($e) => (string) (is_array($e) ? ($e['name'] ?? '') : ''), $entries)),
      'social_x' => (string) ($drafts['social_x'] ?? ''),
      'email_bullet' => (string) ($drafts['email_bullet'] ?? ''),
      'press_bullet' => (string) ($drafts['press_bullet'] ?? ''),
    ];
    $brand = (string) ($sig['brand'] ?? 'globalstatus');
    $source = (string) ($sig['subject'] ?? '');
    $issues = [];
    foreach ($fields as $field => $text) {
      foreach (self::lint($text, $brand, $field === 'social_x' ? 'x' : $field, $source) as $i) {
        $i['field'] = $field;
        $issues[] = $i;
      }
    }
    $all = implode("\n", $fields);
    if (preg_match('/pyrate\s*radio/i', $source) && !preg_match('/pyrate\s*radio/i', $all)) {
      $issues[] = ['level' => 'block', 'code' => 'pyrateradio', 'message' => 'PyrateRadio mention from the source was dropped.', 'field' => 'all'];
    }
    if (($drafts['status'] ?? 'draft') !== 'draft') {
      $issues[] = ['level' => 'block', 'code' => 'status', 'message' => 'Drafts must arrive with status=draft.', 'field' => 'drafts'];
    }
    return $issues;
  }

  public static function lint(string $text, string $brand, string $channel, string $source = ''): array {
    $out = [];
    if (class_exists(BrandRules::class)) {
      // "mixed" spans both brands; check it as QuietEarth so QE topics are not blocked by brand.
      $b = $brand === 'globalstatus' ? BrandRules::GLOBALSTATUS : BrandRules::QUIETEARTH;
      foreach (BrandRules::check($text, $b, $channel === 'x' ? 'x' : 'newsletter') as $i) {
        $out[] = $i;
      }
    }
    $add = static function (string $level, string $code, string $msg) use (&$out): void {
      foreach ($out as $i) {
        if (($i['code'] ?? '') === $code || ($code === 'banned' && ($i['code'] ?? '') === 'banned')) {
          return;
        }
      }
      $out[] = ['level' => $level, 'code' => $code, 'message' => $msg];
    };
    if (preg_match('/\bosint\b/i', $text)) {
      $add('block', 'banned', 'Never use "OSINT" in generated copy, titles or tags.');
    }
    if (preg_match('/nukemap/i', $text)) {
      $add('block', 'banned', 'Never put "NUKEMAP" in titles, SEO, meta or package names.');
    }
    if ($brand === 'globalstatus' && preg_match(self::QE_TOPICS, $text)) {
      $add('block', 'brand', 'QuietEarth topic in a GlobalStatus draft; route it to QuietEarth / subscriber drip.');
    }
    if (preg_match('/\b(testimonial|trusted by|as seen on|#1 rated|award[- ]winning|\d[\d,.]*\+?\s+(happy\s+)?(users|customers|subscribers|members)|\d(\.\d)?\s*stars?)\b/i', $text)) {
      $add('block', 'invented', 'Never invent counts, testimonials, trust badges or ratings.');
    }
    if (preg_match('/\b(free|100% free|free forever|no cost)\b/i', $text) && !preg_match('/\b(free|100% free|free forever|no cost)\b/i', $source)) {
      $add('block', 'free', 'Unverified "free" claim.');
    }
    if (preg_match('/\b(race|racial|ethnic(ity)?)\b.{0,30}\b(target|segment|audience)\b|\btarget(ing)?\b.{0,30}\b(race|racial|ethnic)/i', $text)) {
      $add('block', 'race', 'Never target by race.');
    }
    return $out;
  }

  public static function blocked(array $issues): bool {
    foreach ($issues as $i) {
      if (($i['level'] ?? '') === 'block') {
        return TRUE;
      }
    }
    return FALSE;
  }

}
