<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Component\Serialization\Yaml;
use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\Core\File\FileUrlGeneratorInterface;
use Drupal\Core\State\StateInterface;
use Drupal\gs_core\Export\AppExporter;
use Drupal\gs_core\Export\FieldReader;

/**
 * Builds the globalstatus.app Website View catalog from Drupal content.
 *
 * Categories are gs_wv_category terms, layer cards are gs_wv_layer nodes,
 * pictures are gs_image media and page settings live in
 * gs_web_app.globalstatus. The files in seed/globalstatus only fill an empty
 * site once and act as the fallback before that import has finished.
 */
final class WebsiteViewCatalog {

  public const CONFIG = 'gs_web_app.globalstatus';
  public const VOCAB = 'gs_wv_category';
  public const BUNDLE = 'gs_wv_layer';
  public const ENDPOINT = '/app/catalog.json';
  public const STATE_SEEDED = 'gs_web_app.globalstatus_seeded';
  public const CACHE_TAG = 'gs_web_app_catalog';
  public const TAGS = [self::CACHE_TAG, 'config:' . self::CONFIG, 'config:gs_app_data.site_catalogs', 'node_list:' . self::BUNDLE, 'node_list:gs_layer', 'taxonomy_term_list:' . self::VOCAB, 'media_list:gs_image'];
  private const CID = 'gs_web_app:globalstatus_catalog';

  private ?array $defaults = NULL;

  public function __construct(
    private readonly FieldReader $read,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly EntityTypeManagerInterface $etm,
    private readonly CacheBackendInterface $cache,
    private readonly StateInterface $state,
    private readonly ModuleExtensionList $moduleList,
    private readonly Connection $db,
    private readonly FileUrlGeneratorInterface $urls,
  ) {}

  public function isSeeded(): bool {
    return (bool) $this->state->get(self::STATE_SEEDED, FALSE);
  }

  /**
   * Page settings: saved config over the shipped defaults.
   */
  public function settings(): array {
    $this->defaults ??= Yaml::decode((string) file_get_contents($this->base() . '/config/install/' . self::CONFIG . '.yml'));
    $saved = $this->configFactory->get(self::CONFIG)->getRawData();
    unset($saved['_core']);
    $out = array_merge($this->defaults, $saved);
    foreach ($this->defaults['labels'] as $k => $v) {
      $text = trim((string) ($saved['labels'][$k] ?? ''));
      $out['labels'][$k] = $text !== '' ? $text : $v;
    }
    return $out;
  }

  /**
   * Domain-relative URL of a media item's picture, or ''.
   */
  public function pictureUrl(string $uuid): string {
    if ($uuid === '') {
      return '';
    }
    $found = $this->etm->getStorage('media')->loadByProperties(['uuid' => $uuid]);
    $media = reset($found);
    if (!$media) {
      return '';
    }
    $url = $this->relative($this->read->mediaFiles([(int) $media->id()])[(int) $media->id()]['url'] ?? '');
    $fid = $media->getSource()->getSourceFieldValue($media);
    $file = $fid ? $this->etm->getStorage('file')->load($fid) : NULL;
    $uri = $file ? (string) $file->getFileUri() : '';
    return $this->shippedPicture($uri, $url);
  }

  /**
   * The full catalog served to the map.
   */
  public function build(): array {
    if (!$this->isSeeded()) {
      return $this->fallback();
    }
    if ($this->read->includesUnpublished()) {
      return $this->fromContent();
    }
    if ($hit = $this->cache->get(self::CID)) {
      return $hit->data;
    }
    $doc = $this->fromContent();
    $this->cache->set(self::CID, $doc, Cache::PERMANENT, self::TAGS);
    return $doc;
  }

  /**
   * Rewrites the globalstatus entry of gs_app_data's site-catalogs export.
   */
  public function siteCatalog(array $base): array {
    $doc = $this->build();
    $out = array_merge($base, $doc['settings']);
    if ($doc['source'] === 'cms') {
      $names = array_column($doc['categories'], 'title', 'id');
      $out['categories'] = array_values($names);
      $out['category_count'] = count($doc['categories']);
      $out['layer_count'] = count($doc['layers']);
      $out['featured_cards'] = [];
      foreach ($doc['layers'] as $l) {
        if (!empty($l['featured'])) {
          $out['featured_cards'][] = ['key' => $l['id'], 'title' => $l['name'], 'summary' => $l['desc'], 'status' => $l['badge'] ?? (!empty($l['live']) ? $doc['settings']['labels']['live'] : ''), 'category' => $names[$l['group']], 'layer' => $l['id']];
        }
      }
      $sets = array_filter((array) ($out['datasets'] ?? []), static fn ($d) => ($d['key'] ?? '') !== 'globalstatus-catalog');
      array_unshift($sets, ['key' => 'globalstatus-catalog', 'endpoint' => self::ENDPOINT]);
      $out['datasets'] = array_values($sets);
      $out['managed_by'] = self::CONFIG;
    }
    return $out;
  }

  private function publicSettings(): array {
    $s = $this->settings();
    $bases = [];
    foreach ((array) $s['basemaps'] as $b) {
      if (!empty($b['enabled']) && self::validTiles((string) $b['url'])) {
        $bases[] = ['key' => (string) $b['key'], 'label' => (string) $b['label'], 'url' => (string) $b['url'], 'labels_url' => self::validTiles((string) ($b['labels_url'] ?? '')) ? (string) $b['labels_url'] : '', 'max_zoom' => (int) $b['max_zoom'], 'credit' => (string) ($b['credit'] ?? '')];
      }
    }
    $bases = $bases ?: array_values($this->defaults['basemaps']);
    $keys = array_column($bases, 'key');
    $out = [
      'label' => (string) $s['label'],
      'focus' => (string) $s['focus'],
      'announcement' => (string) $s['announcement'],
      'ticker_enabled' => (bool) $s['ticker_enabled'],
      'hidden_ticker' => array_values((array) $s['hidden_ticker']),
      'presentation_mode' => (bool) $s['presentation_mode'],
      'grid_default_on' => (bool) $s['grid_default_on'],
      'globe_sidebar_collapsed_on_card_launch' => (bool) $s['collapse_globe_sidebar'],
      'basemaps' => $keys,
      'basemap_defs' => $bases,
      'default_basemap' => in_array($s['default_basemap'], $keys, TRUE) ? $s['default_basemap'] : $keys[0],
      'center' => [(float) $s['center_lat'], (float) $s['center_lon']],
      'page_size' => max(3, min(60, (int) $s['page_size'])),
      'quick_count' => max(0, min(24, (int) $s['quick_count'])),
      'regions' => array_values((array) $s['regions']),
      'feeds' => array_values((array) $s['feeds']),
      'nearby_layers' => array_values((array) $s['nearby_layers']),
      'labels' => $s['labels'],
      'picture' => $this->pictureUrl((string) $s['default_picture']),
      'hidden_layers' => [],
      'layer_overrides' => (object) [],
    ];
    // Overrides an administrator saved in gs_app_data keep working.
    $override = $this->configFactory->get('gs_app_data.site_catalogs')->get('sites.globalstatus');
    foreach (is_array($override) ? $override : [] as $k => $v) {
      if ($k === 'layer_overrides') {
        $out[$k] = (object) (array) $v;
      }
      elseif (array_key_exists($k, $out)) {
        $out[$k] = $v;
      }
    }
    if (!in_array($out['default_basemap'], (array) $out['basemaps'], TRUE)) {
      $out['default_basemap'] = (string) reset($out['basemaps']);
    }
    return $out;
  }

  private function fromContent(): array {
    $r = $this->read;
    $f = static fn (string $type, string $name, string $col = 'value') => $r->single($type, 'field_wv_' . $name, $col);
    $t = [];
    foreach (['key', 'icon', 'color', 'first', 'optional'] as $n) {
      $t[$n] = $f('taxonomy_term', $n);
    }
    $n = [];
    foreach (['key', 'sub', 'summary', 'live', 'featured', 'badge', 'color', 'weight', 'kind', 'data'] as $k) {
      $n[$k] = $f('node', $k);
    }
    $n['category'] = $f('node', 'category', 'target_id');
    $n['source'] = $f('node', 'source', 'target_id');
    $t['picture'] = $f('taxonomy_term', 'picture', 'target_id');
    $n['picture'] = $f('node', 'picture', 'target_id');
    $pics = $this->pictures(array_merge(array_values($t['picture']), array_values($n['picture'])));
    $pic = static fn ($mid) => $pics[(int) $mid] ?? '';

    $terms = $r->base('taxonomy_term', self::VOCAB);
    uasort($terms, static fn ($a, $b) => [$a['weight'], $a['label']] <=> [$b['weight'], $b['label']]);
    $group = [];
    $cats = [];
    foreach ($terms as $tid => $term) {
      $key = self::slug((string) ($t['key'][$tid] ?? '')) ?: 'category-' . $tid;
      if (isset($cats[$key])) {
        continue;
      }
      $group[$tid] = $key;
      $cats[$key] = [
        'id' => $key,
        'title' => $term['label'],
        'icon' => mb_substr(trim((string) ($t['icon'][$tid] ?? '')), 0, 8) ?: '●',
        'color' => self::color($t['color'][$tid] ?? '') ?: '#60a5fa',
        'desc' => AppExporter::plain($term['description']),
        'first' => trim((string) ($t['first'][$tid] ?? '')),
        'optional' => (bool) ($t['optional'][$tid] ?? FALSE),
        'picture' => $pic($t['picture'][$tid] ?? 0),
      ];
    }

    $off = [];
    if (!empty($this->settings()['follow_globe_layers']) && array_filter($n['source'])) {
      $status = $r->single('node', 'field_status');
      foreach ($r->base('node', 'gs_layer', FALSE) as $nid => $row) {
        if (!$row['status'] || ((string) ($status[$nid] ?? '') ?: 'active') !== 'active') {
          $off[$nid] = TRUE;
        }
      }
    }

    $order = array_flip(array_keys($cats));
    $rows = [];
    foreach ($r->base('node', self::BUNDLE) as $nid => $node) {
      $key = trim((string) ($n['key'][$nid] ?? ''));
      $g = $group[(int) ($n['category'][$nid] ?? 0)] ?? NULL;
      if ($key === '' || $g === NULL || isset($rows[$key]) || isset($off[(int) ($n['source'][$nid] ?? 0)])) {
        continue;
      }
      $featured = (bool) ($n['featured'][$nid] ?? FALSE);
      $l = [
        'id' => $key,
        'attr' => (string) ($n['kind'][$nid] ?? '') ?: 'data-layer-toggle',
        'name' => $node['label'],
        'group' => $g,
        'sub' => (string) ($n['sub'][$nid] ?? ''),
        'desc' => trim((string) ($n['summary'][$nid] ?? '')),
        'picture' => $pic($n['picture'][$nid] ?? 0),
      ];
      if (!empty($n['live'][$nid])) {
        $l['live'] = TRUE;
      }
      if ($featured) {
        $l['featured'] = TRUE;
      }
      if (trim((string) ($n['badge'][$nid] ?? '')) !== '') {
        $l['badge'] = trim((string) $n['badge'][$nid]);
      }
      if ($color = self::color($n['color'][$nid] ?? '')) {
        $l['color'] = $color;
      }
      $data = trim((string) ($n['data'][$nid] ?? ''));
      if ($data !== '' && ($reg = json_decode($data)) instanceof \stdClass) {
        $l['reg'] = $reg;
      }
      $rows[$key] = [[$featured ? 0 : 1, $featured ? 0 : $order[$g], (int) ($n['weight'][$nid] ?? 10000), $nid], $l];
    }
    uasort($rows, static fn ($a, $b) => $a[0] <=> $b[0]);
    $layers = array_column(array_values($rows), 1);
    $used = array_flip(array_column($layers, 'group'));
    return [
      'schema_version' => 1,
      'source' => 'cms',
      'settings' => $this->publicSettings(),
      'categories' => array_values(array_intersect_key($cats, $used)),
      'layers' => $layers,
    ];
  }

  /**
   * Before the import has run: the shipped seed, so the page is never empty.
   */
  private function fallback(): array {
    $seed = WebsiteViewSeeder::seed($this->base());
    $img = '/' . ltrim($this->moduleList->getPath('gs_web_app'), '/') . '/seed/globalstatus/img/';
    $settings = $this->publicSettings();
    $settings['picture'] = $settings['picture'] ?: $img . 'overview.webp';
    unset($settings['hidden_layers'], $settings['layer_overrides']);
    foreach ($seed['categories'] as &$c) {
      $c['picture'] = $img . $c['id'] . '.webp';
    }
    unset($c);
    foreach ($seed['layers'] as &$l) {
      $l['picture'] = $img . 'layers/' . $l['img'] . '.webp';
      unset($l['img']);
    }
    unset($l);
    return ['schema_version' => 1, 'source' => 'seed', 'settings' => $settings] + $seed;
  }

  /**
   * Media id => URL in one query, instead of loading hundreds of entities.
   */
  private function pictures(array $mids): array {
    $mids = array_values(array_unique(array_filter(array_map('intval', $mids))));
    if (!$mids) {
      return [];
    }
    $q = $this->db->select('media__field_media_gs_image', 'i');
    $q->join('media_field_data', 'm', 'm.mid = i.entity_id');
    $q->join('file_managed', 'f', 'f.fid = i.field_media_gs_image_target_id');
    $q->addField('i', 'entity_id');
    $q->addField('f', 'uri');
    $q->condition('i.entity_id', $mids, 'IN')->condition('i.delta', 0)->condition('i.deleted', 0)->condition('m.status', 1);
    $out = [];
    foreach ($q->execute()->fetchAllKeyed() as $mid => $uri) {
      $out[(int) $mid] = $this->shippedPicture($uri, $this->relative($this->urls->generateString($uri)));
    }
    return $out;
  }


  /**
   * Seeded Website View pictures are copied into public://gs/website-view.
   * That directory lives on the environment's files volume, so a later
   * environment can have the media record without the file. When the stored
   * file is the shipped seed picture, or that copy is missing, serve the
   * picture from the module, which is in git and deploys with the code.
   * A picture an editor replaced stays on its public file URL.
   */
  private function shippedPicture(string $uri, string $url): string {
    $uri = trim($uri);
    if (!str_starts_with($uri, 'public://gs/website-view/')) {
      return $url;
    }
    $name = basename($uri);
    $seedRel = NULL;
    if ($name === 'overview.webp') {
      $seedRel = 'seed/globalstatus/img/overview.webp';
    }
    elseif (str_starts_with($name, 'category-') && str_ends_with($name, '.webp')) {
      $seedRel = 'seed/globalstatus/img/' . substr($name, strlen('category-'));
    }
    elseif (str_starts_with($name, 'layer-') && str_ends_with($name, '.webp')) {
      $seedRel = 'seed/globalstatus/img/layers/' . substr($name, strlen('layer-'));
    }
    if ($seedRel === NULL) {
      return $url;
    }
    $seed = $this->base() . '/' . $seedRel;
    if (!is_file($seed)) {
      return $url;
    }
    $public = \Drupal::service('file_system')->realpath($uri);
    if (is_string($public) && is_file($public) && hash_file('sha256', $public) !== hash_file('sha256', $seed)) {
      return $url;
    }
    return '/' . ltrim($this->moduleList->getPath('gs_web_app'), '/') . '/' . $seedRel;
  }

  /**
   * Export files are shared by every domain, so keep public files relative.
   */
  private function relative(string $url): string {
    return preg_match('#^https?://[^/]+(/sites/.+)$#', $url, $m) ? $m[1] : $url;
  }

  private function base(): string {
    return DRUPAL_ROOT . '/' . $this->moduleList->getPath('gs_web_app');
  }

  public static function color(mixed $v): string {
    $v = trim((string) $v);
    return preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $v) ? strtolower($v) : '';
  }

  public static function slug(string $v): string {
    return trim((string) preg_replace('/[^a-z0-9_-]+/', '-', strtolower(trim($v))), '-');
  }

  public static function validTiles(string $url): bool {
    return (bool) preg_match('#^(https://|/(?!/))#', $url) && str_contains($url, '{z}') && str_contains($url, '{x}') && str_contains($url, '{y}');
  }

}
