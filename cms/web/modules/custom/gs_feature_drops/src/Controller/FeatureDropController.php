<?php

declare(strict_types=1);

namespace Drupal\gs_feature_drops\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\DependencyInjection\ContainerInjectionInterface;
use Drupal\Core\Url;
use Drupal\gs_feature_drops\SignalStore;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Feature-drop ingest (HMAC), GitHub webhook receiver, JSON feed and admin list.
 *
 * Nothing here posts, emails or publishes. Signals and drafts wait for approval.
 */
final class FeatureDropController extends ControllerBase implements ContainerInjectionInterface {

  private const MAX_BODY = 524288;

  public function __construct(private readonly SignalStore $store) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_feature_drops.store'));
  }

  private static function json(array $data, int $status = 200): JsonResponse {
    $r = new JsonResponse($data, $status);
    $r->headers->set('Cache-Control', 'no-store');
    $r->headers->set('X-Robots-Tag', 'noindex');
    return $r;
  }

  /**
   * POST /api/feature-drops/ingest with X-GS-Signature: sha256=HMAC(body, secret).
   */
  public function ingest(Request $request): JsonResponse {
    $secret = SignalStore::secret('FEATURE_DROP_INGEST_SECRET', 'feature-drop-ingest.secret');
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (strlen($body) > self::MAX_BODY) {
      return self::json(['error' => 'payload too large'], 413);
    }
    if (!SignalStore::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $sig = json_decode($body, TRUE);
    if (!is_array($sig)) {
      return self::json(['error' => 'invalid JSON'], 400);
    }
    $items = isset($sig['signals']) && is_array($sig['signals']) ? $sig['signals'] : [$sig];
    $results = [];
    foreach ($items as $item) {
      if (!is_array($item) || empty($item['signal_id']) || !is_string($item['signal_id'])) {
        $results[] = ['result' => 'rejected', 'error' => 'signal_id required'];
        continue;
      }
      [$result, $row] = $this->store->store($item, 'cli');
      if (\Drupal::hasService('gs_digest.cron') && in_array($result, ['stored', 'updated'], TRUE)) {
        try {
          \Drupal::service('gs_digest.cron')->enqueueReconcileSignal((string) $item['signal_id']);
        }
        catch (\Throwable) {
          // Non-fatal: cron reconcile will also scan gs_feature_drop directly.
        }
      }
      $results[] = [
        'signal_id' => $item['signal_id'],
        'result' => $result,
        'review_state' => $row['review_state'] ?? NULL,
        'draft_nids' => array_values(array_filter(array_map('intval', explode(',', (string) ($row['draft_nids'] ?? ''))))),
      ];
    }
    $first = $results[0]['result'] ?? 'rejected';
    $status = in_array('rejected', array_column($results, 'result'), TRUE) ? 422 : 200;
    return self::json(['result' => count($results) === 1 ? $first : 'batch', 'results' => $results, 'sent' => FALSE], $status);
  }

  /**
   * POST /api/feature-drops/github: GitHub webhook (X-Hub-Signature-256).
   *
   * Records push / merged pull_request events on the watched branch as
   * pending_classification placeholders. The CLI watcher (which has the git
   * history) later replaces them with the full classified signal.
   */
  public function github(Request $request): JsonResponse {
    $secret = SignalStore::secret('FEATURE_DROP_GITHUB_SECRET', 'feature-drop-github.secret');
    if ($secret === '') {
      return self::json(['error' => 'github webhook secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (strlen($body) > self::MAX_BODY * 4) {
      return self::json(['error' => 'payload too large'], 413);
    }
    if (!SignalStore::verifyHmac($body, (string) $request->headers->get('X-Hub-Signature-256', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $event = (string) $request->headers->get('X-GitHub-Event', '');
    if ($event === 'ping') {
      return self::json(['result' => 'pong']);
    }
    $payload = json_decode($body, TRUE);
    if (!is_array($payload)) {
      return self::json(['error' => 'invalid JSON'], 400);
    }
    $branch = (string) (getenv('FEATURE_DROP_BRANCH') ?: 'feat/globalstatus-prod');
    $units = [];
    if ($event === 'push') {
      if (($payload['ref'] ?? '') !== 'refs/heads/' . $branch) {
        return self::json(['result' => 'ignored', 'reason' => 'not ' . $branch]);
      }
      // Only the push head is recorded: it is the first-parent unit the CLI watcher classifies.
      // Inner PR commits listed in the push would otherwise linger as unclassified rows.
      $head = (string) ($payload['after'] ?? '');
      if ($head !== '' && !in_array($head, array_column($units, 'sha'), TRUE) && !preg_match('/^0+$/', $head)) {
        $units[] = ['sha' => $head, 'message' => (string) ($payload['head_commit']['message'] ?? ''), 'author' => (string) ($payload['head_commit']['author']['name'] ?? ''), 'timestamp' => (string) ($payload['head_commit']['timestamp'] ?? ''), 'files' => [], 'event' => 'commit'];
      }
    }
    elseif ($event === 'pull_request') {
      $pr = (array) ($payload['pull_request'] ?? []);
      if (($payload['action'] ?? '') !== 'closed' || empty($pr['merged'])) {
        return self::json(['result' => 'ignored', 'reason' => 'pull request not merged']);
      }
      if (($pr['base']['ref'] ?? '') !== $branch) {
        return self::json(['result' => 'ignored', 'reason' => 'not ' . $branch]);
      }
      $sha = (string) ($pr['merge_commit_sha'] ?? '');
      if ($sha !== '') {
        $units[] = ['sha' => $sha, 'message' => (string) ($pr['title'] ?? ''), 'author' => (string) ($pr['merged_by']['login'] ?? ''), 'timestamp' => (string) ($pr['merged_at'] ?? ''), 'files' => [], 'event' => 'pr_merge', 'pr' => (int) ($pr['number'] ?? 0)];
      }
    }
    else {
      return self::json(['result' => 'ignored', 'reason' => 'event ' . $event . ' not handled']);
    }
    $results = [];
    foreach ($units as $u) {
      $subject = trim(explode("\n", $u['message'])[0] ?? '');
      $pr = $u['pr'] ?? NULL;
      if ($pr === NULL && preg_match('/^Merge pull request #(\d+)/', $subject, $m)) {
        $pr = (int) $m[1];
      }
      elseif ($pr === NULL && preg_match('/\(#(\d+)\)\s*$/', $subject, $m)) {
        $pr = (int) $m[1];
      }
      $sig = [
        'schema' => 'gs.feature-drop.v1',
        'signal_id' => 'gh:' . $u['sha'],
        'sha' => $u['sha'],
        'short' => substr($u['sha'], 0, 8),
        'pr' => $pr,
        'event' => $pr && str_starts_with($subject, 'Merge pull request') ? 'pr_merge' : $u['event'],
        'author' => $u['author'],
        'committed_at' => $u['timestamp'],
        'subject' => $subject,
        'title' => $subject,
        'kind' => 'pending_classification',
        'marketable' => FALSE,
        'apps' => [],
        'files' => ['count' => count($u['files']), 'paths' => array_slice($u['files'], 0, 60)],
        'status' => 'draft',
        'drafts' => ['status' => 'draft'],
      ];
      // Already classified by the CLI: keep the classified row.
      [$result] = $this->store->exists($sig['signal_id']) ? ['duplicate'] : $this->store->store($sig, 'github_webhook');
      $results[] = ['signal_id' => $sig['signal_id'], 'result' => $result];
    }
    return self::json(['result' => 'accepted', 'results' => $results, 'sent' => FALSE]);
  }

  /**
   * GET /api/feature-drops: JSON feed. HMAC over the empty body, or an admin session.
   */
  public function feed(Request $request): JsonResponse {
    $secret = SignalStore::secret('FEATURE_DROP_INGEST_SECRET', 'feature-drop-ingest.secret');
    $signed = SignalStore::verifyHmac('', (string) $request->headers->get('X-GS-Signature', ''), $secret);
    $admin = $this->currentUser()->hasPermission('administer site configuration') || $this->currentUser()->hasPermission('view gs feature drops');
    if (!$signed && !$admin) {
      return self::json(['error' => 'unauthorized'], 401);
    }
    $rows = $this->store->list(min(500, max(1, (int) $request->query->get('limit', 200))), (bool) $request->query->get('marketable', FALSE));
    $out = [];
    foreach ($rows as $r) {
      $p = json_decode((string) $r['payload'], TRUE) ?: [];
      $out[] = [
        'signal_id' => $r['signal_id'],
        'sha' => substr((string) $r['sha'], 0, 8),
        'pr' => $r['pr'] !== NULL ? (int) $r['pr'] : NULL,
        'event' => $r['event'],
        'source' => $r['source'],
        'kind' => $r['kind'],
        'marketable' => (bool) $r['marketable'],
        'title' => $r['title'],
        'apps' => $r['apps'],
        'brand' => $r['brand'],
        'placement' => $r['placement'],
        'review_state' => $r['review_state'],
        'committed_at' => $r['committed_at'],
        'received' => gmdate('c', (int) $r['received']),
        'draft_nids' => array_values(array_filter(array_map('intval', explode(',', (string) $r['draft_nids'])))),
        'layers_added' => array_values(array_unique(array_map(static fn ($l) => (string) ($l['name'] ?? ''), $p['layers']['added'] ?? []))),
        'drafts' => $p['drafts'] ?? NULL,
        'changelog_entry' => $p['changelog_entry'] ?? NULL,
      ];
    }
    return self::json(['count' => count($out), 'signals' => $out]);
  }

  /**
   * Admin list at /admin/marketing/feature-drops (and /feature-drops).
   */
  public function admin(Request $request): array {
    $marketableOnly = !$request->query->get('all');
    $rows = $this->store->list(300, $marketableOnly);
    $header = ['When (commit)', 'PR', 'Commit', 'Kind', 'Apps', 'Brand / placement', 'Feature', 'Layers added', 'Review', 'Drafts'];
    $table = [];
    foreach ($rows as $r) {
      $p = json_decode((string) $r['payload'], TRUE) ?: [];
      $layers = implode('; ', array_values(array_unique(array_map(static fn ($l) => (string) ($l['name'] ?? ''), $p['layers']['added'] ?? []))));
      $draftLinks = [];
      foreach (array_filter(array_map('intval', explode(',', (string) $r['draft_nids']))) as $nid) {
        $draftLinks[] = [
          '#type' => 'link',
          '#title' => '#' . $nid,
          '#url' => Url::fromRoute('entity.node.canonical', ['node' => $nid]),
        ];
        $draftLinks[] = ['#plain_text' => ' '];
      }
      $table[] = [
        substr((string) $r['committed_at'], 0, 16),
        $r['pr'] ? '#' . $r['pr'] : '',
        substr((string) $r['sha'], 0, 8),
        $r['kind'] . ($r['marketable'] ? '' : ' (not listed)'),
        $r['apps'],
        $r['brand'] . ($r['placement'] && $r['placement'] !== 'public' ? ' / ' . $r['placement'] : ''),
        ['data' => [
          'title' => ['#plain_text' => $r['title']],
          'draft' => !empty($p['drafts']['social_x']) ? ['#type' => 'html_tag', '#tag' => 'div', '#attributes' => ['class' => ['description']], '#value' => 'X draft: ' . htmlspecialchars((string) $p['drafts']['social_x'])] : [],
        ]],
        $layers,
        $r['review_state'],
        ['data' => $draftLinks],
      ];
    }
    $toggle = $marketableOnly
      ? ['#type' => 'link', '#title' => 'Show all signals (including fixes and chores)', '#url' => Url::fromRoute('gs_feature_drops.admin', [], ['query' => ['all' => 1]])]
      : ['#type' => 'link', '#title' => 'Show marketable feature drops only', '#url' => Url::fromRoute('gs_feature_drops.admin')];
    return [
      'intro' => ['#markup' => '<p>Feature drops detected from commits and PR merges on <code>feat/globalstatus-prod</code>. Every draft is unpublished and waits for approval. Nothing is posted, emailed or published automatically.</p>'],
      'toggle' => $toggle,
      'table' => [
        '#type' => 'table',
        '#header' => $header,
        '#rows' => $table,
        '#empty' => 'No feature drops recorded yet.',
      ],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function publicList(Request $request): array {
    return $this->admin($request);
  }

}
