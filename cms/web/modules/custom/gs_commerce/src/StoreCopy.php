<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

/**
 * WOPR-approved store copy (Dec 28, 2026) and the markup built from it.
 *
 * Pure helpers with no Drupal services, so they can be unit tested. Callers
 * render nothing unless the Commerce flag is on.
 */
final class StoreCopy {

  /** Existing free-with-sign-in package in gs_auth Packages. */
  public const CLASSROOM = 'classroom';

  public const CLASSROOM_PATH = '/store/classroom';
  public const CLASSROOM_TITLE = 'Classroom Layer Package';
  public const CLASSROOM_BLURB = 'Unlock Will\'s existing Classroom layer package with a free account sign-in. Built for lessons, study sessions, and map-based reference without adding extra checkout steps.';
  public const CLASSROOM_CTA = 'Sign in to unlock';
  public const CLASSROOM_DETAIL = 'Adds access to the existing Classroom layer package on your account once signed in, keeping classroom map views grouped in one place alongside linked wiki notes and daily digests.';

  /** Not supplied by WOPR: the signed-in state of the Classroom card. */
  public const CLASSROOM_UNLOCKED = 'Unlocked on your account';

  public const PRORATION = 'Only signed-in members switching from individual layer packages to Member, or from Member down to a single layer package, receive automatic credit for unused prepaid time; the new plan starts a fresh billing period when the switch completes with that credit subtracted from its price, downgrades take effect immediately with only leftover credit applied toward future invoices (never refunded to your card), buying a different individual layer package adds a separate subscription, and Supporter, Pro, and Org plans do not participate in this automatic credit while other subscriptions continue renewing unless canceled.';

  public const STORE_PATH = '/store';

  public const LINKS = [
    'standard' => [
      'home' => [
        'label' => 'Browse layer packages',
        'intro' => 'Explore individual map add-ons in the Layer Package Store—including Radio (with PyrateRadio guides), Response, Roads, Sky, and Classroom—without leaving the main globe.',
      ],
      'pricing' => [
        'label' => 'Compare single packages in /store',
        'intro' => 'Prefer one focused slice over a full membership? Head to the Layer Package Store to pick up individual packages or sign in for the Classroom layer package.',
      ],
    ],
    'quietearth' => [
      'home' => [
        'label' => 'Inspect sector packs',
        'intro' => 'Pull individual recovery, signal, and terrain layers from the store—separate from the main Global Status catalog—to match your own briefing stack.',
      ],
      'pricing' => [
        'label' => 'Open QuietEarth store packs',
        'intro' => 'If you only need targeted package access instead of a full tier, check the store for eligible add-ons while keeping QuietEarth dispatches on their own list.',
      ],
    ],
  ];

  /**
   * quietearth.app, its subdomains, the older quietearth.us and the Fly host.
   */
  public static function isQuietEarth(string $domain): bool {
    $d = strtolower(trim($domain));
    return (bool) preg_match('/(^|\.)quietearth\.(app|us)$/', $d) || $d === 'gsapp-quietearth.fly.dev';
  }

  /**
   * @return array{label: string, intro: string}
   */
  public static function link(string $page, string $domain): array {
    return self::LINKS[self::isQuietEarth($domain) ? 'quietearth' : 'standard'][$page];
  }

  private static function e(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES);
  }

  /**
   * The store call to action, or '' while Commerce is off.
   *
   * $href must stay on the current site, so a QuietEarth visitor stays in
   * QuietEarth's own store, theme and lists.
   */
  public static function linkHtml(string $page, string $domain, bool $enabled, string $href = self::STORE_PATH): string {
    if (!$enabled || !isset(self::LINKS['standard'][$page])) {
      return '';
    }
    if ($href !== self::STORE_PATH && !str_starts_with($href, self::STORE_PATH . '?')) {
      $href = self::STORE_PATH;
    }
    $copy = self::link($page, $domain);
    $variant = self::isQuietEarth($domain) ? 'quietearth' : 'standard';
    $button = $page === 'pricing' ? 'gs-portal__button' : 'gsb-btn gsb-btn--primary';
    $html = '<section class="gs-store-cta" id="gs-store-cta" data-brand="' . $variant . '"><p class="gs-store-cta__intro">' . self::e($copy['intro']) . '</p>'
      . '<p><a class="' . $button . ' gs-store-cta__button" href="' . self::e($href) . '">' . self::e($copy['label']) . '</a></p>';
    if ($page === 'pricing') {
      $html .= self::prorationHtml(TRUE);
    }
    $html .= '</section>';
    return $page === 'home' ? '<div class="gsb-band gs-store-cta-band"><div class="wrap">' . $html . '</div></div>' : $html;
  }

  public static function prorationHtml(bool $enabled): string {
    return $enabled ? '<p class="gs-store__note gs-proration-note" role="note">' . self::e(self::PRORATION) . '</p>' : '';
  }

  /**
   * Classroom card or detail body. Never links to checkout.
   *
   * @param array{login: string, detail?: string, map?: string, map_label?: string, account?: string} $urls
   */
  public static function classroomHtml(bool $owned, array $urls, bool $detail = FALSE): string {
    $title = self::e(self::CLASSROOM_TITLE);
    if (!$detail && !empty($urls['detail'])) {
      $title = '<a href="' . self::e($urls['detail']) . '">' . $title . '</a>';
    }
    $html = '<article class="gs-store__card gs-store__card--free" id="store-classroom"><h2>' . $title . '</h2>'
      . '<p class="gs-store__blurb">' . self::e($detail ? self::CLASSROOM_DETAIL : self::CLASSROOM_BLURB) . '</p>';
    if (!$owned) {
      return $html . '<p><a class="gs-store__signin" href="' . self::e($urls['login']) . '">' . self::e(self::CLASSROOM_CTA) . '</a></p></article>';
    }
    $links = [];
    if (!empty($urls['map']) && !empty($urls['map_label'])) {
      $links[] = '<a href="' . self::e($urls['map']) . '">' . self::e($urls['map_label']) . '</a>';
    }
    $links[] = '<a href="' . self::e($urls['account'] ?? '/account') . '">Your account</a>';
    return $html . '<p class="gs-store__owned" role="status">' . self::e(self::CLASSROOM_UNLOCKED) . '</p><p>' . implode(' · ', $links) . '</p></article>';
  }

}
