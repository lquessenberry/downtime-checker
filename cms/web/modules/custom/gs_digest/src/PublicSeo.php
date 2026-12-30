<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

/**
 * Public wiki/news indexing, canonicals, and robots policy.
 *
 * Live indexing stays off until GS_PUBLIC_INDEX=1. Staging hosts, login,
 * and staff/operations pages stay noindex either way.
 */
final class PublicSeo {

  public static function indexingEnabled(): bool {
    return getenv('GS_PUBLIC_INDEX') === '1';
  }

  public static function robots(string $host, bool $private = FALSE): string {
    if ($private || !self::indexingEnabled() || DomainRegistry::isStagingControlHost($host)) {
      return 'noindex';
    }
    return DomainRegistry::domainFromHost($host) ? 'index, follow' : 'noindex';
  }

  /**
   * @param array<string, mixed> $page
   */
  public static function wikiOwner(array $page): string {
    if (($page['space'] ?? '') === 'pyrateradio') {
      return 'globalstatus.app';
    }
    $domains = array_values(array_filter(array_map('strval', $page['domains'] ?? [])));
    if (count($domains) === 1 && DomainRegistry::isValidDomain($domains[0])) {
      return $domains[0];
    }
    if (in_array('globalstatus.app', $domains, TRUE)) {
      return 'globalstatus.app';
    }
    return $domains[0] ?? 'globalstatus.app';
  }

  /**
   * @param array<string, mixed> $page
   */
  public static function wikiCanonical(array $page): string {
    $slug = rawurlencode((string) ($page['slug'] ?? ''));
    return 'https://' . self::wikiOwner($page) . '/wiki/' . $slug;
  }

  public static function newsCanonical(string $domain, string $date = ''): string {
    $domain = DomainRegistry::isValidDomain($domain) ? $domain : 'globalstatus.app';
    if ($date !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
      return 'https://' . $domain . '/news/' . $domain . '/' . $date;
    }
    return 'https://' . $domain . '/news';
  }

  public static function description(string $text, string $fallback): string {
    $clean = trim(preg_replace('/\s+/', ' ', strip_tags($text)) ?? '');
    if ($clean === '') {
      $clean = $fallback;
    }
    if (mb_strlen($clean) > 155) {
      $clean = rtrim(mb_substr($clean, 0, 154)) . '…';
    }
    return $clean;
  }

}
