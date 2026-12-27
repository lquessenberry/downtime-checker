<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\gs_crm\Crm;

/**
 * Funnel leads become CRM contacts (with consent and a form touchpoint), so
 * attribution, scoring, unsubscribe and retention all use the existing CRM.
 */
final class DrupalCrmBridge implements CrmBridge {

  public function __construct(
    private readonly Crm $crm,
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  public function recordLead(array $lead, int $now): ?int {
    try {
      $contact = $this->crm->upsertContact((string) $lead['email'], [
        'lifecycle' => 'lead',
        'consent' => TRUE,
        'consent_source' => 'funnel:' . (($lead['list'] ?? 'globalstatus') === 'quietearth' ? 'quietearth:' : '') . (($lead['source_path'] ?? '') !== '' ? $lead['source_path'] : 'unknown'),
      ]);
      $persona = (string) ($lead['persona_slug'] ?? '');
      if ($persona !== '' && $contact->hasField('field_personas')) {
        $p = $this->crm->findOne('gs_persona', 'field_machine_name', $persona);
        if ($p) {
          $contact->set('field_personas', [['target_id' => $p->id()]])->save();
        }
      }
      $this->crm->touch('form', $contact, [
        'utm_source' => (string) ($lead['utm_source'] ?? ''),
        'utm_medium' => (string) ($lead['utm_medium'] ?? ''),
        'utm_campaign' => (string) ($lead['utm_campaign'] ?? ''),
        'utm_content' => (($lead['list'] ?? 'globalstatus') === 'quietearth' ? 'funnel-quietearth' : 'funnel-capture'),
      ], ['path' => (string) ($lead['source_path'] ?? '')]);
      return (int) $contact->id();
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_funnel')->error('CRM sync failed for a lead: @m', ['@m' => $e->getMessage()]);
      return NULL;
    }
  }

  public function isUnsubscribed(int $contactNid): bool {
    $n = $this->etm->getStorage('node')->load($contactNid);
    return !$n || $n->bundle() !== 'gs_contact' || (bool) $n->get('field_unsubscribed')->value;
  }

  public function unsubscribeUrl(int $contactNid, string $email, string $siteUrl): string {
    if ($siteUrl === '') {
      return '';
    }
    return rtrim($siteUrl, '/') . '/unsubscribe/' . $contactNid . '/' . Crm::unsubscribeToken($contactNid, $email);
  }

}
