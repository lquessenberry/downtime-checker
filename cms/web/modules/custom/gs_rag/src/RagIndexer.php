<?php

declare(strict_types=1);

namespace Drupal\gs_rag;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * Builds the public RAG chunks from Drupal content, one decision per entity.
 *
 * Reads only fields named here. Simulator parameters, ring sizes, death and
 * infection figures, endpoints, secrets and notes are never read.
 */
final class RagIndexer {

  public const STATE_PENDING = 'gs_rag.pending';
  public const STATE_LAST = 'gs_rag.last_build';

  /** @var array<int, array{name: string, machine: string, rank: int}> */
  private array $tiers = [];
  /** @var array<int, string> */
  private array $termNames = [];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Connection $db,
    private readonly StateInterface $state,
    private readonly RagPolicy $policy,
    private readonly Chunker $chunker,
    private readonly LoggerInterface $log,
  ) {}

  public function markPending(): void {
    $this->state->set(self::STATE_PENDING, TRUE);
  }

  public function isPending(): bool {
    return (bool) $this->state->get(self::STATE_PENDING, FALSE);
  }

  /**
   * Rebuilds every chunk and decision. Changed chunks only are rewritten.
   *
   * @return array<string, mixed>
   *   Stats: chunks, changed, removed, included, excluded, ms, peak_mb.
   */
  public function build(): array {
    $t0 = microtime(TRUE);
    $nodes = $this->etm->getStorage('node');
    $this->tiers = [];
    $this->termNames = [];

    // 1. Sources, providers and layers decide first; the rest depends on them.
    $badSources = [];
    $badProviders = [];
    $decisions = [];
    $chunks = [];
    $layerMap = [];
    $goodLayers = [];

    foreach ($this->ids('gs_provider') as $nid) {
      $p = $nodes->load($nid);
      $r = $this->policy->baseReason($p) ?? $this->policy->providerReason($p);
      if ($r) {
        $badProviders[$nid] = $r;
        $decisions[] = $this->decision($p, 'exclude', $r, 0);
        continue;
      }
      $c = $this->providerChunks($p);
      $decisions[] = $this->decision($p, 'include', 'allowed', count($c));
      array_push($chunks, ...$c);
    }
    $nodes->resetCache();

    $sourceInfo = [];
    foreach ($this->ids('gs_data_source') as $nid) {
      $s = $nodes->load($nid);
      $r = $this->policy->baseReason($s) ?? $this->policy->sourceReason($s);
      if ($r) {
        $badSources[$nid] = $r === 'not_active' ? 'candidate' : preg_replace('/^source_/', '', $r);
        $decisions[] = $this->decision($s, 'exclude', $r, 0);
        continue;
      }
      $sourceInfo[$nid] = [
        'name' => $s->label(),
        'provider' => $s->get('field_provider')->entity?->label() ?? '',
        'licence' => $s->get('field_license')->entity?->label() ?? '',
        'mode' => (string) $s->get('field_access_mode')->value,
        'path' => (string) $s->get('field_storage_path')->value,
      ];
      $c = $this->sourceChunks($s, $sourceInfo[$nid]);
      $decisions[] = $this->decision($s, 'include', 'allowed', count($c));
      array_push($chunks, ...$c);
    }
    $nodes->resetCache();

    $layerIds = $this->ids('gs_layer');
    foreach (array_chunk($layerIds, 100) as $batch) {
      foreach ($nodes->loadMultiple($batch) as $nid => $l) {
        $hard = array_filter($badSources, static fn ($v) => $v !== 'candidate');
        $r = $this->policy->baseReason($l) ?? $this->policy->layerReason($l, $hard);
        if ($r) {
          $decisions[] = $this->decision($l, 'exclude', $r, 0);
          continue;
        }
        [$c, $meta] = $this->layerChunks($l, $sourceInfo);
        $layerMap[$meta['key']] = $meta['card'];
        $goodLayers[$nid] = $meta['key'];
        $decisions[] = $this->decision($l, 'include', 'allowed', count($c));
        array_push($chunks, ...$c);
      }
      $nodes->resetCache();
    }

    // 2. Pins.
    foreach (array_chunk($this->ids('gs_pin'), 150) as $batch) {
      foreach ($nodes->loadMultiple($batch) as $p) {
        $r = $this->policy->baseReason($p);
        $keys = [];
        if (!$r) {
          foreach ($p->get('field_layers')->getValue() as $v) {
            if (isset($goodLayers[$v['target_id']])) {
              $keys[] = $goodLayers[$v['target_id']];
            }
          }
          if (!$keys) {
            $r = 'layers_excluded';
          }
        }
        if ($r) {
          $decisions[] = $this->decision($p, 'exclude', $r, 0);
          continue;
        }
        $c = $this->pinChunks($p, $keys, $layerMap);
        $decisions[] = $this->decision($p, 'include', 'allowed', count($c));
        array_push($chunks, ...$c);
      }
      $nodes->resetCache();
    }

    // 3. The rest of the allow-list.
    $simText = $this->simulatorZoneText();
    foreach (['gs_simulator', 'gs_sim_place', 'gs_blast_zone', 'gs_kb_article', 'gs_alert_category', 'gs_stream'] as $bundle) {
      foreach (array_chunk($this->ids($bundle), 150) as $batch) {
        foreach ($nodes->loadMultiple($batch) as $n) {
          $r = $this->policy->baseReason($n);
          if (!$r && $bundle === 'gs_stream') {
            $r = RagPolicy::blockedUrl($n->get('field_url')->uri ?? NULL) ? 'blocked_host' : NULL;
            if (!$r) {
              $ok = array_filter($n->get('field_layers')->getValue(), static fn ($v) => isset($goodLayers[$v['target_id']]));
              $r = $ok ? NULL : 'held_no_public_layer';
            }
          }
          if ($r) {
            $decisions[] = $this->decision($n, 'exclude', $r, 0);
            continue;
          }
          $c = match ($bundle) {
            'gs_simulator' => $this->simulatorChunks($n, $simText[$n->id()] ?? []),
            'gs_sim_place' => $this->simPlaceChunks($n),
            'gs_blast_zone' => $this->blastChunks($n),
            'gs_kb_article' => $this->kbChunks($n),
            'gs_alert_category' => $this->alertChunks($n),
            'gs_stream' => $this->streamChunks($n, $goodLayers),
          };
          $decisions[] = $this->decision($n, 'include', 'allowed', count($c));
          array_push($chunks, ...$c);
        }
        $nodes->resetCache();
      }
    }

    // 4. Held / denied bundles, one row each so the report can list them.
    foreach (array_keys(RagPolicy::HELD) as $bundle) {
      foreach ($this->db->query('SELECT nid, title FROM {node_field_data} WHERE type = :t', [':t' => $bundle]) as $row) {
        $decisions[] = ['node', (int) $row->nid, $bundle, mb_substr((string) $row->title, 0, 255), 'exclude', RagPolicy::HELD[$bundle], 0];
      }
    }
    foreach ($this->db->query("SELECT n.nid, n.title FROM {node_field_data} n JOIN {node__field_wiki_space} w ON w.entity_id = n.nid WHERE n.type = 'gs_wiki_page'") as $row) {
      $space = (string) $this->db->query('SELECT field_wiki_space_value FROM {node__field_wiki_space} WHERE entity_id = :i', [':i' => $row->nid])->fetchField();
      $aud = (string) $this->db->query('SELECT field_audience_value FROM {node__field_audience} WHERE entity_id = :i', [':i' => $row->nid])->fetchField();
      $reason = in_array($space, RagPolicy::EXCLUDED_WIKI_SPACES, TRUE) ? 'wiki_space_excluded' : ($aud === 'staff' ? 'staff_only' : 'bundle_not_allowed');
      $decisions[] = ['node', (int) $row->nid, 'gs_wiki_page', mb_substr((string) $row->title, 0, 255), 'exclude', $reason, 0];
    }

    // 4b. Final guard: any chunk that still names a denied source is dropped.
    $drop = [];
    $chunks = array_values(array_filter($chunks, static function ($c) use (&$drop) {
      $i = $c['item'];
      $t = RagPolicy::denyTerm($i['title'], $i['header'], $i['text'], (string) ($i['url'] ?? ''), (string) ($i['credit'] ?? ''));
      if ($t) {
        $drop[$c['nid']] = TRUE;
      }
      return !$t;
    }));
    if ($drop) {
      foreach ($decisions as &$d) {
        if ($d[0] === 'node' && isset($drop[$d[1]]) && $d[4] === 'include') {
          $d[4] = 'exclude';
          $d[5] = 'deny_term';
          $d[6] = 0;
        }
      }
      unset($d);
    }

    // 5. Write: replace decisions, upsert only changed chunks, drop the rest.
    $stats = $this->write($decisions, $chunks);
    $stats['layers'] = count($layerMap);
    $stats['ms'] = (int) round((microtime(TRUE) - $t0) * 1000);
    $stats['peak_mb'] = round(memory_get_peak_usage(TRUE) / 1048576, 1);
    $this->state->set(self::STATE_LAST, $stats + ['at' => \Drupal::time()->getRequestTime()]);
    $this->state->set('gs_rag.layer_map', $layerMap);
    $this->state->set(self::STATE_PENDING, FALSE);
    $this->log->info('RAG build: @c chunks (@ch changed, @r removed) in @ms ms', ['@c' => $stats['chunks'], '@ch' => $stats['changed'], '@r' => $stats['removed'], '@ms' => $stats['ms']]);
    return $stats;
  }

  private function write(array $decisions, array $chunks): array {
    $existing = $this->db->query('SELECT id, hash FROM {gs_rag_chunk}')->fetchAllKeyed();
    $changed = 0;
    $seen = [];
    $tx = $this->db->startTransaction();
    foreach ($chunks as $c) {
      $seen[$c['id']] = TRUE;
      if (($existing[$c['id']] ?? NULL) === $c['hash'] && !$c['_force']) {
        // Same embedded text; the stored record may still differ in metadata.
      }
      $json = json_encode($c['item'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
      $old = $this->db->query('SELECT data FROM {gs_rag_chunk} WHERE id = :i', [':i' => $c['id']])->fetchField();
      if ($old === $json) {
        continue;
      }
      $changed++;
      $this->db->merge('gs_rag_chunk')->key('id', $c['id'])->fields([
        'entity_type' => 'node', 'entity_id' => $c['nid'], 'hash' => $c['hash'], 'data' => $json,
      ])->execute();
    }
    $gone = array_diff_key($existing, $seen);
    foreach (array_chunk(array_keys($gone), 200) as $ids) {
      $this->db->delete('gs_rag_chunk')->condition('id', $ids, 'IN')->execute();
    }
    $this->db->truncate('gs_rag_decision')->execute();
    $ins = $this->db->insert('gs_rag_decision')->fields(['entity_type', 'entity_id', 'bundle', 'label', 'decision', 'reason', 'chunks']);
    $n = 0;
    foreach ($decisions as $d) {
      $ins->values($d);
      if (++$n % 300 === 0) {
        $ins->execute();
        $ins = $this->db->insert('gs_rag_decision')->fields(['entity_type', 'entity_id', 'bundle', 'label', 'decision', 'reason', 'chunks']);
      }
    }
    $ins->execute();
    // Vectors whose hash no longer exists in any chunk are dropped.
    $this->db->query('DELETE FROM {gs_rag_vector} WHERE hash NOT IN (SELECT hash FROM {gs_rag_chunk})');
    unset($tx);
    return [
      'chunks' => count($chunks), 'changed' => $changed, 'removed' => count($gone),
      'included' => count(array_filter($decisions, static fn ($d) => $d[4] === 'include')),
      'excluded' => count(array_filter($decisions, static fn ($d) => $d[4] === 'exclude')),
    ];
  }

  /** @return int[] */
  private function ids(string $bundle): array {
    return array_map('intval', $this->db->query('SELECT nid FROM {node_field_data} WHERE type = :t ORDER BY nid', [':t' => $bundle])->fetchCol());
  }

  private function decision(NodeInterface $n, string $d, string $reason, int $chunks): array {
    return ['node', (int) $n->id(), $n->bundle(), mb_substr((string) $n->label(), 0, 255), $d, $reason, $chunks];
  }

  // ---- term helpers --------------------------------------------------------

  private function term(?int $tid): string {
    if (!$tid) {
      return '';
    }
    return $this->termNames[$tid] ??= (string) ($this->etm->getStorage('taxonomy_term')->load($tid)?->label() ?? '');
  }

  /** @return array{name: string, machine: string, rank: int} */
  private function tier(?int $tid): array {
    if (!$tid) {
      return ['name' => 'Free', 'machine' => 'free', 'rank' => 0];
    }
    if (!isset($this->tiers[$tid])) {
      $t = $this->etm->getStorage('taxonomy_term')->load($tid);
      $this->tiers[$tid] = $t ? [
        'name' => $t->label(),
        'machine' => (string) $t->get('field_machine_name')->value,
        'rank' => (int) $t->get('field_rank')->value,
      ] : ['name' => 'Free', 'machine' => 'free', 'rank' => 0];
    }
    return $this->tiers[$tid];
  }

  private function txt(NodeInterface $n, string $f): string {
    return $n->hasField($f) ? trim(strip_tags((string) $n->get($f)->value)) : '';
  }

  private function clean(string $s): string {
    return trim(preg_replace('/[ \t]+/', ' ', html_entity_decode(strip_tags($s), ENT_QUOTES | ENT_HTML5)) ?? '');
  }

  /**
   * Turns one entity into chunk records.
   *
   * @param array<string, mixed> $meta
   *   Fields shared by all chunks of the entity.
   * @return array<int, array<string, mixed>>
   */
  private function make(NodeInterface $n, string $type, string $key, string $title, string $header, string $body, array $meta): array {
    $parts = $this->chunker->split($body);
    if (!$parts) {
      $parts = [''];
    }
    $out = [];
    foreach ($parts as $i => $part) {
      $h = $header . (count($parts) > 1 ? ' (part ' . ($i + 1) . ' of ' . count($parts) . ')' : '');
      $hash = Chunker::hash($h, $part);
      $out[] = [
        'id' => "$type:$key" . (count($parts) > 1 ? '#' . ($i + 1) : ''),
        'nid' => (int) $n->id(),
        'hash' => $hash,
        '_force' => FALSE,
        'item' => ['id' => "$type:$key" . (count($parts) > 1 ? '#' . ($i + 1) : ''), 'hash' => $hash, 'type' => $type, 'title' => $title, 'header' => $h, 'text' => $part] + $meta,
      ];
    }
    return $out;
  }

  private function key(NodeInterface $n): string {
    $m = $n->hasField('field_machine_name') ? (string) $n->get('field_machine_name')->value : '';
    return $m !== '' ? $m : (string) $n->id();
  }

  // ---- per bundle ----------------------------------------------------------

  private function providerChunks(NodeInterface $p): array {
    $body = trim('Provider ' . $p->label() . '. Kind: ' . str_replace('_', ' ', (string) $p->get('field_provider_kind')->value) . '. Terms: ' . $this->txt($p, 'field_terms') . '.');
    return $this->make($p, 'provider', $this->key($p), $p->label(), 'Data provider: ' . $p->label(), $body, [
      'min_tier' => 'free', 'tier_rank' => 0, 'url' => $p->get('field_url')->uri ?? NULL,
      'licence' => $p->get('field_license')->entity?->label(),
    ]);
  }

  private function sourceChunks(NodeInterface $s, array $info): array {
    $linkOnly = $info['mode'] === 'link_only';
    $body = 'Data source ' . $s->label() . ' from ' . $info['provider'] . '. Licence: ' . $info['licence'] . '. Access: ' . str_replace('_', ' ', $info['mode']) . '.';
    $lic = $this->txt($s, 'field_license_note');
    if ($lic !== '') {
      $body .= ' ' . $lic;
    }
    return $this->make($s, 'source', $this->key($s), $s->label(), 'Data source: ' . $s->label() . ' (' . $info['provider'] . ')', $body, [
      'min_tier' => 'free', 'tier_rank' => 0, 'link_only' => $linkOnly, 'licence' => $info['licence'],
      'url' => $s->get('field_docs_url')->uri ?? NULL,
    ]);
  }

  /** @return array{0: array, 1: array{key: string, card: array}} */
  private function layerChunks(NodeInterface $l, array $sourceInfo): array {
    $key = $this->key($l);
    $grp = $this->term((int) $l->get('field_layer_group')->target_id);
    $tier = $this->tier((int) $l->get('field_min_tier')->target_id);
    $sens = (string) $l->get('field_sensitivity')->value;
    $srcNames = [];
    $licences = [];
    $live = NULL;
    foreach ($l->get('field_sources')->getValue() as $v) {
      if ($i = $sourceInfo[$v['target_id']] ?? NULL) {
        $srcNames[] = $i['name'] . ($i['provider'] ? ' (' . $i['provider'] . ')' : '');
        $licences[] = $i['licence'];
        if ($live === NULL && $i['mode'] === 'server_poll' && $i['path'] !== '') {
          $live = $i['path'];
        }
      }
    }
    $desc = $this->clean($this->txt($l, 'field_description'));
    $cav = $this->clean($this->txt($l, 'field_caveat'));
    $credit = $this->clean((string) $l->get('field_credit')->value);
    $body = $desc !== '' ? $desc : ('Map layer ' . $l->label() . ' in the group ' . $grp . '.');
    if ($cav !== '') {
      $body .= "\nCaveat: " . $cav;
    }
    if ($srcNames) {
      $body .= "\nSources: " . implode('; ', array_unique($srcNames)) . '.';
    }
    if ($sens !== '' && $sens !== 'none') {
      $body .= "\nSensitivity: " . $sens . '.';
    }
    $dataMode = (string) $l->get('field_data_mode')->value;
    $card = [
      'name' => $l->label(), 'group' => $grp, 'tier' => $tier['machine'], 'tier_rank' => $tier['rank'],
      'credit' => $credit, 'credit_url' => $l->get('field_credit_url')->uri ?? NULL,
      'licence' => implode('; ', array_values(array_unique(array_filter($licences)))),
      'live_path' => $live, 'mode' => $dataMode, 'api_path' => (string) $l->get('field_api_path')->value,
      'refresh_s' => (int) $l->get('field_refresh_seconds')->value,
    ];
    $c = $this->make($l, 'layer', $key, $l->label(), 'Map layer: ' . $l->label() . ' | Group: ' . $grp . ' | Tier: ' . $tier['name'], $body, [
      'layer' => $key, 'layers' => [$key], 'group' => $grp, 'min_tier' => $tier['machine'], 'tier_rank' => $tier['rank'],
      'sensitivity' => $sens ?: 'none', 'credit' => $credit,
    ]);
    return [$c, ['key' => $key, 'card' => $card]];
  }

  private function pinChunks(NodeInterface $p, array $layerKeys, array $layerMap): array {
    $geo = $p->get('field_geo');
    $lat = $geo->isEmpty() ? NULL : round((float) $geo->lat, 4);
    $lon = $geo->isEmpty() ? NULL : round((float) $geo->lon, 4);
    $place = trim((string) $p->get('field_place')->value);
    $date = trim((string) $p->get('field_date_label')->value);
    $names = array_map(static fn ($k) => $layerMap[$k]['name'] ?? $k, $layerKeys);
    $rank = min(array_map(static fn ($k) => $layerMap[$k]['tier_rank'] ?? 0, $layerKeys));
    $tierKey = '';
    foreach ($layerKeys as $k) {
      if (($layerMap[$k]['tier_rank'] ?? 0) === $rank) {
        $tierKey = $layerMap[$k]['tier'] ?? 'free';
        break;
      }
    }
    $body = $this->clean($this->txt($p, 'field_summary'));
    $det = $this->clean($this->txt($p, 'field_details'));
    if ($det !== '') {
      $body .= "\n\n" . $det;
    }
    $sections = json_decode((string) $p->get('field_sections')->value, TRUE);
    if (is_array($sections)) {
      foreach ($sections as $s) {
        if (is_array($s) && (!empty($s['h']) || !empty($s['p']))) {
          $body .= "\n\n" . trim(($s['h'] ?? '') . ': ' . ($s['p'] ?? ''), ': ');
        }
      }
    }
    $h = 'Pin: ' . $p->label() . ($place !== '' && $place !== $p->label() ? ' | Place: ' . $place : '') . ($date !== '' ? ' | When: ' . $date : '') . ' | Layer: ' . implode(', ', $names);
    $ys = $p->get('field_year_start')->value;
    $ye = $p->get('field_year_end')->value;
    return $this->make($p, 'pin', $this->key($p), $p->label(), $h, trim($body), [
      'lat' => $lat, 'lon' => $lon, 'place' => $place ?: NULL, 'layer' => $layerKeys[0], 'layers' => $layerKeys,
      'group' => $layerMap[$layerKeys[0]]['group'] ?? '', 'min_tier' => $tierKey, 'tier_rank' => $rank,
      'years' => ($ys !== NULL && $ys !== '') ? [(int) $ys, $ye !== NULL && $ye !== '' ? (int) $ye : NULL] : NULL,
      'sensitivity' => 'none',
    ]);
  }

  /** @return array<int, string[]> simulator nid => zone text lines */
  private function simulatorZoneText(): array {
    $out = [];
    foreach (['gs_sim_ring' => 'field_zone_text', 'gs_sim_stage' => 'field_zone_text', 'gs_sim_step' => 'field_zone_text'] as $bundle => $f) {
      $rows = $this->db->query("SELECT s.field_simulator_target_id AS sim, z.{$f}_value AS t FROM {node__field_simulator} s JOIN {node__{$f}} z ON z.entity_id = s.entity_id AND z.bundle = s.bundle JOIN {node_field_data} n ON n.nid = s.entity_id WHERE s.bundle = :b AND n.status = 1 ORDER BY s.entity_id", [':b' => $bundle]);
      foreach ($rows as $r) {
        $t = $this->clean((string) $r->t);
        if ($t !== '') {
          $out[(int) $r->sim][] = $t;
        }
      }
    }
    return $out;
  }

  private function simulatorChunks(NodeInterface $n, array $zones): array {
    $tier = $this->tier((int) $n->get('field_min_tier')->target_id);
    $body = 'Simulator ' . $n->label() . '. Group: ' . $this->txt($n, 'field_sim_group') . '. Class: ' . $this->txt($n, 'field_sim_class') . '. Mode: ' . $this->txt($n, 'field_hazard_mode') . '.';
    $d = $this->clean($this->txt($n, 'field_disclaimer'));
    if ($d !== '') {
      $body .= "\nNote: " . $d;
    }
    if ($zones) {
      $body .= "\nWhat each zone or stage looks like:\n- " . implode("\n- ", array_slice(array_unique($zones), 0, 40));
    }
    return $this->make($n, 'simulator', $this->key($n), $n->label(), 'Simulator: ' . $n->label(), $body, [
      'min_tier' => $tier['machine'], 'tier_rank' => $tier['rank'], 'group' => $this->txt($n, 'field_sim_group'),
    ]);
  }

  private function simPlaceChunks(NodeInterface $n): array {
    $geo = $n->get('field_geo');
    $sim = $n->get('field_simulator')->entity;
    $body = $this->clean($this->txt($n, 'field_summary'));
    $place = trim((string) $n->get('field_place')->value);
    return $this->make($n, 'sim_place', $this->key($n), $n->label(), 'Simulator place: ' . $n->label() . ($place ? ' | ' . $place : '') . ($sim ? ' | Simulator: ' . $sim->label() : '') . ' | ' . $this->txt($n, 'field_date_label'), $body, [
      'lat' => $geo->isEmpty() ? NULL : round((float) $geo->lat, 4), 'lon' => $geo->isEmpty() ? NULL : round((float) $geo->lon, 4),
      'place' => $place ?: NULL, 'min_tier' => 'free', 'tier_rank' => 0,
    ]);
  }

  private function blastChunks(NodeInterface $n): array {
    return $this->make($n, 'blast_zone', $this->key($n), $n->label(), 'Blast zone: ' . $n->label() . ' | Effect: ' . $this->txt($n, 'field_effect'), $this->clean($this->txt($n, 'field_zone_text')), [
      'min_tier' => 'free', 'tier_rank' => 0,
    ]);
  }

  private function kbChunks(NodeInterface $n): array {
    return $this->make($n, 'help', $this->key($n), $n->label(), 'Help article: ' . $n->label() . ' | ' . $this->txt($n, 'field_kb_category'), $this->clean((string) $n->get('field_body_md')->value), [
      'min_tier' => 'free', 'tier_rank' => 0,
    ]);
  }

  private function alertChunks(NodeInterface $n): array {
    return $this->make($n, 'alert', $this->key($n), $n->label(), 'Alert category: ' . $n->label(), $this->clean((string) $n->get('field_alert_description')->value), [
      'min_tier' => 'free', 'tier_rank' => 0,
    ]);
  }

  private function streamChunks(NodeInterface $n, array $goodLayers): array {
    $geo = $n->get('field_geo');
    $keys = [];
    foreach ($n->get('field_layers')->getValue() as $v) {
      if (isset($goodLayers[$v['target_id']])) {
        $keys[] = $goodLayers[$v['target_id']];
      }
    }
    $place = trim((string) $n->get('field_place')->value);
    $body = 'Live stream link: ' . $n->label() . ($place ? ' in ' . $place : '') . '. Kind: ' . str_replace('_', ' ', (string) $n->get('field_stream_kind')->value) . '. ' . $this->txt($n, 'field_bands') . ' Opens on the provider site.';
    return $this->make($n, 'stream', $this->key($n), $n->label(), 'Stream link: ' . $n->label() . ($place ? ' | ' . $place : ''), trim($body), [
      'lat' => $geo->isEmpty() ? NULL : round((float) $geo->lat, 4), 'lon' => $geo->isEmpty() ? NULL : round((float) $geo->lon, 4),
      'place' => $place ?: NULL, 'layer' => $keys[0] ?? NULL, 'layers' => $keys, 'link_only' => TRUE,
      'url' => $n->get('field_url')->uri ?? NULL, 'min_tier' => 'free', 'tier_rank' => 0,
    ]);
  }

}
