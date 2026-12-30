<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

use Drupal\Core\Extension\ModuleHandlerInterface;

/**
 * Indexes public DAM metadata into Meilisearch when gs_search is present.
 *
 * Does not change gs_search query filters. Restricted media is omitted.
 */
final class SearchBridge {

  public function __construct(
    private readonly ModuleHandlerInterface $modules,
  ) {}

  /**
   * @param array<string, mixed> $asset
   */
  public function indexAsset(array $asset): void {
    $doc = SearchDoc::build($asset, FALSE);
    if ($doc === NULL) {
      $this->deleteAsset($asset);
      return;
    }
    if (!$this->modules->moduleExists('gs_search') || !\Drupal::hasService('gs_search.meili_client')) {
      return;
    }
    try {
      $client = \Drupal::service('gs_search.meili_client');
      if (!method_exists($client, 'isConfigured') || !$client->isConfigured()) {
        return;
      }
      if (method_exists($client, 'addDocuments')) {
        $client->addDocuments('gs_content', [$doc]);
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_dam')->warning('Media search index skipped: @m', ['@m' => $e->getMessage()]);
    }
  }

  /**
   * @param array<string, mixed> $asset
   */
  public function deleteAsset(array $asset): void {
    if (!$this->modules->moduleExists('gs_search') || !\Drupal::hasService('gs_search.meili_client')) {
      return;
    }
    try {
      $client = \Drupal::service('gs_search.meili_client');
      $id = 'gs_media__' . Policy::hashPrefix((string) ($asset['sha256'] ?? ''));
      if (method_exists($client, 'deleteDocument')) {
        $client->deleteDocument('gs_content', $id);
      }
    }
    catch (\Throwable $e) {
      // Search is optional.
    }
  }

}
