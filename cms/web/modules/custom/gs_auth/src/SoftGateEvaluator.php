<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Site\Settings;
use Drupal\gs_billing\Billing;

/**
 * Server-side evaluator and signed-cookie helper for wiki map-link soft gating.
 *
 * Reuses gs_auth Entitlements, Packages, and gs_layer.field_min_tier, and adds
 * Drupal-configured per-role / per-account layer rules plus a dismissible
 * donate/sign-up modal policy. No client-side flags are trusted for access.
 */
final class SoftGateEvaluator {

  public const CONFIG_NAME = 'gs_auth.soft_gate';
  public const COOKIE = 'gs_sg';
  public const COOKIE_TTL = 300;

  /**
   * Exact allowlist of the 9 Global Status domains.
   */
  public const ALL_DOMAINS = [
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

  public const DEFAULTS = [
    'enabled' => TRUE,
    'delay_seconds' => 3,
    'cooldown_hours' => 24,
    'heading' => 'Keep exploring — support Global Status',
    'body' => 'The globe is free and open. Sign up for a free account to unlock more features, or support the project to keep the live feeds running.',
    'donate_label' => 'Donate',
    'donate_url' => '',
    'signup_label' => 'Sign up free',
    'signup_url' => '/user/register',
    'signin_label' => 'Sign in',
    'signin_url' => '/user/login',
    'pricing_label' => 'See plans',
    'pricing_url' => '/pricing',
    'dismiss_label' => 'Keep using map',
    'default_gate_anonymous' => TRUE,
    'gate_all_globe_visits' => FALSE,
    'staging_proxy_all_domains' => TRUE,
    'exempt_roles' => ['gs_member', 'gs_partner', 'administrator'],
    'exempt_uids' => [],
    'exempt_domains' => [],
    'exempt_layers' => [],
    'layer_rules' => [],
  ];

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly EntityTypeManagerInterface $etm,
    private readonly Entitlements $entitlements,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Returns merged soft-gate config with safe defaults.
   */
  public function configData(): array {
    $raw = $this->configFactory->get(self::CONFIG_NAME)->getRawData();
    $cfg = is_array($raw) ? array_replace(self::DEFAULTS, $raw) : self::DEFAULTS;
    $cfg['delay_seconds'] = max(0, min(120, (int) ($cfg['delay_seconds'] ?? 3)));
    $cfg['cooldown_hours'] = max(0, min(720, (int) ($cfg['cooldown_hours'] ?? 24)));
    return $cfg;
  }

  /**
   * Strictly validates and normalizes a redirect target for /go/wiki & /go/map.
   *
   * Allows ONLY relative map URLs or https://<one-of-9-domains>/[map].
   * The nine live domains serve the same Cesium app at /globe, /app, and
   * /index.html; those paths are accepted and normalized to /globe.
   * www. is stripped only when the apex host is on the allowlist.
   * Returns NULL on any invalid, external, or unsafe input (prevents open redirects).
   *
   * @return array{url: string, domain: string, query: string, is_relative: bool}|null
   */
  public static function validateTargetUrl(string $raw, bool $allowAltMapPaths = TRUE): ?array {
    $raw = trim($raw);
    if ($raw === '' || strlen($raw) > 2048) {
      return NULL;
    }
    if (str_contains($raw, "\\") || preg_match('/[\x00-\x1f\x7f]/', $raw)) {
      return NULL;
    }
    // Block protocol-relative URLs (//evil.example).
    if (str_starts_with($raw, '//')) {
      return NULL;
    }

    $fragment = '';
    $hashPos = strpos($raw, '#');
    if ($hashPos !== FALSE) {
      $fragment = substr($raw, $hashPos);
      $raw = substr($raw, 0, $hashPos);
      if (preg_match('/[^A-Za-z0-9\-._~%!$&\x27()*+,;=:@\/?]/', substr($fragment, 1))) {
        return NULL;
      }
    }

    $query = '';
    $qPos = strpos($raw, '?');
    if ($qPos !== FALSE) {
      $query = substr($raw, $qPos + 1);
      $pathPart = substr($raw, 0, $qPos);
    }
    else {
      $pathPart = $raw;
    }

    if (str_contains($pathPart, '..')) {
      return NULL;
    }

    // Live domains and staging all serve the globe at these paths.
    $mapPath = $allowAltMapPaths ? '#^/(?:globe/?|app/?|index\.html)$#i' : '#^/globe/?$#i';

    if (preg_match($mapPath, $pathPart)) {
      return [
        'url' => '/globe' . ($query !== '' ? '?' . $query : '') . $fragment,
        'domain' => 'globalstatus.app',
        'query' => $query,
        'is_relative' => TRUE,
      ];
    }

    $extRe = $allowAltMapPaths ? '#^https://((?:www\.)?[a-z0-9][a-z0-9\-]*\.app)(?:/(?:globe/?|app/?|index\.html)?)?$#i' : '#^https://((?:www\.)?[a-z0-9][a-z0-9\-]*\.app)(?:/(?:globe/?)?)?$#i';
    if (!preg_match($extRe, $pathPart, $m)) {
      return NULL;
    }
    $domain = strtolower($m[1]);
    if (str_starts_with($domain, 'www.')) {
      $domain = substr($domain, 4);
    }
    if (!in_array($domain, self::ALL_DOMAINS, TRUE)) {
      return NULL;
    }
    $normalized = 'https://' . $domain . '/globe' . ($query !== '' ? '?' . $query : '') . $fragment;
    return [
      'url' => $normalized,
      'domain' => $domain,
      'query' => $query,
      'is_relative' => FALSE,
    ];
  }

  /**
   * Ensures splash=0&welcome=0 are present on a query string without duplicating.
   */
  public static function withDirectQueryParams(string $query): string {
    $parts = [];
    $hasSplash = FALSE;
    $hasWelcome = FALSE;
    if ($query !== '') {
      foreach (explode('&', $query) as $pair) {
        if ($pair === '') {
          continue;
        }
        $eq = strpos($pair, '=');
        $k = strtolower($eq === FALSE ? $pair : substr($pair, 0, $eq));
        $v = $eq === FALSE ? '' : substr($pair, $eq + 1);
        if ($k === 'splash') {
          if ($hasSplash) {
            continue;
          }
          $hasSplash = TRUE;
          $parts[] = $v === '' ? 'splash=0' : $pair;
          continue;
        }
        if ($k === 'welcome') {
          if ($hasWelcome) {
            continue;
          }
          $hasWelcome = TRUE;
          $parts[] = $v === '' ? 'welcome=0' : $pair;
          continue;
        }
        $parts[] = $pair;
      }
    }
    if (!$hasSplash) {
      $parts[] = 'splash=0';
    }
    if (!$hasWelcome) {
      $parts[] = 'welcome=0';
    }
    return implode('&', $parts);
  }

  /**
   * Extracts normalized layer keys from a globe query string.
   *
   * @return string[]
   */
  public static function extractLayersFromQuery(string $query): array {
    if ($query === '') {
      return [];
    }
    parse_str($query, $params);
    $found = [];
    if (!empty($params['on']) && is_string($params['on'])) {
      foreach (explode(',', $params['on']) as $item) {
        $item = trim($item);
        if ($item === '') {
          continue;
        }
        $clean = preg_replace('/^[xcf]:/i', '', $item);
        if ($clean !== NULL && preg_match('/^[a-z0-9][a-z0-9_\-]{0,80}$/i', $clean)) {
          $found[$clean] = $clean;
        }
      }
    }
    if (!empty($params['sim']) && is_string($params['sim'])) {
      $sim = trim($params['sim']);
      if (preg_match('/^[a-z0-9_\-]{1,40}$/i', $sim)) {
        $found['simulator-' . $sim] = 'simulator-' . $sim;
        $found[$sim] = $sim;
      }
    }
    if (!empty($params['sdr']) && is_string($params['sdr'])) {
      foreach (explode(',', $params['sdr']) as $item) {
        $item = trim($item);
        if (preg_match('/^[a-z0-9_\-]{1,40}$/i', $item)) {
          $found['sdr-' . $item] = 'sdr-' . $item;
          $found[$item] = $item;
        }
      }
    }
    return array_values($found);
  }

  /**
   * Validates a configurable CTA URL (empty, relative path, or https URL only).
   */
  public static function safeCtaUrl(string $raw): string {
    $raw = trim($raw);
    if ($raw === '' || str_contains($raw, "\\") || preg_match('/[\x00-\x1f\x7f]/', $raw)) {
      return '';
    }
    if (str_starts_with($raw, '/') && !str_starts_with($raw, '//')) {
      return $raw;
    }
    if (preg_match('#^https://[^\s/@]+(?:/[^\s]*)?$#i', $raw)) {
      return $raw;
    }
    return '';
  }

  /**
   * Appends destination=/globe... to relative Drupal auth links.
   */
  public static function withDestination(string $url, string $dest): string {
    if ($url === '' || !str_starts_with($url, '/')) {
      return $url;
    }
    if (str_contains($url, 'destination=')) {
      return $url;
    }
    $sep = str_contains($url, '?') ? '&' : '?';
    return $url . $sep . 'destination=' . rawurlencode($dest);
  }

  /**
   * Checks whether a layer key matches a pattern (exact or trailing * prefix).
   */
  public static function matchesPattern(string $pattern, string $value): bool {
    $pattern = trim($pattern);
    if ($pattern === '' || $value === '') {
      return FALSE;
    }
    if ($pattern === $value) {
      return TRUE;
    }
    if (str_ends_with($pattern, '*')) {
      $prefix = substr($pattern, 0, -1);
      return $prefix !== '' && str_starts_with($value, $prefix);
    }
    return FALSE;
  }

  /**
   * Signs the short-lived HttpOnly gs_sg context cookie.
   */
  public function signCookie(array $context): string {
    $now = $this->time->getCurrentTime();
    $payload = [
      'v' => 1,
      'src' => (string) ($context['src'] ?? 'wiki'),
      'slug' => substr((string) ($context['slug'] ?? ''), 0, 160),
      'domain' => substr((string) ($context['domain'] ?? 'globalstatus.app'), 0, 80),
      'layers' => array_slice(array_values(array_unique(array_filter(array_map('strval', (array) ($context['layers'] ?? []))))), 0, 20),
      'dest' => substr((string) ($context['dest'] ?? '/globe'), 0, 500),
      'iat' => $now,
      'exp' => $now + self::COOKIE_TTL,
    ];
    $b64 = KeyStore::b64((string) json_encode($payload, JSON_UNESCAPED_SLASHES));
    $sig = KeyStore::b64(hash_hmac('sha256', $b64, $this->cookieSecret(), TRUE));
    return $b64 . '.' . $sig;
  }

  /**
   * Verifies and decodes a gs_sg cookie value, or returns NULL if invalid/expired.
   */
  public function verifyCookie(string $raw): ?array {
    $parts = explode('.', $raw);
    if (count($parts) !== 2) {
      return NULL;
    }
    [$b64, $sig] = $parts;
    $expected = KeyStore::b64(hash_hmac('sha256', $b64, $this->cookieSecret(), TRUE));
    if (!hash_equals($expected, $sig)) {
      return NULL;
    }
    $decoded = base64_decode(strtr($b64, '-_', '+/'), TRUE);
    if ($decoded === FALSE) {
      return NULL;
    }
    $data = json_decode($decoded, TRUE);
    if (!is_array($data) || (int) ($data['v'] ?? 0) !== 1 || (int) ($data['exp'] ?? 0) < $this->time->getCurrentTime()) {
      return NULL;
    }
    return $data;
  }

  private function cookieSecret(): string {
    $salt = Settings::getHashSalt();
    return hash('sha256', $salt . '|gs_soft_gate_v1');
  }

  /**
   * Evaluates whether the soft-gate modal should show for an account & context.
   *
   * @param array $context
   *   Keys: src ('wiki'|'direct'), slug, domain, layers (string[]), dest.
   */
  public function evaluate(AccountInterface $account, array $context): array {
    $cfg = $this->configData();
    $src = (string) ($context['src'] ?? 'direct');
    $slug = (string) ($context['slug'] ?? '');
    $domain = strtolower((string) ($context['domain'] ?? 'globalstatus.app'));
    $layers = array_values(array_unique(array_filter(array_map('strval', (array) ($context['layers'] ?? [])))));
    $dest = (string) ($context['dest'] ?? '/globe');
    if (!str_starts_with($dest, '/globe')) {
      $dest = '/globe';
    }

    $roles = $account->getRoles();
    $uid = (int) $account->id();
    $isAdmin = in_array('administrator', $roles, TRUE);

    // An empty Donate URL hides the button. A configured /donate stays.
    $donateUrl = self::safeCtaUrl((string) ($cfg['donate_url'] ?? ''));
    $signupUrl = self::withDestination(self::safeCtaUrl((string) ($cfg['signup_url'] ?? '/user/register')), $dest);
    $signinUrl = self::withDestination(self::safeCtaUrl((string) ($cfg['signin_url'] ?? '/user/login')), $dest);
    $pricingUrl = self::safeCtaUrl((string) ($cfg['pricing_url'] ?? '/pricing'));

    $base = [
      'show' => FALSE,
      'reason' => 'open',
      'src' => $src,
      'slug' => $slug,
      'domain' => $domain,
      'layers' => $layers,
      'delay_seconds' => (int) $cfg['delay_seconds'],
      'cooldown_hours' => (int) $cfg['cooldown_hours'],
      'heading' => (string) $cfg['heading'],
      'body' => (string) $cfg['body'],
      'donate_label' => (string) $cfg['donate_label'],
      'donate_url' => $donateUrl,
      'signup_label' => (string) $cfg['signup_label'],
      'signup_url' => $signupUrl,
      'signin_label' => (string) $cfg['signin_label'],
      'signin_url' => $signinUrl,
      'pricing_label' => (string) $cfg['pricing_label'],
      'pricing_url' => $pricingUrl,
      'dismiss_label' => (string) $cfg['dismiss_label'],
      'signed_in' => $account->isAuthenticated(),
      'dismiss_key' => $slug !== '' ? ('wiki:' . $slug) : ('domain:' . $domain),
    ];

    if (empty($cfg['enabled'])) {
      $base['reason'] = 'disabled';
      return $base;
    }

    if ($src !== 'wiki' && empty($cfg['gate_all_globe_visits'])) {
      $base['reason'] = 'not_wiki_link';
      return $base;
    }

    $exemptDomains = array_map('strtolower', (array) ($cfg['exempt_domains'] ?? []));
    if (in_array($domain, $exemptDomains, TRUE)) {
      $base['reason'] = 'exempt_domain';
      return $base;
    }

    $exemptUids = array_map('intval', (array) ($cfg['exempt_uids'] ?? []));
    if ($uid > 0 && in_array($uid, $exemptUids, TRUE)) {
      $base['reason'] = 'exempt_account';
      return $base;
    }

    // Check explicit per-layer role / account rules first (so a deny rule like
    // a noglobe-only user overrides general exempt_roles except administrator).
    $rules = is_array($cfg['layer_rules'] ?? NULL) ? $cfg['layer_rules'] : [];
    $targets = $layers;
    if ($domain !== '') {
      $targets[] = 'domain:' . $domain;
    }
    $ruleOpened = FALSE;
    $ruleMatched = FALSE;
    $ruleNote = '';
    foreach ($rules as $rule) {
      if (!is_array($rule)) {
        continue;
      }
      $pat = trim((string) ($rule['pattern'] ?? ''));
      if ($pat === '') {
        continue;
      }
      $hit = FALSE;
      foreach ($targets as $t) {
        if (self::matchesPattern($pat, $t)) {
          $hit = TRUE;
          break;
        }
      }
      if (!$hit) {
        continue;
      }
      $ruleMatched = TRUE;
      if (!empty($rule['note'])) {
        $ruleNote = (string) $rule['note'];
      }
      $deniedRoles = array_map('strval', (array) ($rule['denied_roles'] ?? []));
      $deniedUids = array_map('intval', (array) ($rule['denied_uids'] ?? []));
      $allowedRoles = array_map('strval', (array) ($rule['allowed_roles'] ?? []));
      $allowedUids = array_map('intval', (array) ($rule['allowed_uids'] ?? []));
      $mode = (string) ($rule['mode'] ?? 'soft_gate');

      if (!$isAdmin && (($uid > 0 && in_array($uid, $deniedUids, TRUE)) || array_intersect($roles, $deniedRoles))) {
        $base['show'] = TRUE;
        $base['reason'] = 'layer_denied';
        if ($ruleNote !== '') {
          $base['body'] = $ruleNote;
        }
        return $base;
      }

      if ($mode === 'open') {
        $ruleOpened = TRUE;
        continue;
      }

      if ($isAdmin || ($uid > 0 && in_array($uid, $allowedUids, TRUE)) || array_intersect($roles, $allowedRoles)) {
        $ruleOpened = TRUE;
        continue;
      }

      if ($mode === 'restrict') {
        $base['show'] = TRUE;
        $base['reason'] = 'layer_restricted';
        if ($ruleNote !== '') {
          $base['body'] = $ruleNote;
        }
        return $base;
      }

      // mode === 'soft_gate': non-allowed visitor gets the dismissible prompt.
      $base['show'] = TRUE;
      $base['reason'] = 'layer_rule';
      if ($ruleNote !== '') {
        $base['body'] = $ruleNote;
      }
      return $base;
    }

    // Check global exempt layers (only if all referenced layers are exempt).
    $exemptLayers = array_map('strval', (array) ($cfg['exempt_layers'] ?? []));
    if ($layers && $exemptLayers) {
      $allExempt = TRUE;
      foreach ($layers as $l) {
        $isEx = FALSE;
        foreach ($exemptLayers as $pat) {
          if (self::matchesPattern($pat, $l)) {
            $isEx = TRUE;
            break;
          }
        }
        if (!$isEx) {
          $allExempt = FALSE;
          break;
        }
      }
      if ($allExempt) {
        $base['reason'] = 'exempt_layer';
        return $base;
      }
    }

    // Check global exempt roles.
    $exemptRoles = array_map('strval', (array) ($cfg['exempt_roles'] ?? ['gs_member', 'gs_partner', 'administrator']));
    if (array_intersect($roles, $exemptRoles)) {
      $base['reason'] = 'exempt_role';
      return $base;
    }

    // Check gs_layer.field_min_tier for referenced layers.
    $requiredTier = $this->highestRequiredTier($layers);
    if ($requiredTier !== '' && !$this->accountMeetsTier($account, $requiredTier)) {
      $base['show'] = TRUE;
      $base['reason'] = 'layer_tier_required';
      $base['required_tier'] = $requiredTier;
      return $base;
    }

    // Check existing gs_auth Packages gating (do not alter hard gating!).
    if ($layers) {
      $owned = $this->entitlements->packages($account);
      $missing = [];
      foreach ($layers as $l) {
        foreach (Packages::packagesFor($l) as $pk) {
          if (!in_array($pk, $owned, TRUE)) {
            $missing[$pk] = $pk;
          }
        }
      }
      if ($missing && Packages::gatingEnforced()) {
        $base['show'] = TRUE;
        $base['reason'] = 'package_required';
        $base['packages'] = array_values($missing);
        return $base;
      }
    }

    if ($ruleMatched && $ruleOpened) {
      $base['reason'] = 'layer_allowed';
      return $base;
    }

    if ($account->isAuthenticated()) {
      $base['reason'] = 'authenticated_allowed';
      return $base;
    }

    if (!empty($cfg['default_gate_anonymous'])) {
      $base['show'] = TRUE;
      $base['reason'] = 'anonymous_wiki_visit';
      return $base;
    }

    $base['reason'] = 'open';
    return $base;
  }

  /**
   * Finds the highest field_min_tier among matching gs_layer nodes.
   */
  public function highestRequiredTier(array $layerKeys): string {
    if (!$layerKeys) {
      return '';
    }
    $order = ['' => 0, 'free' => 0, 'trial' => 1, 'member' => 2, 'partner' => 3];
    $best = '';
    try {
      $storage = $this->etm->getStorage('node');
      $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer');
      $or = $q->orConditionGroup()
        ->condition('field_machine_name', $layerKeys, 'IN')
        ->condition('field_legacy_key', $layerKeys, 'IN');
      $ids = $q->condition($or)->execute();
      if (!$ids) {
        return '';
      }
      foreach ($storage->loadMultiple($ids) as $node) {
        $term = $node->hasField('field_min_tier') ? $node->get('field_min_tier')->entity : NULL;
        $machine = '';
        if ($term) {
          $machine = strtolower(trim((string) ($term->hasField('field_machine_name') ? $term->get('field_machine_name')->value : $term->label())));
        }
        if (($order[$machine] ?? 0) > ($order[$best] ?? 0)) {
          $best = $machine;
        }
      }
    }
    catch (\Throwable) {
      return '';
    }
    return $best;
  }

  /**
   * Checks whether an account satisfies a gs_layer field_min_tier machine name.
   */
  public function accountMeetsTier(AccountInterface $account, string $tier): bool {
    if ($tier === '' || $tier === 'free') {
      return TRUE;
    }
    if ($account->isAnonymous()) {
      return FALSE;
    }
    $roles = $account->getRoles();
    if (in_array('administrator', $roles, TRUE)) {
      return TRUE;
    }
    if ($tier === 'trial') {
      return TRUE;
    }
    if ($tier === 'partner') {
      return in_array('gs_partner', $roles, TRUE);
    }
    if ($tier === 'member') {
      if (array_intersect($roles, ['gs_member', 'gs_partner'])) {
        return TRUE;
      }
      try {
        $ids = $this->etm->getStorage('node')->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'gs_subscription')
          ->condition('field_account', $account->id())
          ->condition('field_sub_status', Billing::LIVE, 'IN')
          ->range(0, 1)
          ->execute();
        return !empty($ids);
      }
      catch (\Throwable) {
        return FALSE;
      }
    }
    return FALSE;
  }

}
