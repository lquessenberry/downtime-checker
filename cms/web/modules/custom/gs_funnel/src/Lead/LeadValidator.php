<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Lead;

use Drupal\gs_funnel\Support\Text;

/**
 * Validates and normalizes one lead-capture submission. No Drupal calls, so
 * the dry-run test can exercise it directly.
 */
final class LeadValidator {

  public const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];

  /**
   * @param array<string, mixed> $in
   *   Raw submitted values: email, consent, persona (or persona_slug),
   *   source_path, utm_source, utm_medium, utm_campaign, list (globalstatus
   *   or quietearth), website (honeypot).
   * @param list<string> $knownPersonas
   *   Persona machine names that may be stored.
   *
   * @return array{ok: bool, bot: bool, errors: list<string>, lead: array<string, mixed>}
   */
  public static function validate(array $in, array $knownPersonas): array {
    $errors = [];
    // Honeypot: a filled "website" field is a bot. Stored nothing, told "ok".
    if (trim((string) ($in['website'] ?? '')) !== '') {
      return ['ok' => FALSE, 'bot' => TRUE, 'errors' => [], 'lead' => []];
    }
    $email = self::email((string) ($in['email'] ?? ''));
    if ($email === '') {
      $errors[] = 'email';
    }
    $consent = self::truthy($in['consent'] ?? FALSE) || self::truthy($in['also_consent'] ?? FALSE);
    if (!$consent && empty($in['list_choice'])) {
      $errors[] = 'consent';
    }
    if (!empty($in['list_choice']) && self::requestedLists($in) === []) {
      $errors[] = 'consent';
    }
    $path = self::localPath((string) ($in['source_path'] ?? ''));
    $persona = strtolower(trim((string) ($in['persona_slug'] ?? $in['persona'] ?? '')));
    if ($persona === '' && preg_match('#^/(?:l|demo)/for-([a-z0-9\-]+)$#', $path, $m)) {
      $persona = $m[1];
    }
    if (!in_array($persona, $knownPersonas, TRUE)) {
      $persona = '';
    }
    $lead = [
      'email' => $email,
      'persona_slug' => $persona,
      'source_path' => $path,
      'consent' => $consent,
      'list' => self::listId((string) ($in['list'] ?? $in['list_id'] ?? '')),
      'timezone' => \Drupal\gs_funnel\Mail\QuietHours::timezone((string) ($in['timezone'] ?? '')),
    ] + self::utm($in);
    return ['ok' => $errors === [], 'bot' => FALSE, 'errors' => $errors, 'lead' => $lead];
  }

  /**
   * Lowercased address, or '' when it is not a plain deliverable address.
   */
  public static function email(string $raw): string {
    $e = Text::lower(trim($raw));
    if ($e === '' || Text::len($e) > 254 || preg_match('/[\x00-\x20<>(),;:\\"\[\]]/', $e)) {
      return '';
    }
    return filter_var($e, FILTER_VALIDATE_EMAIL) ? $e : '';
  }

  /**
   * Brand list. Unknown or empty values stay on the Global Status list.
   */
  public static function listId(string $raw): string {
    $v = strtolower(trim($raw));
    return $v === 'quietearth' ? 'quietearth' : 'globalstatus';
  }

  /**
   * Lists the visitor explicitly asked for. Empty means none were chosen.
   *
   * @param array<string, mixed> $in
   * @return list<string>
   */
  public static function requestedLists(array $in): array {
    $out = [];
    $primaryConsent = self::truthy($in['consent'] ?? FALSE);
    if (!empty($in['list_choice'])) {
      if (!empty($in['list_globalstatus'])) {
        $out[] = 'globalstatus';
      }
      if (!empty($in['list_quietearth'])) {
        $out[] = 'quietearth';
      }
      return array_values(array_unique($out));
    }
    if ($primaryConsent && (!empty($in['list_globalstatus']) || (($in['list'] ?? '') === 'globalstatus') || trim((string) ($in['list'] ?? $in['list_id'] ?? '')) === '')) {
      $out[] = (($in['list'] ?? '') === 'quietearth') ? 'quietearth' : 'globalstatus';
    }
    if ($primaryConsent && (($in['list'] ?? '') === 'quietearth') && !in_array('quietearth', $out, TRUE)) {
      $out[] = 'quietearth';
    }
    $also = strtolower(trim((string) ($in['also_list'] ?? '')));
    if (self::truthy($in['also_consent'] ?? FALSE) && in_array($also, ['globalstatus', 'quietearth'], TRUE) && !in_array($also, $out, TRUE)) {
      $out[] = $also;
    }
    return array_values(array_unique($out));
  }

  public static function truthy(mixed $v): bool {
    if (is_bool($v)) {
      return $v;
    }
    return in_array(strtolower(trim((string) $v)), ['1', 'true', 'on', 'yes'], TRUE);
  }

  /**
   * A same-site path (no scheme, host, query or fragment), or ''.
   */
  public static function localPath(string $raw): string {
    $raw = trim($raw);
    $raw = (string) preg_replace('/[?#].*$/s', '', $raw);
    if ($raw === '' || $raw[0] !== '/' || str_starts_with($raw, '//') || strlen($raw) > 255) {
      return '';
    }
    return preg_match('#^/[A-Za-z0-9\-._~/%]*$#', $raw) ? $raw : '';
  }

  /**
   * @param array<string, mixed> $in
   *
   * @return array<string, string>
   */
  public static function utm(array $in): array {
    $out = [];
    foreach (self::UTM_KEYS as $k) {
      $v = Text::lower(trim((string) ($in[$k] ?? '')));
      $v = (string) preg_replace('/[^a-z0-9._\-+ ]/', '', $v);
      $out[$k] = Text::cut($v, 100);
    }
    return $out;
  }

}
