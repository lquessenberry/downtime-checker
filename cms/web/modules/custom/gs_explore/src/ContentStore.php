<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleExtensionList;

/**
 * Campaign copy: Drupal config when editors have saved, otherwise the seed.
 */
final class ContentStore {

  /** @var array<string, mixed>|null */
  private ?array $data = NULL;

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly ModuleExtensionList $modules,
  ) {}

  public function seedPath(): string {
    return $this->modules->getPath('gs_explore') . '/seed/content.json';
  }

  /**
   * @return array<string, mixed>
   */
  public function all(): array {
    if ($this->data !== NULL) {
      return $this->data;
    }
    $json = trim((string) $this->configFactory->get('gs_explore.content')->get('json'));
    if ($json !== '') {
      $decoded = json_decode($json, TRUE);
      if (is_array($decoded)) {
        return $this->data = $decoded;
      }
    }
    return $this->data = self::readSeed($this->seedPath());
  }

  /**
   * @return array<string, mixed>
   */
  public static function readSeed(string $path): array {
    $raw = @file_get_contents($path);
    if ($raw === FALSE) {
      throw new \RuntimeException('Cannot read explore seed: ' . $path);
    }
    $data = json_decode($raw, TRUE, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data)) {
      throw new \RuntimeException('Explore seed must be an object.');
    }
    return $data;
  }

  public function saveJson(string $json): void {
    json_decode($json, TRUE, 512, JSON_THROW_ON_ERROR);
    $this->configFactory->getEditable('gs_explore.content')->set('json', $json)->save();
    $this->data = NULL;
  }

  public function resetToSeed(): void {
    $this->configFactory->getEditable('gs_explore.content')->set('json', '')->save();
    $this->data = NULL;
  }

  /**
   * @return array<string, mixed>|null
   */
  public function tour(string $domain): ?array {
    $tours = (array) ($this->all()['tours'] ?? []);
    $tour = $tours[$domain] ?? NULL;
    return is_array($tour) ? $tour : NULL;
  }

  /**
   * @return array<string, mixed>|null
   */
  public function article(string $slug): ?array {
    foreach ((array) ($this->all()['articles'] ?? []) as $article) {
      if (is_array($article) && ($article['slug'] ?? '') === $slug) {
        return $article;
      }
    }
    return NULL;
  }

}
