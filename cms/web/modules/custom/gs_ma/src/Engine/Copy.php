<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * Customer-facing strings. Approved lines come from existing funnel/CRM copy
 * or Lee's WOPR responses (2026-12-26). Everything else is pending WOPR review
 * and is listed in cms/docs/MARKETING-AUTOMATION.md.
 */
final class Copy {

  /**
   * WOPR 2026-12-26 headlines and signup CTAs. QuietEarth uses the later
   * clarification headline.
   *
   * @return array<string, array{headline: string, cta: string, benefit: string}>
   */
  public static function domains(): array {
    return [
      'globalstatus.app' => [
        'headline' => 'Track Live Sky, Sea, Grid',
        'benefit' => 'Calm Live Infrastructure Map',
        'cta' => 'Get the daily digest',
      ],
      'noglobe.app' => [
        'headline' => 'Flat Disk Vs. Live Sphere',
        'benefit' => 'Compare Flat And Sphere Views',
        'cta' => 'Get projection notes',
      ],
      'quietearth.app' => [
        'headline' => 'Before the Sirens, After the Crater',
        'benefit' => 'Post-Recovery Earth After Impact',
        'cta' => 'Request QuietEarth Dispatches',
      ],
      'sdr-mesh.app' => [
        'headline' => 'Live RF, Nodes, PyrateRadio Guides',
        'benefit' => 'Spectrum, Nodes, And PyrateRadio Guides',
        'cta' => 'Join the net digest',
      ],
      'globalsims.app' => [
        'headline' => 'Stress-Test Hazards Before Impact',
        'benefit' => 'Replay Hazards Over Real Terrain',
        'cta' => 'Join scenario updates',
      ],
      'globalhistory.app' => [
        'headline' => 'Trace Ruins, Wrecks, Voyages',
        'benefit' => 'Living Atlas Of World Journeys',
        'cta' => 'Read daily history notes',
      ],
      'globalbiblehistory.app' => [
        'headline' => 'Walk Scripture Across Real Terrain',
        'benefit' => 'Scriptural Geography And Timelines',
        'cta' => 'Subscribe to study digests',
      ],
      'globalwarhistory.app' => [
        'headline' => 'Map Campaigns And Shifting Borders',
        'benefit' => 'Campaigns Across Documented Terrain',
        'cta' => 'Get archival updates',
      ],
      'globalbigfootsightings.app' => [
        'headline' => 'Pin Field Reports By Biome',
        'benefit' => 'Mapped Field Reports And Biomes',
        'cta' => 'Follow field dispatches',
      ],
    ];
  }

  public static function unsubscribeConfirm(): string {
    return 'You are unsubscribed. We will not send you marketing email again.';
  }

  public static function consentExisting(): string {
    return 'Email me Global Status updates. I can unsubscribe any time.';
  }

  /**
   * New customer-facing lines that still need WOPR review.
   *
   * @return list<array{id: string, text: string, where: string}>
   */
  public static function pendingWopr(): array {
    return [
      ['id' => 'consent-qe', 'where' => 'QuietEarth signup form', 'text' => 'Email me QuietEarth dispatches. I can unsubscribe any time.'],
      ['id' => 'welcome-subject', 'where' => 'Domain welcome email subject', 'text' => '{{ headline }}'],
      ['id' => 'welcome-body', 'where' => 'Domain welcome email body', 'text' => 'Thanks for asking for updates from {{ domain }}. {{ headline }}. The map stays free and open. {{ cta }}.'],
      ['id' => 'nurture-subject', 'where' => 'Day-2 nurture subject', 'text' => 'A few places to start on {{ domain }}'],
      ['id' => 'nurture-body', 'where' => 'Day-2 nurture body', 'text' => 'Open the wiki, try a guided tour, and keep the globe handy. {{ headline }}.'],
      ['id' => 'digest-subject', 'where' => 'Daily digest subject', 'text' => '{{ domain }} daily notes'],
      ['id' => 'digest-body', 'where' => 'Daily digest body', 'text' => 'Today on {{ domain }}: {{ digest_lines }}'],
      ['id' => 'convert-subject', 'where' => 'Conversion email subject', 'text' => 'Support {{ domain }}'],
      ['id' => 'convert-body', 'where' => 'Conversion email body', 'text' => 'The globe stays free. If you want to support the work, plans are on the pricing page. Private extras show only after you subscribe.'],
      ['id' => 'winback-subject', 'where' => 'Win-back subject', 'text' => 'Still want {{ domain }} notes?'],
      ['id' => 'winback-body', 'where' => 'Win-back body', 'text' => 'You have been quiet for a while. The map is still free and open if you want to come back.'],
      ['id' => 'retain-subject', 'where' => 'Retention subject', 'text' => 'Your {{ domain }} notes'],
      ['id' => 'retain-body', 'where' => 'Retention body', 'text' => 'Here is a short path back to the wiki and the live map.'],
      ['id' => 'ab-welcome-b', 'where' => 'Welcome A/B variant B subject', 'text' => '{{ cta }} — {{ domain }}'],
      ['id' => 'landing-body', 'where' => 'Marketing landing body', 'text' => '{{ benefit }}. Read the wiki, open the map, and ask for the digest if you want the notes by email.'],
      ['id' => 'form-thanks', 'where' => 'Form thank-you', 'text' => 'Thanks. Check your inbox. You can unsubscribe from any email.'],
      ['id' => 'seo-desc', 'where' => 'Landing meta description', 'text' => '{{ headline }}. {{ benefit }}.'],
    ];
  }

  public static function render(string $tpl, array $tokens): string {
    $out = $tpl;
    foreach ($tokens as $k => $v) {
      $out = str_replace('{{ ' . $k . ' }}', (string) $v, $out);
    }
    return $out;
  }

}
