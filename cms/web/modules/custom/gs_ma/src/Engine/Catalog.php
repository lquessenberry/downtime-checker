<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * Nine domains, two email lists, default segments, forms, landing pages and
 * campaign graphs. QuietEarth is the only domain on the quietearth list.
 */
final class Catalog {

  public const LIST_GS = 'globalstatus';

  public const LIST_QE = 'quietearth';

  public const DOMAINS = [
    'globalstatus.app',
    'noglobe.app',
    'quietearth.app',
    'sdr-mesh.app',
    'globalsims.app',
    'globalhistory.app',
    'globalbiblehistory.app',
    'globalwarhistory.app',
    'globalbigfootsightings.app',
  ];

  public static function listForDomain(string $domain): string {
    return strtolower($domain) === 'quietearth.app' ? self::LIST_QE : self::LIST_GS;
  }

  public static function slug(string $domain): string {
    return str_replace('.', '-', strtolower($domain));
  }

  /**
   * @return list<array<string, mixed>>
   */
  public static function segments(): array {
    $out = [
      ['id' => 'list-globalstatus', 'label' => 'Global Status list', 'list' => self::LIST_GS, 'filters' => ['list' => self::LIST_GS, 'consent' => 1, 'unsubscribed' => 0]],
      ['id' => 'list-quietearth', 'label' => 'QuietEarth list', 'list' => self::LIST_QE, 'filters' => ['list' => self::LIST_QE, 'consent' => 1, 'unsubscribed' => 0]],
      ['id' => 'mql-globalstatus', 'label' => 'Global Status MQL', 'list' => self::LIST_GS, 'filters' => ['list' => self::LIST_GS, 'min_score' => 30]],
      ['id' => 'mql-quietearth', 'label' => 'QuietEarth MQL', 'list' => self::LIST_QE, 'filters' => ['list' => self::LIST_QE, 'min_score' => 30]],
      ['id' => 'quiet-globalstatus', 'label' => 'Global Status quiet 14d', 'list' => self::LIST_GS, 'filters' => ['list' => self::LIST_GS, 'quiet_days' => 14, 'consent' => 1]],
      ['id' => 'quiet-quietearth', 'label' => 'QuietEarth quiet 14d', 'list' => self::LIST_QE, 'filters' => ['list' => self::LIST_QE, 'quiet_days' => 14, 'consent' => 1]],
    ];
    foreach (self::DOMAINS as $domain) {
      $list = self::listForDomain($domain);
      $slug = self::slug($domain);
      $out[] = ['id' => 'domain-' . $slug, 'label' => $domain, 'list' => $list, 'filters' => ['list' => $list, 'domain' => $domain, 'consent' => 1]];
    }
    return $out;
  }

  /**
   * @return list<array<string, mixed>>
   */
  public static function forms(): array {
    $copy = Copy::domains();
    $out = [];
    foreach (self::DOMAINS as $domain) {
      $c = $copy[$domain];
      $list = self::listForDomain($domain);
      $out[] = [
        'id' => 'signup-' . self::slug($domain),
        'domain' => $domain,
        'list' => $list,
        'headline' => $c['headline'],
        'cta' => $c['cta'],
        'consent_text' => $list === self::LIST_QE
          ? 'Email me QuietEarth dispatches. I can unsubscribe any time.'
          : Copy::consentExisting(),
      ];
    }
    return $out;
  }

  /**
   * @return list<array<string, mixed>>
   */
  public static function pages(): array {
    $copy = Copy::domains();
    $out = [];
    foreach (self::DOMAINS as $domain) {
      $c = $copy[$domain];
      $slug = self::slug($domain);
      $title = $c['headline'];
      if (strlen($title) > 60) {
        $title = substr($title, 0, 60);
      }
      $desc = $c['headline'] . '. ' . $c['benefit'] . '.';
      if (strlen($desc) > 155) {
        $desc = substr($desc, 0, 155);
      }
      $out[] = [
        'slug' => $slug,
        'domain' => $domain,
        'list' => self::listForDomain($domain),
        'headline' => $c['headline'],
        'cta' => $c['cta'],
        'seo_title' => $title,
        'seo_description' => $desc,
      ];
    }
    return $out;
  }

  /**
   * Default campaigns: welcome (A/B), daily digest, conversion, retention,
   * win-back. One set per domain, scoped to that domain's list.
   *
   * @return list<array<string, mixed>>
   */
  public static function campaigns(): array {
    $out = [];
    foreach (self::DOMAINS as $domain) {
      $slug = self::slug($domain);
      $list = self::listForDomain($domain);
      $out[] = [
        'id' => 'welcome-' . $slug,
        'label' => $domain . ' welcome',
        'list' => $list,
        'domain' => $domain,
        'graph' => [
          'trigger' => ['type' => 'signup', 'domain' => $domain],
          'start' => 'ab',
          'steps' => [
            'ab' => ['type' => 'action', 'action' => 'email', 'template' => 'welcome', 'ab' => ['a', 'b'], 'next' => 'wait2'],
            'wait2' => ['type' => 'delay', 'hours' => 48, 'next' => 'opened'],
            'opened' => ['type' => 'decision', 'if' => ['opened_step' => 'ab'], 'yes' => 'nurture', 'no' => 'remind'],
            'nurture' => ['type' => 'action', 'action' => 'email', 'template' => 'nurture', 'next' => 'wait5'],
            'remind' => ['type' => 'action', 'action' => 'email', 'template' => 'nurture', 'next' => 'wait5'],
            'wait5' => ['type' => 'delay', 'hours' => 120, 'next' => 'score'],
            'score' => ['type' => 'decision', 'if' => ['min_score' => 15], 'yes' => 'convert', 'no' => 'end'],
            'convert' => ['type' => 'action', 'action' => 'email', 'template' => 'convert', 'next' => 'end'],
            'end' => ['type' => 'action', 'action' => 'complete'],
          ],
        ],
      ];
      $out[] = [
        'id' => 'digest-' . $slug,
        'label' => $domain . ' daily digest',
        'list' => $list,
        'domain' => $domain,
        'graph' => [
          'trigger' => ['type' => 'segment', 'segment' => 'domain-' . $slug],
          'start' => 'wait0',
          'steps' => [
            'wait0' => ['type' => 'delay', 'hours' => 24, 'next' => 'send'],
            'send' => ['type' => 'action', 'action' => 'email', 'template' => 'digest', 'next' => 'wait'],
            'wait' => ['type' => 'delay', 'hours' => 24, 'next' => 'send'],
          ],
        ],
      ];
      $out[] = [
        'id' => 'retain-' . $slug,
        'label' => $domain . ' retention',
        'list' => $list,
        'domain' => $domain,
        'graph' => [
          'trigger' => ['type' => 'conversion', 'domain' => $domain],
          'start' => 'mail',
          'steps' => [
            'mail' => ['type' => 'action', 'action' => 'email', 'template' => 'retain', 'next' => 'end'],
            'end' => ['type' => 'action', 'action' => 'complete'],
          ],
        ],
      ];
      $out[] = [
        'id' => 'winback-' . $slug,
        'label' => $domain . ' win-back',
        'list' => $list,
        'domain' => $domain,
        'graph' => [
          'trigger' => ['type' => 'segment', 'segment' => $list === self::LIST_QE ? 'quiet-quietearth' : 'quiet-globalstatus', 'domain' => $domain],
          'start' => 'mail',
          'steps' => [
            'mail' => ['type' => 'action', 'action' => 'email', 'template' => 'winback', 'next' => 'end'],
            'end' => ['type' => 'action', 'action' => 'complete'],
          ],
        ],
      ];
    }
    return $out;
  }

}
