<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

/**
 * Builds the JSON body for POST https://api.resend.com/emails.
 */
final class ResendPayloadBuilder {

  /**
   * @param array{subject: string, text: string, html: string, unsubscribe_url: string} $msg
   *
   * @return array<string, mixed>
   */
  public static function build(string $from, string $to, array $msg, int $step, string $persona, int $leadId): array {
    $payload = [
      'from' => $from,
      'to' => [$to],
      'subject' => $msg['subject'],
      'text' => $msg['text'],
      'html' => $msg['html'],
      'tags' => [
        ['name' => 'gs_funnel_step', 'value' => (string) $step],
        ['name' => 'gs_persona', 'value' => preg_replace('/[^A-Za-z0-9_\-]/', '_', $persona === '' ? 'general' : $persona) ?? 'general'],
      ],
    ];
    if (preg_match('#^https://#', $msg['unsubscribe_url'])) {
      $payload['headers'] = ['List-Unsubscribe' => '<' . $msg['unsubscribe_url'] . '>'];
    }
    return $payload;
  }

  /**
   * Resend deduplicates requests that carry the same key for 24 hours.
   */
  public static function idempotencyKey(int $leadId, int $step): string {
    return 'gs-funnel-welcome-' . $leadId . '-' . $step;
  }

}
