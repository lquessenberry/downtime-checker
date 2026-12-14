<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * robots.txt parser: groups by user agent, longest match wins, Allow wins ties,
 * supports * and $ and Crawl-delay (RFC 9309 plus the common extension).
 */
final class RobotsTxt {

  /** @var array<string, array{rules: list<array{0: bool, 1: string}>, delay: ?float}> */
  private array $groups = [];

  /** @var list<string> */
  public array $sitemaps = [];

  public function __construct(string $body) {
    $agents = [];
    $inRules = FALSE;
    foreach (preg_split('/\r\n|\r|\n/', $body) ?: [] as $line) {
      $line = trim(preg_replace('/#.*/', '', $line) ?? '');
      if ($line === '' || !str_contains($line, ':')) {
        continue;
      }
      [$k, $v] = array_map('trim', explode(':', $line, 2));
      $k = mb_strtolower($k);
      if ($k === 'user-agent') {
        if ($inRules) {
          $agents = [];
          $inRules = FALSE;
        }
        $agents[] = mb_strtolower($v);
        $this->groups[mb_strtolower($v)] ??= ['rules' => [], 'delay' => NULL];
      }
      elseif ($k === 'allow' || $k === 'disallow') {
        $inRules = TRUE;
        foreach ($agents as $a) {
          if ($v !== '' || $k === 'allow') {
            $this->groups[$a]['rules'][] = [$k === 'allow', $v];
          }
        }
      }
      elseif ($k === 'crawl-delay') {
        $inRules = TRUE;
        foreach ($agents as $a) {
          $this->groups[$a]['delay'] = (float) $v;
        }
      }
      elseif ($k === 'sitemap') {
        $this->sitemaps[] = $v;
      }
    }
  }

  private function group(string $ua): ?array {
    $ua = mb_strtolower($ua);
    $best = NULL;
    $bestLen = -1;
    foreach ($this->groups as $name => $g) {
      if ($name !== '*' && str_contains($ua, $name) && strlen($name) > $bestLen) {
        $best = $g;
        $bestLen = strlen($name);
      }
    }
    return $best ?? ($this->groups['*'] ?? NULL);
  }

  public function allowed(string $ua, string $path): bool {
    $g = $this->group($ua);
    if (!$g) {
      return TRUE;
    }
    $path = $path === '' ? '/' : $path;
    $verdict = TRUE;
    $len = -1;
    foreach ($g['rules'] as [$allow, $pattern]) {
      if ($pattern === '') {
        continue;
      }
      $re = '#^' . str_replace(['\*', '\$'], ['.*', '$'], preg_quote($pattern, '#')) . '#';
      if (preg_match($re, $path) && (strlen($pattern) > $len || (strlen($pattern) === $len && $allow))) {
        $verdict = $allow;
        $len = strlen($pattern);
      }
    }
    return $verdict;
  }

  public function crawlDelay(string $ua): ?float {
    return $this->group($ua)['delay'] ?? NULL;
  }

}
