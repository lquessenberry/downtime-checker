<?php

declare(strict_types=1);

namespace Drupal\gs_core\Export;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Entity\Sql\SqlEntityStorageInterface;

/**
 * Bulk field reads for the export: one SELECT per field, no entity loads.
 *
 * Loading 2,800 pin nodes through the entity API costs seconds and hundreds of
 * MB; the export only needs raw values, so it reads each field's dedicated
 * table once and keys the rows by entity id. O(rows) per field, no N+1.
 */
final class FieldReader {

  /**
   * Preview builds (gs_preview) also read unpublished drafts. Only ever set
   * for the duration of one in-memory build; never while writing the export.
   */
  private bool $includeUnpublished = FALSE;

  public function __construct(
    private readonly Connection $db,
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  /**
   * Runs $build with unpublished rows included, then restores the default.
   *
   * @template T
   * @param callable(): T $build
   * @return T
   */
  public function withUnpublished(callable $build): mixed {
    $prev = $this->includeUnpublished;
    $this->includeUnpublished = TRUE;
    try {
      return $build();
    }
    finally {
      $this->includeUnpublished = $prev;
    }
  }

  public function includesUnpublished(): bool {
    return $this->includeUnpublished;
  }

  /**
   * Published base rows for a bundle: id => [id, label, status, weight?].
   *
   * @return array<int, array<string, mixed>>
   */
  public function base(string $entity_type, string $bundle, bool $published_only = TRUE): array {
    $published_only = $published_only && !$this->includeUnpublished;
    if ($entity_type === 'node') {
      $q = $this->db->select('node_field_data', 'b')
        ->fields('b', ['nid', 'title', 'status', 'changed'])
        ->condition('b.type', $bundle)
        ->condition('b.default_langcode', 1);
      if ($published_only) {
        $q->condition('b.status', 1);
      }
      $out = [];
      foreach ($q->execute() as $r) {
        $out[(int) $r->nid] = ['id' => (int) $r->nid, 'label' => (string) $r->title, 'status' => (int) $r->status, 'changed' => (int) $r->changed];
      }
      return $out;
    }
    if ($entity_type === 'taxonomy_term') {
      $q = $this->db->select('taxonomy_term_field_data', 'b')
        ->fields('b', ['tid', 'name', 'status', 'weight', 'description__value', 'changed'])
        ->condition('b.vid', $bundle)
        ->condition('b.default_langcode', 1);
      if ($published_only) {
        $q->condition('b.status', 1);
      }
      $q->leftJoin('taxonomy_term__parent', 'p', 'p.entity_id = b.tid');
      $q->addField('p', 'parent_target_id', 'parent');
      $out = [];
      foreach ($q->execute() as $r) {
        $out[(int) $r->tid] = [
          'id' => (int) $r->tid, 'label' => (string) $r->name, 'status' => (int) $r->status,
          'weight' => (int) $r->weight, 'description' => (string) ($r->description__value ?? ''),
          'parent' => (int) ($r->parent ?? 0), 'changed' => (int) $r->changed,
        ];
      }
      return $out;
    }
    throw new \InvalidArgumentException("Unsupported entity type $entity_type");
  }

  /**
   * Values of one field for every entity of a type: id => [delta => value].
   *
   * $column is the field property ('value', 'target_id', 'uri', 'lat'...).
   * Pass several columns as an array to get [delta => [prop => value]].
   *
   * @return array<int, array<int, mixed>>
   */
  public function values(string $entity_type, string $field, string|array $column = 'value'): array {
    $storage = $this->etm->getStorage($entity_type);
    if (!$storage instanceof SqlEntityStorageInterface) {
      return [];
    }
    $defs = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions($entity_type);
    if (!isset($defs[$field])) {
      return [];
    }
    $mapping = $storage->getTableMapping();
    $table = $mapping->getDedicatedDataTableName($defs[$field]);
    if (!$this->db->schema()->tableExists($table)) {
      return [];
    }
    $cols = $mapping->getColumnNames($field);
    $want = (array) $column;
    $q = $this->db->select($table, 't')->fields('t', ['entity_id', 'delta']);
    foreach ($want as $prop) {
      if (isset($cols[$prop])) {
        $q->addField('t', $cols[$prop], $prop);
      }
    }
    $q->condition('t.deleted', 0)->orderBy('t.entity_id')->orderBy('t.delta');
    $out = [];
    foreach ($q->execute()->fetchAll(\PDO::FETCH_ASSOC) as $r) {
      $id = (int) $r['entity_id'];
      $out[$id][(int) $r['delta']] = is_array($column) ? array_intersect_key($r, array_flip($want)) : ($r[$column] ?? NULL);
    }
    return $out;
  }

  /**
   * First value of a field per entity: id => value.
   *
   * @return array<int, mixed>
   */
  public function single(string $entity_type, string $field, string $column = 'value'): array {
    $out = [];
    foreach ($this->values($entity_type, $field, $column) as $id => $deltas) {
      $out[$id] = reset($deltas);
    }
    return $out;
  }

  /**
   * Media id => absolute-path URL of its source file (image or video).
   *
   * @return array<int, array{url: string, mime: string, name: string}>
   */
  public function mediaFiles(array $mids): array {
    $mids = array_values(array_unique(array_filter(array_map('intval', $mids))));
    if (!$mids) {
      return [];
    }
    $out = [];
    $gen = \Drupal::service('file_url_generator');
    foreach ($this->etm->getStorage('media')->loadMultiple($mids) as $media) {
      if (!$media->isPublished()) {
        continue;
      }
      $fid = $media->getSource()->getSourceFieldValue($media);
      $file = $fid ? $this->etm->getStorage('file')->load($fid) : NULL;
      if ($file) {
        $out[(int) $media->id()] = [
          'url' => $gen->generateString($file->getFileUri()),
          'mime' => (string) $file->getMimeType(),
          'name' => (string) $media->label(),
        ];
      }
    }
    return $out;
  }

}
