<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\gs_funnel\Lead\LeadValidator;
use Drupal\gs_funnel\Persona\PersonaCatalog;

/**
 * Lead capture: validate, rate-limit, store once per email, sync the CRM.
 * Never sends mail itself.
 */
final class LeadService {

  /** Attempts per client (hashed IP) per hour, and per address per hour. */
  public const LIMIT_CLIENT = 6;

  public const LIMIT_EMAIL = 3;

  public const WINDOW = 3600;

  public function __construct(
    private readonly LeadRepositoryInterface $repo,
    private readonly CrmBridge $crm,
    private readonly RateLimiterInterface $limiter,
    private readonly PersonaCatalog $personas,
  ) {}

  /**
   * @param array<string, mixed> $input
   *   Raw submitted values.
   * @param string $clientId
   *   A salted hash of the client address. Never the address itself.
   *
   * @return array{http: int, body: array<string, mixed>, lead_id: int|null}
   *   lead_id is set only for a brand-new lead, so the caller can send the
   *   first email right away.
   */
  public function capture(array $input, string $clientId, int $now): array {
    $v = LeadValidator::validate($input, $this->personas->slugs());
    if ($v['bot']) {
      // Honeypot: look like a success, store nothing.
      $this->limiter->hit('gs_funnel.client', $clientId, self::WINDOW);
      return ['http' => 200, 'body' => ['ok' => TRUE], 'lead_id' => NULL];
    }
    if (!$this->limiter->allowed('gs_funnel.client', $clientId, self::LIMIT_CLIENT, self::WINDOW)) {
      return ['http' => 429, 'body' => ['ok' => FALSE, 'error' => 'flood'], 'lead_id' => NULL];
    }
    $this->limiter->hit('gs_funnel.client', $clientId, self::WINDOW);
    if (!$v['ok']) {
      return ['http' => in_array('email', $v['errors'], TRUE) ? 400 : 422, 'body' => ['ok' => FALSE, 'error' => $v['errors'][0]], 'lead_id' => NULL];
    }
    $lead = $v['lead'];
    $emailId = hash('sha256', $lead['email']);
    if (!$this->limiter->allowed('gs_funnel.email', $emailId, self::LIMIT_EMAIL, self::WINDOW)) {
      return ['http' => 429, 'body' => ['ok' => FALSE, 'error' => 'flood'], 'lead_id' => NULL];
    }
    $this->limiter->hit('gs_funnel.email', $emailId, self::WINDOW);

    // One row per address. A repeat sign-up gets the same answer as a new one
    // (no way to probe who is on the list) and does not restart the sequence.
    $list = (string) ($lead['list'] ?? 'globalstatus');
    if ($this->repo->findByEmailAndList($lead['email'], $list) !== NULL) {
      return ['http' => 200, 'body' => ['ok' => TRUE], 'lead_id' => NULL];
    }
    $nid = $this->crm->recordLead($lead, $now);
    $suppressed = $nid !== NULL && $this->crm->isUnsubscribed($nid, $list);
    $id = $this->repo->insert([
      'email' => $lead['email'],
      'persona_slug' => $lead['persona_slug'],
      'list' => $list,
      'source_path' => $lead['source_path'],
      'utm_source' => $lead['utm_source'],
      'utm_medium' => $lead['utm_medium'],
      'utm_campaign' => $lead['utm_campaign'],
      'consented_at' => $now,
      'created' => $now,
      'welcome_step' => 0,
      'next_send_at' => ($suppressed || $list === 'quietearth') ? NULL : $now,
      'attempts' => 0,
      'dry_run_step' => 0,
      'crm_nid' => $nid,
      'timezone' => (string) ($lead['timezone'] ?? 'America/Chicago'),
      'status' => $suppressed ? 'suppressed' : 'active',
    ]);
    return ['http' => 200, 'body' => ['ok' => TRUE], 'lead_id' => $suppressed ? NULL : $id];
  }

}
