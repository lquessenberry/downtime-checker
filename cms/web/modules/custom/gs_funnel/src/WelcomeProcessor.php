<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\gs_funnel\Mail\ResendPayloadBuilder;
use Drupal\gs_funnel\Mail\ResendSender;
use Drupal\gs_funnel\Mail\WelcomeComposer;
use Psr\Log\LoggerInterface;

/**
 * Sends the welcome emails that are due: email 1 at sign-up, email 2 on day 2
 * and email 3 on day 5 (delays come from the settings). Runs from cron, from
 * drush, and once right after a sign-up.
 *
 * In dry-run mode (the default) nothing is sent and nothing advances: each due
 * step is logged once, so turning dry run off later still sends every lead its
 * emails, not skipped ones.
 */
final class WelcomeProcessor {

  public function __construct(
    private readonly LeadRepositoryInterface $repo,
    private readonly CrmBridge $crm,
    private readonly WelcomeComposer $composer,
    private readonly ResendSender $sender,
    private readonly LoggerInterface $logger,
    /** @var callable(): array<string, mixed> */
    private readonly mixed $settings,
    /** @var callable(): array{site: string, app: string} */
    private readonly mixed $siteUrls,
  ) {}

  /**
   * @return array<string, int>
   *   Counts by outcome: sent, dry_run, disabled, failed, raced, skipped.
   */
  public function processDue(int $now, int $limit = 25): array {
    $counts = [];
    foreach ($this->repo->dueIds($now, $limit, $this->sender->config()->isDryRun()) as $id) {
      $r = $this->processLead($id, $now);
      $counts[$r] = ($counts[$r] ?? 0) + 1;
    }
    if (!empty($counts['disabled'])) {
      $this->logger->warning('gs_funnel: @n welcome email(s) are due but Resend is not ready to send live (@d). They stay queued.', [
        '@n' => $counts['disabled'],
        '@d' => json_encode($this->sender->config()->describe()),
      ]);
    }
    return $counts;
  }

  /**
   * @return string
   *   sent, dry_run, disabled, failed, raced or skipped.
   */
  public function processLead(int $id, int $now): string {
    $lead = $this->repo->get($id);
    if (!$lead || ($lead['status'] ?? '') !== 'active') {
      return 'skipped';
    }
    // QuietEarth keeps its own list. The Global Status welcome series never
    // mails a QuietEarth lead.
    if (($lead['list'] ?? 'globalstatus') === 'quietearth') {
      return 'skipped';
    }
    $timezone = (string) ($lead['timezone'] ?? '');
    if (\Drupal\gs_funnel\Mail\QuietHours::isQuiet($now, $timezone)) {
      return 'skipped';
    }
    // When marketing automation is on, gs_ma owns the welcome series so the
    // same address does not get both sequences.
    $ma = strtolower(trim((string) (getenv('GS_MA_ENABLED') ?: '')));
    if (in_array($ma, ['1', 'true', 'yes', 'on'], TRUE)) {
      return 'skipped';
    }
    if (!$this->sharedCapAllows((string) $lead['email'], $now)) {
      return 'skipped';
    }
    $done = (int) $lead['welcome_step'];
    $config = $this->sender->config();
    $settings = (array) ($this->settings)();
    if ($config->isDryRun()) {
      // Dry run previews the whole sequence in the log without changing the
      // real state: the step after the last one already previewed, due on its
      // own day.
      $step = max($done, (int) $lead['dry_run_step']) + 1;
      $due = (int) $lead['consented_at'] + $this->delayDays($settings, $step) * 86400;
    }
    else {
      $step = $done + 1;
      $due = $lead['next_send_at'] === NULL ? NULL : (int) $lead['next_send_at'];
    }
    if ($step > 3 || $due === NULL || $due > $now) {
      return 'skipped';
    }
    if (!empty($lead['crm_nid']) && $this->crm->isUnsubscribed((int) $lead['crm_nid'], (string) ($lead['list'] ?? ''))) {
      $this->repo->setStatus($id, 'unsubscribed');
      return 'skipped';
    }
    if (!$config->isDryRun() && !$config->canSendLive()) {
      // Not configured: leave the lead due so nothing is lost.
      return 'disabled';
    }
    $urls = (array) ($this->siteUrls)();
    $site = (string) ($urls['site'] ?? '');
    $unsub = !empty($lead['crm_nid']) ? $this->crm->unsubscribeUrl((int) $lead['crm_nid'], (string) $lead['email'], $site, (string) ($lead['list'] ?? '')) : '';
    $msg = $this->composer->compose($step, $lead, $settings, ['site' => $site, 'app' => (string) ($urls['app'] ?? ''), 'unsubscribe' => $unsub]);
    $from = $config->fromLine() !== '' ? $config->fromLine() : 'Global Status <noreply@globalstatus.app>';
    $payload = ResendPayloadBuilder::build($from, (string) $lead['email'], $msg, $step, (string) $lead['persona_slug'], $id);

    if ($config->isDryRun()) {
      $this->sender->send($payload, ResendPayloadBuilder::idempotencyKey($id, $step));
      $this->repo->recordDryRun($id, $step);
      $this->recordSharedCap((string) $lead['email'], $now);
      return 'dry_run';
    }
    // A live email must carry absolute links and a working unsubscribe link.
    if (!preg_match('#^https://#', $site)) {
      $this->logger->error('gs_funnel: no public site URL. Set GS_FUNNEL_BASE_URL or the Public site URL setting. Not sent.');
      return 'disabled';
    }
    if ($unsub === '') {
      $this->logger->error('gs_funnel lead @id has no CRM contact, so there is no unsubscribe link. Not sent.', ['@id' => $id]);
      return 'failed';
    }
    $hold = $now + 900;
    if (!$this->repo->claim($id, $done, $now, $hold)) {
      return 'raced';
    }
    $res = $this->sender->send($payload, ResendPayloadBuilder::idempotencyKey($id, $step));
    if ($res['status'] === 'sent') {
      $next = NULL;
      if ($step < 3) {
        $days = $this->delayDays($settings, $step + 1);
        $gap = max(0, (int) ($settings['min_gap_hours'] ?? 24)) * 3600;
        $next = max((int) $lead['consented_at'] + $days * 86400, $now + $gap);
      }
      $this->repo->markSent($id, $step, $now, $next);
      $this->recordSharedCap((string) $lead['email'], $now);
      return 'sent';
    }
    $attempts = (int) $lead['attempts'] + 1;
    $max = max(1, (int) ($settings['max_attempts'] ?? 5));
    $this->repo->markFailedAttempt($id, $now + min(86400, 900 * (2 ** $attempts)), $attempts >= $max);
    return 'failed';
  }

  /**
   * @param array<string, mixed> $settings
   */
  private function delayDays(array $settings, int $step): int {
    $default = [1 => 0, 2 => 2, 3 => 5][$step] ?? 0;
    return max(0, (int) ($settings['emails']['step' . $step]['delay_days'] ?? $default));
  }

  private function sharedCapAllows(string $email, int $now): bool {
    try {
      if (!class_exists(\Drupal::class) || !\Drupal::hasContainer() || !\Drupal::database()->schema()->tableExists('gs_ma_freq')) {
        return TRUE;
      }
      $n = (int) \Drupal::database()->query('SELECT n FROM {gs_ma_freq} WHERE email = :e AND day = :d', [
        ':e' => strtolower(trim($email)),
        ':d' => gmdate('Y-m-d', $now),
      ])->fetchField();
      return $n < 2;
    }
    catch (\Throwable) {
      return TRUE;
    }
  }

  private function recordSharedCap(string $email, int $now): void {
    try {
      if (!class_exists(\Drupal::class) || !\Drupal::hasContainer() || !\Drupal::database()->schema()->tableExists('gs_ma_freq')) {
        return;
      }
      \Drupal::database()->query(
        'INSERT INTO {gs_ma_freq} (email, day, n) VALUES (:e, :d, 1) ON CONFLICT(email, day) DO UPDATE SET n = n + 1',
        [':e' => strtolower(trim($email)), ':d' => gmdate('Y-m-d', $now)]
      );
    }
    catch (\Throwable) {
    }
  }

}
