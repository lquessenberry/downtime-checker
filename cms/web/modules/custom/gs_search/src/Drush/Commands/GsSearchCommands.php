<?php

declare(strict_types=1);

namespace Drupal\gs_search\Drush\Commands;

use Drupal\gs_search\ContentImporter;
use Drupal\gs_search\SearchDocumentBuilder;
use Drupal\gs_search\SearchIndexer;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Drush CLI commands for importing and indexing Global Status content.
 */
final class GsSearchCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_search.indexer')]
    private readonly SearchIndexer $indexer,
    #[Autowire(service: 'gs_search.importer')]
    private readonly ContentImporter $importer,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs-search:setup', aliases: ['gss-setup'])]
  #[CLI\Help(description: 'Create and configure Meilisearch indexes (gs_content, gs_site_pages).')]
  public function setup(): void {
    $res = $this->indexer->setupIndexes();
    $this->io()->writeln(json_encode($res, JSON_PRETTY_PRINT));
  }

  #[CLI\Command(name: 'gs-search:load-layer-domains', aliases: ['gss-domains'])]
  #[CLI\Option(name: 'file', description: 'Path to layer_domains.json')]
  public function loadLayerDomains(array $options = ['file' => '']): void {
    $file = (string) ($options['file'] ?? '');
    if ($file === '' || !is_readable($file)) {
      throw new \InvalidArgumentException('Unreadable file: ' . $file);
    }
    $data = json_decode((string) file_get_contents($file), TRUE);
    if (!is_array($data)) {
      throw new \RuntimeException('Invalid JSON in ' . $file);
    }
    \Drupal::state()->set(SearchDocumentBuilder::STATE_LAYER_DOMAINS, $data);
    $this->io()->success('Loaded layer->domains map: ' . count($data) . ' layers');
  }

  #[CLI\Command(name: 'gs-search:import', aliases: ['gss-import'])]
  #[CLI\Option(name: 'kind', description: 'Entity kind: pin, bible_scene, or site_page')]
  #[CLI\Option(name: 'file', description: 'Path to extracted JSON array file')]
  #[CLI\Option(name: 'batch', description: 'Batch size (default 100)')]
  public function import(array $options = ['kind' => 'pin', 'file' => '', 'batch' => 100]): void {
    $file = (string) ($options['file'] ?? '');
    if ($file === '' || !is_readable($file)) {
      throw new \InvalidArgumentException('Unreadable file: ' . $file);
    }
    $items = json_decode((string) file_get_contents($file), TRUE);
    if (!is_array($items)) {
      throw new \RuntimeException('Invalid JSON array in ' . $file);
    }
    $res = $this->importer->import((string) $options['kind'], $items, (int) ($options['batch'] ?? 100));
    $this->io()->writeln(json_encode($res));
  }

  #[CLI\Command(name: 'gs-search:reindex', aliases: ['gss-reindex'])]
  #[CLI\Option(name: 'bundle', description: 'Specific bundle or all')]
  #[CLI\Option(name: 'batch', description: 'Batch size (default 200)')]
  public function reindex(array $options = ['bundle' => 'all', 'batch' => 200]): void {
    $res = $this->indexer->reindex((string) ($options['bundle'] ?? 'all'), (int) ($options['batch'] ?? 200));
    $this->io()->writeln(json_encode($res, JSON_PRETTY_PRINT));
  }

  #[CLI\Command(name: 'gs-search:sync-queue', aliases: ['gss-sync'])]
  #[CLI\Option(name: 'limit', description: 'Max items to drain from queue')]
  public function syncQueue(array $options = ['limit' => 200]): void {
    $res = $this->indexer->processQueue((int) ($options['limit'] ?? 200));
    $this->io()->writeln(json_encode($res));
  }

  #[CLI\Command(name: 'gs-search:verify', aliases: ['gss-verify'])]
  public function verify(): void {
    $res = $this->indexer->verify();
    $this->io()->writeln(json_encode($res, JSON_PRETTY_PRINT));
  }

}
