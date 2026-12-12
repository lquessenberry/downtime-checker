<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

use Drupal\Core\Entity\EntityTypeManagerInterface;

/**
 * Creates the seed tool pages (seed/tools.json) that do not exist yet.
 *
 * Never updates a page that exists: editors own the text after the first run.
 */
final class Seeder {

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  /**
   * @return array<string, mixed>
   */
  public static function seed(): array {
    $file = dirname(__DIR__) . '/seed/tools.json';
    $d = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : [];
    return is_array($d) ? $d : [];
  }

  /**
   * @return list<string>
   *   Machine names created this run.
   */
  public function run(): array {
    $made = [];
    $storage = $this->etm->getStorage('node');
    foreach ((self::seed()['items'] ?? []) as $item) {
      $id = (string) ($item['id'] ?? '');
      if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,120}$/', $id) || $storage->loadByProperties(['type' => Tools::BUNDLE, 'field_machine_name' => $id])) {
        continue;
      }
      $n = $storage->create(['type' => Tools::BUNDLE]);
      $n->setTitle(mb_substr((string) ($item['label'] ?? $id), 0, 250));
      $n->set('field_machine_name', $id);
      $n->set('field_headline', mb_substr((string) ($item['headline'] ?? ''), 0, 250));
      $n->set('field_tool_category', mb_substr((string) ($item['category'] ?? ''), 0, 120));
      $n->set('field_body_md', (string) ($item['body'] ?? ''));
      $n->set('field_tool_steps', implode("\n", array_map('strval', (array) ($item['steps'] ?? []))));
      $n->set('field_tool_faq', implode("\n", array_map('strval', (array) ($item['faq'] ?? []))));
      $n->set('field_tool_about', (string) ($item['about'] ?? ''));
      $n->set('field_tool_features', implode("\n", array_map('strval', (array) ($item['features'] ?? []))));
      $n->set('field_tool_shot', json_encode($item['shot'] ?? new \stdClass(), JSON_UNESCAPED_SLASHES));
      $n->set('field_tool_personas', implode("\n", array_map('strval', (array) ($item['personas'] ?? []))));
      $n->set('field_tool_demos', implode("\n", array_map('strval', (array) ($item['demos'] ?? []))));
      $n->set('field_tool_credits', implode("\n", array_map('strval', (array) ($item['credits'] ?? []))));
      $n->set('field_tool_weight', (int) ($item['weight'] ?? 10));
      $n->set('field_cta_label', mb_substr((string) ($item['cta_label'] ?? 'Open in Full Globe'), 0, 250));
      $n->set('field_seo_title', mb_substr((string) ($item['seo_title'] ?? ''), 0, 250));
      $n->set('field_seo_description', mb_substr((string) ($item['seo_description'] ?? ''), 0, 160));
      $n->set('field_status', 'active');
      $n->set('field_noindex', FALSE);
      $n->setPublished();
      $n->setOwnerId(1);
      $n->save();
      $made[] = $id;
    }
    return $made;
  }

}
