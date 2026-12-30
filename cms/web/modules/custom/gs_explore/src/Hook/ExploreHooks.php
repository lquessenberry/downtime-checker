<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Url;
use Drupal\gs_explore\ContentStore;
use Drupal\gs_explore\Flag;

/**
 * Sitemap entries for campaign pages. PyrateRadio URLs already in the sitemap stay.
 */
final class ExploreHooks {

  public function __construct(
    private readonly ContentStore $content,
    private readonly Flag $flag,
  ) {}

  /**
   * @param list<array{loc: string, lastmod: ?string}> $urls
   */
  #[Hook('gs_marketing_sitemap_alter')]
  public function sitemap(array &$urls): void {
    $override = (bool) \Drupal::config('gs_explore.settings')->get('enabled_override');
    if (!Flag::enabled(NULL, $override)) {
      return;
    }
    $seen = array_flip(array_column($urls, 'loc'));
    $add = static function (string $path) use (&$urls, &$seen): void {
      $loc = Url::fromUserInput($path)->setAbsolute()->toString();
      if (!isset($seen[$loc])) {
        $seen[$loc] = TRUE;
        $urls[] = ['loc' => $loc, 'lastmod' => NULL];
      }
    };
    foreach (['/explore', '/explore/tours', '/explore/quiz', '/explore/replay', '/explore/journeys', '/articles', '/terminal', '/explore/posters', '/puzzles'] as $path) {
      $add($path);
    }
    foreach (array_keys((array) ($this->content->all()['tours'] ?? [])) as $domain) {
      $add('/explore/tour/' . $domain);
    }
    foreach ((array) ($this->content->all()['articles'] ?? []) as $article) {
      if (is_array($article) && !empty($article['slug'])) {
        $add('/articles/' . $article['slug']);
      }
    }
    foreach ((array) ($this->content->all()['quietearth']['puzzles'] ?? []) as $puzzle) {
      if (is_array($puzzle) && !empty($puzzle['slug'])) {
        $add('/puzzles/' . $puzzle['slug']);
      }
    }
  }

}
