<?php

declare(strict_types=1);

namespace Drupal\gs_core\Licence;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;
use Drupal\gs_core\Export\AppExporter;

/**
 * Builds the versioned third-party licence set the user acknowledges once.
 *
 * Sources, basemaps (including retired ones), licence terms, and a short
 * list of app libraries. Editors change the underlying records in Drupal;
 * set_version is a hash of the list, so the app re-prompts when it changes.
 */
final class LicenceRegistry {

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly StateInterface $state,
  ) {}

  /**
   * @return array{
   *   $schema: string,
   *   schema_version: int,
   *   set_version: string,
   *   updated: string,
   *   title: string,
   *   intro: string,
   *   items: list<array<string, mixed>>
   * }
   */
  public function build(): array {
    $items = [];
    foreach ($this->fromLicences() as $row) {
      $items[$row['id']] = $row;
    }
    foreach ($this->fromSources() as $row) {
      $items[$row['id']] = $row;
    }
    foreach ($this->fromBasemaps() as $row) {
      $items[$row['id']] = $row;
    }
    foreach ($this->fromLibraries() as $row) {
      $items[$row['id']] = $row;
    }
    $list = array_values($items);
    usort($list, static fn ($a, $b) => strcasecmp($a['source'], $b['source']) ?: strcmp($a['id'], $b['id']));
    $versionSource = array_map(static fn ($row) => [
      'id' => $row['id'],
      'source' => $row['source'],
      'licence' => $row['licence'],
      'url' => $row['url'],
      'terms_url' => $row['terms_url'],
      'commercial_use' => $row['commercial_use'],
      'attribution' => $row['attribution'],
      'kind' => $row['kind'],
      'free_tier_only' => $row['free_tier_only'],
    ], $list);
    $set = substr(hash('sha256', json_encode($versionSource, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)), 0, 16);
    $prev = $this->state->get('gs_core.licence_set', []);
    if (($prev['version'] ?? '') === $set && !empty($prev['updated'])) {
      $updated = (string) $prev['updated'];
    }
    else {
      $updated = gmdate('Y-m-d\TH:i:s\Z');
      $this->state->set('gs_core.licence_set', ['version' => $set, 'updated' => $updated]);
    }
    return [
      '$schema' => 'schema/acknowledgement.schema.json',
      'schema_version' => 1,
      'set_version' => $set,
      'updated' => $updated,
      'title' => 'Third-party licences',
      'intro' => 'Global Status uses data, maps and software from third parties. By continuing you acknowledge their licences and terms, including sources whose terms still need a human check. Sources marked free tier only are never offered in paid plans. This is one acknowledgement covering every third-party licence listed here. If the set of licences changes, you will be asked again.',
      'items' => $list,
    ];
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function fromLicences(): array {
    $terms = $this->etm->getStorage('taxonomy_term');
    $ids = $terms->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_license')->execute();
    $out = [];
    foreach ($terms->loadMultiple($ids) as $term) {
      $key = (string) $term->get('field_machine_name')->value;
      if ($key === '') {
        continue;
      }
      $url = AppExporter::publicUrl($term->get('field_url')->uri ?? NULL);
      $out[] = $this->row(
        'licence-' . $key,
        $term->label(),
        $key,
        $term->label(),
        $url,
        $url,
        (bool) $term->get('field_commercial_use')->value,
        $term->label() . ($url ? ' (' . $url . ')' : ''),
        'licence',
      );
    }
    return $out;
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function fromSources(): array {
    $nodes = $this->etm->getStorage('node');
    $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_data_source')->execute();
    $out = [];
    foreach ($nodes->loadMultiple($ids) as $node) {
      $key = (string) $node->get('field_machine_name')->value;
      $lic = $node->get('field_license')->entity;
      $licKey = $lic ? (string) $lic->get('field_machine_name')->value : '';
      $licLabel = $lic ? $lic->label() : 'Terms not yet checked';
      $commercial = $lic ? (bool) $lic->get('field_commercial_use')->value : FALSE;
      $url = AppExporter::publicUrl($node->get('field_docs_url')->uri ?? NULL)
        ?: (preg_match('#^https://#', (string) $node->get('field_endpoint')->value) ? (string) $node->get('field_endpoint')->value : NULL);
      $terms = $lic ? AppExporter::publicUrl($lic->get('field_url')->uri ?? NULL) : NULL;
      $note = trim(AppExporter::plain((string) $node->get('field_license_note')->value));
      $attr = $note !== '' ? $note : ($node->label() . ($licLabel ? ' — ' . $licLabel : ''));
      $out[] = $this->row(
        'source-' . ($key ?: $node->id()),
        $node->label(),
        $licKey ?: 'check-terms',
        $licLabel,
        $url,
        $terms,
        $commercial,
        $attr,
        'source',
        $node->hasField('field_free_tier_only') && (bool) $node->get('field_free_tier_only')->value,
      );
    }
    return $out;
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function fromBasemaps(): array {
    $nodes = $this->etm->getStorage('node');
    $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_basemap')->execute();
    $out = [];
    foreach ($nodes->loadMultiple($ids) as $node) {
      $key = (string) $node->get('field_machine_name')->value;
      $lic = $node->get('field_license')->entity;
      $licKey = $lic ? (string) $lic->get('field_machine_name')->value : '';
      $licLabel = $lic ? $lic->label() : 'Terms not yet checked';
      $commercial = $lic ? (bool) $lic->get('field_commercial_use')->value : FALSE;
      $terms = $lic ? AppExporter::publicUrl($lic->get('field_url')->uri ?? NULL) : NULL;
      $credit = trim(AppExporter::plain((string) $node->get('field_credit')->value));
      $attr = $credit !== '' ? $credit : ($node->label() . ($licLabel ? ' — ' . $licLabel : ''));
      $out[] = $this->row(
        'basemap-' . ($key ?: $node->id()),
        $node->label() . ' basemap',
        $licKey ?: 'check-terms',
        $licLabel,
        $terms,
        $terms,
        $commercial,
        $attr,
        'basemap',
      );
    }
    return $out;
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function fromLibraries(): array {
    $path = dirname(__DIR__, 2) . '/seed/app_libraries.json';
    $raw = is_file($path) ? json_decode((string) file_get_contents($path), TRUE) : NULL;
    $items = is_array($raw['items'] ?? NULL) ? $raw['items'] : [];
    $terms = $this->etm->getStorage('taxonomy_term');
    $out = [];
    foreach ($items as $item) {
      if (!is_array($item) || empty($item['id']) || empty($item['source'])) {
        continue;
      }
      $licKey = (string) ($item['licence'] ?? 'check-terms');
      $licLabel = $licKey;
      $commercial = FALSE;
      $termsUrl = $item['url'] ?? NULL;
      $ids = $terms->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_license')->condition('field_machine_name', $licKey)->execute();
      if ($ids) {
        $term = $terms->load(reset($ids));
        if ($term) {
          $licLabel = $term->label();
          $commercial = (bool) $term->get('field_commercial_use')->value;
          $termsUrl = AppExporter::publicUrl($term->get('field_url')->uri ?? NULL) ?: $termsUrl;
        }
      }
      $out[] = $this->row(
        (string) $item['id'],
        (string) $item['source'],
        $licKey,
        $licLabel,
        isset($item['url']) ? (string) $item['url'] : NULL,
        $termsUrl ? (string) $termsUrl : NULL,
        $commercial,
        (string) ($item['attribution'] ?? $item['source']),
        'library',
        !empty($item['free_tier_only']),
      );
    }
    return $out;
  }

  /**
   * @return array{id: string, source: string, licence: string, licence_label: string, url: ?string, terms_url: ?string, commercial_use: bool, attribution: string, kind: string}
   */
  private function row(string $id, string $source, string $licence, string $licence_label, ?string $url, ?string $terms_url, bool $commercial, string $attribution, string $kind, bool $free_tier_only = FALSE): array {
    $plain = static fn (string $s): string => html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return [
      'id' => $id,
      'source' => $plain($source),
      'licence' => $licence,
      'licence_label' => $plain($licence_label),
      'url' => $url ?: NULL,
      'terms_url' => $terms_url ?: NULL,
      'commercial_use' => $commercial,
      'attribution' => $plain($attribution),
      'kind' => $kind,
      'free_tier_only' => $free_tier_only,
    ];
  }

}
