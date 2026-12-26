<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\node\NodeInterface;

/**
 * Idempotent upsert engine for fielded digests, digest entries, and wiki pages.
 *
 * - Combines multiple updates for the same (domain, YYYY-MM-DD America/Chicago)
 *   into one cohesive gs_news_digest with ordered gs_digest_entry children.
 * - Deduplicates gs_wiki_page entries across updates and merges references.
 * - Preserves editorial edits whenever field_editorial_locked is TRUE.
 * - Never touches pyrateradio-* or ops-* wiki pages.
 * - Links to existing gs_layer, gs_pin, and gs_content_item nodes when matched.
 */
final class DigestStore {

  private ?array $domainTids = NULL;
  private ?array $entryTypeTids = NULL;
  private ?array $layerIndex = NULL;
  private ?array $pinIndex = NULL;

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly Connection $database,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Ingests one structured update payload across one or more domains.
   *
   * @return array<string, mixed>
   */
  public function ingestUpdate(array $item): array {
    $signalId = trim((string) ($item['signal_id'] ?? ''));
    $sha = trim((string) ($item['sha'] ?? ''));
    if ($signalId === '' && $sha !== '') {
      $signalId = 'gh:' . $sha;
    }
    if ($signalId === '') {
      return ['result' => 'rejected', 'error' => 'signal_id or sha required'];
    }

    $rawApps = is_array($item['apps'] ?? NULL) ? $item['apps'] : [];
    $domains = [];
    foreach ($rawApps as $d) {
      $d = strtolower(trim((string) $d));
      if (DomainRegistry::isValidDomain($d)) {
        $domains[$d] = $d;
      }
    }
    if (!$domains) {
      return ['result' => 'skipped', 'reason' => 'no recognized app domains', 'signal_id' => $signalId];
    }

    $committedAt = trim((string) ($item['committed_at'] ?? ''));
    $digestDate = trim((string) ($item['digest_date'] ?? ''));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $digestDate)) {
      $digestDate = self::toCentralDate($committedAt);
    }

    $title = Guardrails::scrub(mb_substr(trim((string) ($item['title'] ?? 'App update')), 0, 240));
    $summary = Guardrails::scrub(trim((string) ($item['summary'] ?? '')));
    $framingNote = Guardrails::scrub(trim((string) ($item['framing_note'] ?? '')));
    $kind = (string) ($item['kind'] ?? 'content_update');
    if (!in_array($kind, ['new_layer', 'new_feature', 'content_update', 'data_source', 'ui_ux'], TRUE)) {
      $kind = 'content_update';
    }
    $pr = isset($item['pr']) && is_numeric($item['pr']) ? (int) $item['pr'] : NULL;
    $sourceUrl = trim((string) ($item['source_url'] ?? ''));

    // Enforce hard blocks across generated copy.
    $combinedCheck = implode("\n", [$title, $summary]);
    $primaryDomain = reset($domains);
    $issues = Guardrails::check($combinedCheck, $primaryDomain);
    if (Guardrails::isBlocked($issues)) {
      return [
        'result' => 'blocked',
        'signal_id' => $signalId,
        'issues' => $issues,
      ];
    }
    foreach ($issues as $iss) {
      if (($iss['level'] ?? '') === 'review' && $framingNote === '') {
        $framingNote = (string) $iss['message'];
      }
    }

    // Resolve matching existing gs_layer and gs_pin nodes.
    $layerKeys = is_array($item['layer_keys'] ?? NULL) ? $item['layer_keys'] : [];
    $layerNids = $this->matchLayers($layerKeys);
    $pinRefs = is_array($item['pin_refs'] ?? NULL) ? $item['pin_refs'] : [];
    $pinNids = $this->matchPins($pinRefs);

    // Build verified globe links for this entry.
    $entryLinks = [];
    $rawLinks = is_array($item['globe_links'] ?? NULL) ? $item['globe_links'] : [];
    if ($rawLinks) {
      foreach ($rawLinks as $lnk) {
        if (is_array($lnk) && !empty($lnk['uri'])) {
          $entryLinks[] = ['uri' => (string) $lnk['uri'], 'title' => mb_substr((string) ($lnk['title'] ?? 'Open on map'), 0, 250)];
        }
      }
    }
    else {
      foreach ($domains as $d) {
        $lat = isset($item['lat']) && is_numeric($item['lat']) ? (float) $item['lat'] : NULL;
        $lon = isset($item['lon']) && is_numeric($item['lon']) ? (float) $item['lon'] : NULL;
        $z = isset($item['z']) && is_numeric($item['z']) ? (int) $item['z'] : NULL;
        $gl = DomainRegistry::buildGlobeLink($d, $lat, $lon, $z, $layerKeys);
        $entryLinks[] = ['uri' => $gl['url'], 'title' => $gl['label']];
      }
    }

    // 1. Upsert deduplicated wiki entries first.
    $wikiNids = [];
    $wikiInput = is_array($item['wiki_entries'] ?? NULL) ? $item['wiki_entries'] : [];
    foreach ($wikiInput as $w) {
      if (!is_array($w) || empty($w['label'])) {
        continue;
      }
      $wnid = $this->upsertWikiEntry($w, array_values($domains), $pr, $sha, $layerKeys);
      if ($wnid !== NULL) {
        $wikiNids[] = $wnid;
      }
    }
    $wikiNids = array_values(array_unique($wikiNids));

    // 2. Upsert gs_digest_entry for this signal.
    [$entryResult, $entryNode] = $this->upsertDigestEntry([
      'signal_id' => $signalId,
      'sha' => $sha,
      'pr' => $pr,
      'committed_at' => $committedAt,
      'digest_date' => $digestDate,
      'domains' => array_values($domains),
      'kind' => $kind,
      'title' => $title,
      'summary' => $summary,
      'framing_note' => $framingNote,
      'wiki_nids' => $wikiNids,
      'layer_nids' => $layerNids,
      'pin_nids' => $pinNids,
      'globe_links' => $entryLinks,
      'source_url' => $sourceUrl,
    ]);
    $entryNid = (int) $entryNode->id();

    // 3. Upsert one gs_news_digest per (domain, digest_date) and cross-link wiki pages!
    $digestResults = [];
    $contentItemNids = $this->findContentItemsForSignal($sha, $pr);
    foreach ($domains as $domain) {
      $customHeadline = is_string($item['digest_headline'] ?? NULL) ? trim((string) $item['digest_headline']) : '';
      $customDeck = is_string($item['digest_deck'] ?? NULL) ? trim((string) $item['digest_deck']) : '';
      [$dRes, $dNode] = $this->upsertDailyDigest($domain, $digestDate, $entryNode, $contentItemNids, $customHeadline, $customDeck);
      $digestResults[$domain] = ['result' => $dRes, 'nid' => (int) $dNode->id(), 'slug' => (string) $dNode->get('field_machine_name')->value];
      // Cross-link every referenced wiki entry back to this digest.
      $this->linkWikiToDigest($wikiNids, (int) $dNode->id());
    }

    return [
      'result' => $entryResult,
      'signal_id' => $signalId,
      'digest_date' => $digestDate,
      'entry_nid' => $entryNid,
      'wiki_nids' => $wikiNids,
      'digests' => $digestResults,
    ];
  }

  /**
   * Upsert one gs_digest_entry keyed by field_signal_id.
   *
   * @return array{0: string, 1: Drupal
odeNodeInterface}
   */
  private function upsertDigestEntry(array $data): array {
    $storage = $this->entityTypeManager->getStorage('node');
    $existing = $storage->loadByProperties([
      'type' => 'gs_digest_entry',
      'field_signal_id' => $data['signal_id'],
    ]);
    /** @var Drupal
odeNodeInterface|null $node */
    $node = $existing ? reset($existing) : NULL;
    $isNew = ($node === NULL);
    $locked = !$isNew && (bool) $node->get('field_editorial_locked')->value;

    if ($isNew) {
      $node = $storage->create(['type' => 'gs_digest_entry']);
      $node->setOwnerId(1);
      $node->set('field_signal_id', $data['signal_id']);
      $node->set('field_auto_generated', TRUE);
      $node->set('field_editorial_locked', FALSE);
    }

    if (!$locked) {
      $node->setTitle($data['title']);
      $node->set('field_summary', ['value' => $data['summary'], 'format' => 'plain_text']);
      $node->set('field_framing_note', ['value' => $data['framing_note'], 'format' => 'plain_text']);
    }

    $node->set('field_digest_date', $data['digest_date']);
    $node->set('field_commit_sha', substr($data['sha'], 0, 64));
    $node->set('field_committed_at', substr($data['committed_at'], 0, 40));
    if ($data['pr'] !== NULL) {
      $node->set('field_pr_number', $data['pr']);
    }
    $node->set('field_update_kind', $data['kind']);
    $node->set('field_app_domains', $this->mergeTargetIds($node, 'field_app_domains', $this->domainIds($data['domains'])));
    $node->set('field_wiki_entries', $this->mergeTargetIds($node, 'field_wiki_entries', $data['wiki_nids']));
    $node->set('field_layers', $this->mergeTargetIds($node, 'field_layers', $data['layer_nids']));
    $node->set('field_pins', $this->mergeTargetIds($node, 'field_pins', $data['pin_nids']));
    if (!empty($data['globe_links'])) {
      $node->set('field_globe_links', $locked
        ? $this->mergeLinks($node, 'field_globe_links', $data['globe_links'])
        : $this->cleanLinks($data['globe_links']));
    }
    if ($data['source_url'] !== '' && preg_match('#^https?://#', $data['source_url'])) {
      $node->set('field_source_url', ['uri' => $data['source_url'], 'title' => $data['pr'] ? ('PR #' . $data['pr']) : substr($data['sha'], 0, 8)]);
    }
    $node->setPublished();
    $node->save();

    return [$isNew ? 'created' : ($locked ? 'preserved_locked' : 'updated'), $node];
  }

  /**
   * Upsert one daily gs_news_digest for (domain, YYYY-MM-DD CT) combining entries.
   *
   * @return array{0: string, 1: Drupal
odeNodeInterface}
   */
  private function upsertDailyDigest(string $domain, string $digestDate, NodeInterface $entryNode, array $contentItemNids, string $customHeadline = '', string $customDeck = ''): array {
    $slug = DomainRegistry::domainSlug($domain) . '-' . $digestDate;
    $storage = $this->entityTypeManager->getStorage('node');
    $existing = $storage->loadByProperties([
      'type' => 'gs_news_digest',
      'field_machine_name' => $slug,
    ]);
    /** @var Drupal
odeNodeInterface|null $node */
    $node = $existing ? reset($existing) : NULL;
    $isNew = ($node === NULL);
    $locked = !$isNew && (bool) $node->get('field_editorial_locked')->value;

    $domTid = $this->domainTid($domain);
    if ($isNew) {
      $node = $storage->create(['type' => 'gs_news_digest']);
      $node->setOwnerId(1);
      $node->set('field_machine_name', $slug);
      $node->set('field_app_domain', $domTid);
      $node->set('field_digest_date', $digestDate);
      $node->set('field_publication_state', 'staging_backlog');
      $node->set('field_auto_generated', TRUE);
      $node->set('field_editorial_locked', FALSE);
    }

    $entryIds = $this->mergeTargetIds($node, 'field_digest_entries', [(int) $entryNode->id()]);
    $node->set('field_digest_entries', $entryIds);

    // Recompute deduplicated unions across all attached entries.
    $entries = $storage->loadMultiple($entryIds);
    // Sort entries chronologically by committed_at ascending, then PR number.
    uasort($entries, static function (NodeInterface $a, NodeInterface $b): int {
      $ca = (string) $a->get('field_committed_at')->value;
      $cb = (string) $b->get('field_committed_at')->value;
      if ($ca !== $cb) {
        return strcmp($ca, $cb);
      }
      return ((int) $a->get('field_pr_number')->value) <=> ((int) $b->get('field_pr_number')->value);
    });
    $orderedIds = array_map(static fn (NodeInterface $e): int => (int) $e->id(), array_values($entries));
    $node->set('field_digest_entries', $orderedIds);

    $wikiIds = [];
    $layerIds = [];
    $pinIds = [];
    $links = [];
    $notes = [];
    $entryTitles = [];
    $lastSha = '';
    foreach ($entries as $e) {
      foreach ($e->get('field_wiki_entries')->getValue() as $v) {
        if (!empty($v['target_id'])) {
          $wikiIds[] = (int) $v['target_id'];
        }
      }
      foreach ($e->get('field_layers')->getValue() as $v) {
        if (!empty($v['target_id'])) {
          $layerIds[] = (int) $v['target_id'];
        }
      }
      foreach ($e->get('field_pins')->getValue() as $v) {
        if (!empty($v['target_id'])) {
          $pinIds[] = (int) $v['target_id'];
        }
      }
      foreach ($e->get('field_globe_links')->getValue() as $v) {
        $uri = self::normalizeGlobeUri((string) ($v['uri'] ?? ''));
        if ($uri !== '' && str_contains($uri, '://' . $domain)) {
          $links[$uri] = ['uri' => $uri, 'title' => (string) ($v['title'] ?? 'Open on map')];
        }
      }
      $fn = trim((string) $e->get('field_framing_note')->value);
      if ($fn !== '') {
        $notes[$fn] = $fn;
      }
      $entryTitles[] = $e->label();
      $sha = (string) $e->get('field_commit_sha')->value;
      if ($sha !== '') {
        $lastSha = $sha;
      }
    }

    $node->set('field_wiki_entries', array_values(array_unique($wikiIds)));
    $node->set('field_layers', array_values(array_unique($layerIds)));
    $node->set('field_pins', array_values(array_unique($pinIds)));
    if ($links) {
      $node->set('field_globe_links', array_slice(array_values($links), 0, 24));
    }
    if ($contentItemNids) {
      $node->set('field_content_item', $this->mergeTargetIds($node, 'field_content_item', $contentItemNids));
    }
    $node->set('field_update_count', count($orderedIds));
    $node->set('field_last_signal_sha', substr($lastSha, 0, 64));

    if (!$locked) {
      $meta = DomainRegistry::info($domain);
      $label = $meta['label'] ?? $domain;
      $dateLabel = DomainRegistry::formatDateLabel($digestDate);
      $headline = $customHeadline !== '' ? Guardrails::scrub($customHeadline) : self::composeHeadline($label, $entryTitles);
      $deck = $customDeck !== '' ? Guardrails::scrub($customDeck) : self::composeDeck($label, $dateLabel, $entryTitles, count($wikiIds), (bool) $notes);
      $node->setTitle(mb_substr($headline, 0, 250));
      $node->set('field_headline', mb_substr($headline, 0, 250));
      $node->set('field_deck', ['value' => $deck, 'format' => 'plain_text']);
      if ($notes) {
        $node->set('field_editorial_notes', ['value' => implode("\n", array_values($notes)), 'format' => 'plain_text']);
      }
    }

    $node->setPublished();
    $node->save();

    // Link gs_content_item -> gs_news_digest (additive, never edits draft status/copy).
    if ($contentItemNids) {
      foreach ($storage->loadMultiple($contentItemNids) as $ci) {
        if ($ci->hasField('field_news_digest') && $ci->get('field_news_digest')->isEmpty()) {
          $ci->set('field_news_digest', (int) $node->id());
          $ci->save();
        }
      }
    }

    return [$isNew ? 'created' : ($locked ? 'preserved_locked' : 'updated'), $node];
  }

  /**
   * Upserts a deduplicated app-reference gs_wiki_page entry.
   */
  public function upsertWikiEntry(array $w, array $domains, ?int $pr, string $sha, array $defaultLayerKeys = []): ?int {
    $label = Guardrails::scrub(mb_substr(trim((string) ($w['label'] ?? '')), 0, 200));
    if ($label === '' || mb_strlen($label) < 2) {
      return NULL;
    }
    $rawSlug = trim((string) ($w['slug'] ?? ''));
    $slug = DomainRegistry::slugify($rawSlug !== '' ? $rawSlug : $label);
    if (Guardrails::isProtectedWikiSlug($slug)) {
      return NULL;
    }
    $typeSlug = strtolower(trim((string) ($w['entry_type'] ?? 'reference')));
    if (!isset(DomainRegistry::ENTRY_TYPES[$typeSlug])) {
      $typeSlug = 'reference';
    }
    $body = Guardrails::scrub(trim((string) ($w['body'] ?? '')));
    if ($body === '') {
      $body = $label . ' is referenced in recent app updates.';
    }
    $framing = Guardrails::scrub(trim((string) ($w['framing_note'] ?? '')));

    $primaryDomain = $domains[0] ?? 'globalstatus.app';
    $check = Guardrails::check($label . "\n" . $body, $primaryDomain);
    if (Guardrails::isBlocked($check)) {
      return NULL;
    }
    foreach ($check as $iss) {
      if (($iss['level'] ?? '') === 'review' && $framing === '') {
        $framing = (string) $iss['message'];
      }
    }

    $storage = $this->entityTypeManager->getStorage('node');
    $existing = $storage->loadByProperties([
      'type' => 'gs_wiki_page',
      'field_machine_name' => $slug,
    ]);
    /** @var Drupal
odeNodeInterface|null $node */
    $node = $existing ? reset($existing) : NULL;
    $isNew = ($node === NULL);
    $locked = !$isNew && $node->hasField('field_editorial_locked') && (bool) $node->get('field_editorial_locked')->value;

    // Protect any existing non-app_reference wiki page (pyrateradio, operations, globalstatus).
    if (!$isNew) {
      $space = (string) $node->get('field_wiki_space')->value;
      if ($space !== 'app_reference' && $space !== '') {
        return (int) $node->id();
      }
    }

    if ($isNew) {
      $node = $storage->create(['type' => 'gs_wiki_page']);
      $node->setOwnerId(1);
      $node->set('field_machine_name', $slug);
      $node->set('field_wiki_space', 'app_reference');
      $node->set('field_audience', 'public');
      $node->set('field_weight', 50);
      $node->set('field_auto_generated', TRUE);
      $node->set('field_editorial_locked', FALSE);
    }

    // Pre-match layers so we can borrow gs_layer.field_description for thin auto-generated layer entries.
    $layerKeysPre = array_values(array_unique(array_merge(
      is_array($w['layer_keys'] ?? NULL) ? $w['layer_keys'] : [],
      $defaultLayerKeys
    )));
    $layerNidsPre = $this->matchLayers($layerKeysPre);
    if (!$locked && $layerNidsPre && $typeSlug === 'layer') {
      $layerDesc = $this->layerDescriptionFor($layerNidsPre[0]);
      if ($layerDesc !== '' && !str_contains($body, $layerDesc)) {
        $body = trim($layerDesc . "\n\n" . $body);
      }
    }

    if (!$locked) {
      $node->setTitle($label);
      // Prefer richer auto-generated body, or replace bare legacy boilerplate when a new body is meaningfully better.
      $oldBody = (string) $node->get('field_body_md')->value;
      $oldIsStub = $oldBody === '' || strlen($oldBody) < 200 || preg_match('/^Map layer added in |is referenced in "|pin added or updated in "|Update context:|Describes what the app displays rather than asserting|appears in (?:Global|No Globe|Quiet|SDR)|is a mapped (?:location|reference) pin on |shared registry map layer added in |Toggle key:/', $oldBody);
      if ($isNew || strlen($body) >= strlen($oldBody) || ($oldIsStub && strlen($body) >= 80)) {
        $node->set('field_body_md', $body);
      }
      if ($framing !== '') {
        $node->set('field_framing_note', ['value' => $framing, 'format' => 'plain_text']);
      }
      $typeTid = $this->entryTypeTid($typeSlug);
      if ($typeTid) {
        $node->set('field_wiki_entry_type', $typeTid);
      }
    }

    $node->set('field_app_domains', $this->mergeTargetIds($node, 'field_app_domains', $this->domainIds($domains)));

    $lat = isset($w['lat']) && is_numeric($w['lat']) ? (float) $w['lat'] : NULL;
    $lon = isset($w['lon']) && is_numeric($w['lon']) ? (float) $w['lon'] : NULL;
    $z = isset($w['z']) && is_numeric($w['z']) ? (int) $w['z'] : NULL;
    if ($lat !== NULL && $lon !== NULL && $lat >= -90 && $lat <= 90 && $lon >= -180 && $lon <= 180) {
      if ($node->get('field_geo_lat')->isEmpty()) {
        $node->set('field_geo_lat', $lat);
        $node->set('field_geo_lon', $lon);
      }
    }

    $layerKeys = $layerKeysPre;
    $layerNids = $layerNidsPre;
    if ($layerNids) {
      $node->set('field_layers', $this->mergeTargetIds($node, 'field_layers', $layerNids));
    }

    $pinKeys = is_array($w['pin_refs'] ?? NULL) ? $w['pin_refs'] : [$label];
    $pinNids = $this->matchPins($pinKeys);
    if ($pinNids) {
      $node->set('field_pins', $this->mergeTargetIds($node, 'field_pins', $pinNids));
      // If we didn't have coordinates from the payload, borrow from matched pin!
      if ($lat === NULL || $lon === NULL) {
        $pin = $storage->load($pinNids[0]);
        if ($pin && $pin->hasField('field_geo') && !$pin->get('field_geo')->isEmpty()) {
          $g = $pin->get('field_geo')->first();
          $plat = isset($g->lat) ? (float) $g->lat : NULL;
          $plon = isset($g->lon) ? (float) $g->lon : NULL;
          if ($plat !== NULL && $plon !== NULL && ($plat != 0.0 || $plon != 0.0)) {
            $lat = $plat;
            $lon = $plon;
            $node->set('field_geo_lat', $lat);
            $node->set('field_geo_lon', $lon);
          }
        }
      }
    }

    $links = [];
    $bestPrecision = 'app_root_fallback';
    $rank = ['camera_and_layer' => 4, 'layer_only' => 3, 'camera_only' => 2, 'app_root_fallback' => 1];
    foreach ($domains as $d) {
      $gl = DomainRegistry::buildGlobeLink($d, $lat, $lon, $z, $layerKeys, 'View ' . $label . ' on ' . (DomainRegistry::info($d)['label'] ?? $d));
      $links[] = ['uri' => $gl['url'], 'title' => mb_substr($gl['label'], 0, 250)];
      if (($rank[$gl['precision']] ?? 0) > ($rank[$bestPrecision] ?? 0)) {
        $bestPrecision = $gl['precision'];
      }
    }
    if (!empty($w['globe_links']) && is_array($w['globe_links'])) {
      foreach ($w['globe_links'] as $gl) {
        if (is_array($gl) && !empty($gl['uri'])) {
          $links[] = ['uri' => (string) $gl['uri'], 'title' => mb_substr((string) ($gl['title'] ?? $label), 0, 250)];
        }
      }
    }
    $node->set('field_globe_links', $this->mergeLinks($node, 'field_globe_links', $links));
    if ($node->get('field_link_precision')->isEmpty() || ($rank[$bestPrecision] ?? 0) > ($rank[(string) $node->get('field_link_precision')->value] ?? 0)) {
      $node->set('field_link_precision', $bestPrecision);
    }

    // Track source commits/PRs (up to 30).
    $existingCommits = array_column($node->get('field_source_commits')->getValue(), 'value');
    $ref = ($pr ? "PR #$pr " : '') . substr($sha, 0, 8);
    $ref = trim($ref);
    if ($ref !== '' && !in_array($ref, $existingCommits, TRUE)) {
      $existingCommits[] = $ref;
      $node->set('field_source_commits', array_slice($existingCommits, -30));
    }

    $node->set('field_reviewed_on', date('Y-m-d', $this->time->getRequestTime()));
    $node->setPublished();
    $node->save();

    return (int) $node->id();
  }

  private function linkWikiToDigest(array $wikiNids, int $digestNid): void {
    if (!$wikiNids) {
      return;
    }
    $storage = $this->entityTypeManager->getStorage('node');
    foreach ($storage->loadMultiple($wikiNids) as $wn) {
      $slug = (string) $wn->get('field_machine_name')->value;
      if (Guardrails::isProtectedWikiSlug($slug)) {
        continue;
      }
      if ($wn->hasField('field_news_digests')) {
        $ids = $this->mergeTargetIds($wn, 'field_news_digests', [$digestNid]);
        $cur = array_map('intval', array_column($wn->get('field_news_digests')->getValue(), 'target_id'));
        if ($ids !== $cur) {
          $wn->set('field_news_digests', $ids);
          $wn->save();
        }
      }
    }
  }

  private function findContentItemsForSignal(string $sha, ?int $pr): array {
    if (!$this->entityTypeManager->getStorage('node_type')->load('gs_content_item')) {
      return [];
    }
    if ($sha === '' && !$pr) {
      return [];
    }
    try {
      $q = $this->database->select('node__field_notes', 'n');
      $q->fields('n', ['entity_id']);
      $q->condition('n.bundle', 'gs_content_item');
      $or = $q->orConditionGroup();
      if ($sha !== '') {
        $or->condition('n.field_notes_value', '%' . $this->database->escapeLike(substr($sha, 0, 8)) . '%', 'LIKE');
      }
      if ($pr) {
        $or->condition('n.field_notes_value', '%' . $this->database->escapeLike('#' . $pr) . '%', 'LIKE');
      }
      $q->condition($or);
      return array_map('intval', $q->execute()->fetchCol());
    }
    catch (\Throwable) {
      return [];
    }
  }

  private function matchLayers(array $keys): array {
    if (!$keys) {
      return [];
    }
    if ($this->layerIndex === NULL) {
      $this->layerIndex = [];
      try {
        $rows = $this->database->query(
          "SELECT n.nid, LOWER(COALESCE(m.field_machine_name_value,'')) slug, LOWER(COALESCE(lk.field_legacy_key_value,'')) leg, LOWER(n.title) title
           FROM {node_field_data} n
           LEFT JOIN {node__field_machine_name} m ON m.entity_id = n.nid
           LEFT JOIN {node__field_legacy_key} lk ON lk.entity_id = n.nid
           WHERE n.type = 'gs_layer'"
        )->fetchAll();
        foreach ($rows as $r) {
          if ($r->slug !== '') {
            $this->layerIndex[$r->slug] = (int) $r->nid;
          }
          if ($r->leg !== '') {
            $this->layerIndex[$r->leg] = (int) $r->nid;
          }
          if ($r->title !== '') {
            $this->layerIndex[$r->title] = (int) $r->nid;
          }
        }
      }
      catch (\Throwable) {
      }
    }
    $out = [];
    foreach ($keys as $k) {
      $norm = strtolower(preg_replace('/^[xcf]:/', '', trim((string) $k)) ?? '');
      if ($norm !== '' && isset($this->layerIndex[$norm])) {
        $out[] = $this->layerIndex[$norm];
      }
    }
    return array_values(array_unique($out));
  }

  private function matchPins(array $refs): array {
    if (!$refs) {
      return [];
    }
    if ($this->pinIndex === NULL) {
      $this->pinIndex = [];
      try {
        $rows = $this->database->query(
          "SELECT n.nid, LOWER(COALESCE(m.field_machine_name_value,'')) slug, LOWER(n.title) title
           FROM {node_field_data} n
           LEFT JOIN {node__field_machine_name} m ON m.entity_id = n.nid
           WHERE n.type = 'gs_pin'"
        )->fetchAll();
        foreach ($rows as $r) {
          if ($r->slug !== '') {
            $this->pinIndex[$r->slug] = (int) $r->nid;
          }
          if ($r->title !== '' && strlen($r->title) >= 4) {
            $this->pinIndex[$r->title] = (int) $r->nid;
          }
        }
      }
      catch (\Throwable) {
      }
    }
    $out = [];
    foreach ($refs as $r) {
      $norm = strtolower(trim((string) $r));
      if ($norm !== '' && isset($this->pinIndex[$norm])) {
        $out[] = $this->pinIndex[$norm];
      }
    }
    return array_slice(array_values(array_unique($out)), 0, 10);
  }

  private function domainIds(array $domains): array {
    $out = [];
    foreach ($domains as $d) {
      $tid = $this->domainTid($d);
      if ($tid) {
        $out[] = $tid;
      }
    }
    return array_values(array_unique($out));
  }

  private function domainTid(string $domain): ?int {
    if ($this->domainTids === NULL) {
      $this->domainTids = [];
      foreach ($this->entityTypeManager->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_app_domain']) as $t) {
        $host = strtolower((string) $t->get('field_domain_host')->value);
        if ($host !== '') {
          $this->domainTids[$host] = (int) $t->id();
        }
      }
    }
    return $this->domainTids[strtolower($domain)] ?? NULL;
  }

  private function entryTypeTid(string $slug): ?int {
    if ($this->entryTypeTids === NULL) {
      $this->entryTypeTids = [];
      foreach ($this->entityTypeManager->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_wiki_entry_type']) as $t) {
        $key = strtolower(trim((string) $t->getDescription()));
        if ($key !== '') {
          $this->entryTypeTids[$key] = (int) $t->id();
        }
      }
    }
    return $this->entryTypeTids[$slug] ?? ($this->entryTypeTids['reference'] ?? NULL);
  }

  private function mergeTargetIds(NodeInterface $node, string $field, array $newIds): array {
    if (!$node->hasField($field)) {
      return [];
    }
    $cur = array_map('intval', array_column($node->get($field)->getValue(), 'target_id'));
    $merged = array_values(array_unique(array_filter(array_merge($cur, array_map('intval', $newIds)))));
    return $merged;
  }

  private function layerDescriptionFor(int $layerNid): string {
    try {
      $val = (string) $this->database->query(
        'SELECT field_description_value FROM {node__field_description} WHERE entity_id = :nid LIMIT 1',
        [':nid' => $layerNid]
      )->fetchField();
      $val = Guardrails::scrub(trim(preg_replace('/\s+/', ' ', $val) ?? ''));
      // Drop tautological descriptions like "Foo: notable sites from public historical records."
      if (strlen($val) < 18 || str_contains($val, ': notable sites from public historical records.')) {
        return '';
      }
      return $val;
    }
    catch (\Throwable) {
      return '';
    }
  }

  private function cleanLinks(array $links): array {
    $byUri = [];
    foreach ($links as $v) {
      $u = self::normalizeGlobeUri((string) ($v['uri'] ?? ''));
      if ($u !== '' && preg_match('#^https?://#', $u)) {
        $byUri[$u] = ['uri' => $u, 'title' => mb_substr((string) ($v['title'] ?? 'Open on map'), 0, 250)];
      }
    }
    return array_slice(array_values($byUri), 0, 30);
  }

  private static function normalizeGlobeUri(string $u): string {
    if (preg_match('#^https://([a-z0-9-]+\.app)(?:/(\?.*)?)?$#i', $u, $m) && DomainRegistry::isValidDomain(strtolower($m[1]))) {
      $u = 'https://' . strtolower($m[1]) . '/globe' . ($m[2] ?? '');
    }
    return DomainRegistry::withDirectMapParams($u);
  }

  private function mergeLinks(NodeInterface $node, string $field, array $newLinks): array {
    $byUri = [];
    if ($node->hasField($field)) {
      foreach ($node->get($field)->getValue() as $v) {
        $u = self::normalizeGlobeUri((string) ($v['uri'] ?? ''));
        if ($u !== '') {
          $byUri[$u] = ['uri' => $u, 'title' => (string) ($v['title'] ?? '')];
        }
      }
    }
    foreach ($newLinks as $v) {
      $u = self::normalizeGlobeUri((string) ($v['uri'] ?? ''));
      if ($u !== '' && preg_match('#^https?://#', $u)) {
        $byUri[$u] = ['uri' => $u, 'title' => mb_substr((string) ($v['title'] ?? 'Open on map'), 0, 250)];
      }
    }
    return array_slice(array_values($byUri), 0, 30);
  }

  private static function toCentralDate(string $iso): string {
    try {
      $tz = new \DateTimeZone('America/Chicago');
      $dt = $iso !== '' ? new \DateTimeImmutable($iso) : new \DateTimeImmutable('now', $tz);
      return $dt->setTimezone($tz)->format('Y-m-d');
    }
    catch (\Throwable) {
      return (new \DateTimeImmutable('now', new \DateTimeZone('America/Chicago')))->format('Y-m-d');
    }
  }

  private static function stripTrailingStopwords(string $s): string {
    $s = trim($s, " 	
 .,:;-–—&+·/");
    // Iteratively remove dangling prepositions, articles, conjunctions, or half-phrases.
    for ($i = 0; $i < 4; $i++) {
      $next = preg_replace('/\s+(?:and|or|the|of|to|in|on|at|for|with|by|from|vs\.?|per|as|get|into|that|same|setup|a|an|parallel|&|\+)$/i', '', $s) ?? $s;
      $next = trim($next, " 	
 .,:;-–—&+·/");
      if ($next === $s) {
        break;
      }
      $s = $next;
    }
    return $s;
  }

  private static function cleanTopic(string $t, string $brand, bool $allowClip = TRUE): string {
    $s = trim(preg_replace('/\s+/', ' ', $t) ?? '');
    // Strip internal prefixes, ticket codes, and duplicate brand prefixes.
    $s = preg_replace('/^(?:GS-\d+|bh\d+[a-z]?[-_]\d+)\s*[:\-–—]?\s*/i', '', $s) ?? $s;
    $s = preg_replace('/\s*\((?:GS-\d+|bh\d+[a-z]?[-_]\d+|ng\d+[a-z]*|bf\d+[a-z]*|PR\s*#\d+)\)\s*/i', ' ', $s) ?? $s;
    $s = preg_replace('/^Bruce Gore Step \d+\s*[:—–-]?\s*/i', '', $s) ?? $s;
    $s = preg_replace('/^' . preg_quote($brand, '/') . '\s*(?:Release\s+\d+\s*)?[:—–-]?\s*/i', '', $s) ?? $s;
    $s = preg_replace('/^(?:globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)(?:\.app)?\s*[:—–-]?\s*/i', '', $s) ?? $s;
    $s = preg_replace('/^Domain sites(?:\s+batch\s+\d+)?\s*[:—–-]?\s*/i', '', $s) ?? $s;
    $s = preg_replace('/^Play Timeline\s*:\s*/i', '', $s) ?? $s;
    $s = preg_replace('/\s*\(no sound\).*$/i', '', $s) ?? $s;
    $s = preg_replace('/\s*,\s*same setup as .+$/i', '', $s) ?? $s;
    $s = preg_replace('/\s*\bper the\s+/i', ' (', $s) ?? $s;
    if (substr_count($s, '(') > substr_count($s, ')') && str_contains($s, ' (KJV')) {
      $s .= ')';
    }
    $s = trim($s, " 	
 ,:;-–—");

    if ($allowClip) {
      // Prefer natural clause boundary (spaced dash, semicolon, or opening parenthetical).
      if (preg_match('/^(.{16,74}?)\s+[—–]\s+/', $s, $m)) {
        $s = $m[1];
      }
      elseif (preg_match('/^(.{16,74}?);\s+/', $s, $m)) {
        $s = $m[1];
      }
      elseif (preg_match('/^(.{16,68}?)\s+\(/', $s, $m)) {
        $s = $m[1];
      }
      elseif (mb_strlen($s) > 76) {
        $cut = mb_substr($s, 0, 76);
        $sp = mb_strrpos($cut, ' ');
        if ($sp !== FALSE && $sp > 24) {
          $cut = mb_substr($cut, 0, $sp);
        }
        $s = $cut;
      }
      $s = self::stripTrailingStopwords($s);
    }
    else {
      // Single-item headline: keep the full clean title without chopping mid-phrase.
      if (mb_strlen($s) > 155) {
        $cut = mb_substr($s, 0, 155);
        $sp = mb_strrpos($cut, ' ');
        $s = $sp !== FALSE && $sp > 40 ? mb_substr($cut, 0, $sp) : $cut;
        $s = self::stripTrailingStopwords($s);
      }
    }

    // Balance any stray unclosed parenthesis.
    if (substr_count($s, '(') > substr_count($s, ')')) {
      $p = strrpos($s, '(');
      if ($p !== FALSE) {
        $s = self::stripTrailingStopwords(substr($s, 0, $p));
      }
    }
    if ($s !== '' && preg_match('/^[a-z]/', $s)) {
      $s = mb_strtoupper(mb_substr($s, 0, 1)) . mb_substr($s, 1);
    }
    return trim($s, " 	
 .,:;-–—");
  }

  private static function composeHeadline(string $brand, array $titles): string {
    $n = count($titles);
    if ($n === 0) {
      return $brand . ' daily digest';
    }
    if ($n === 1) {
      $one = self::cleanTopic($titles[0], $brand, FALSE);
      if ($one === '') {
        $one = trim($titles[0]);
      }
      return mb_substr($brand . ': ' . $one, 0, 190);
    }
    $clean = [];
    $seen = [];
    foreach ($titles as $t) {
      $short = self::cleanTopic($t, $brand, TRUE);
      if ($short === '' || mb_strlen($short) < 8) {
        continue;
      }
      $key = strtolower(preg_replace('/[^a-z0-9]+/', '', $short) ?? $short);
      if (isset($seen[$key])) {
        continue;
      }
      $seen[$key] = TRUE;
      $clean[] = $short;
      if (count($clean) >= 3) {
        break;
      }
    }
    if (!$clean) {
      return $brand . ': ' . $n . ' updates';
    }
    $top = count($clean) > 2 ? array_slice($clean, 0, 2) : $clean;
    $remaining = $n - count($top);
    $tail = $remaining > 0 ? (', plus ' . $remaining . ' more') : '';
    return mb_substr($brand . ': ' . implode(' & ', $top) . $tail, 0, 220);
  }

  private static function composeDeck(string $brand, string $dateLabel, array $titles, int $wikiCount, bool $hasFraming): string {
    $n = count($titles);
    $themes = [];
    $seen = [];
    foreach ($titles as $t) {
      $c = self::cleanTopic($t, $brand, $n > 1);
      if ($c === '' || mb_strlen($c) < 8) {
        continue;
      }
      $k = strtolower(preg_replace('/[^a-z0-9]+/', '', $c) ?? $c);
      if (isset($seen[$k])) {
        continue;
      }
      $seen[$k] = TRUE;
      $themes[] = $c;
      if (count($themes) >= 3) {
        break;
      }
    }
    if ($themes) {
      if (count($themes) === 1) {
        $lead = $themes[0] . '.';
      }
      elseif (count($themes) === 2) {
        $lead = $themes[0] . ' and ' . $themes[1] . ($n > 2 ? sprintf(' (%d updates).', $n) : '.');
      }
      else {
        $lead = $themes[0] . ', ' . $themes[1] . ', and ' . $themes[2] . ($n > 3 ? sprintf(' (%d updates total).', $n) : '.');
      }
    }
    else {
      $lead = sprintf('%d update%s published for %s on %s.', $n, $n === 1 ? '' : 's', $brand, $dateLabel);
    }
    if ($wikiCount > 0) {
      $lead .= sprintf(' Includes %d reference %s linked to the map.', $wikiCount, $wikiCount === 1 ? 'entry' : 'entries');
    }
    // Attribution of interpretive readings lives naturally inside each entry's prose.
    return $lead;
  }

}
