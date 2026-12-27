<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Config\ImmutableConfig;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Url;
use Drupal\gs_marketing\Landing;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;

/**
 * Reads tool pages (node bundle gs_tool_page) into plain arrays.
 *
 * The page text, steps, FAQ, embedded view, links and credits all live on the
 * node, so editors change them in Drupal. Nothing about how a tool computes its
 * numbers is stored or shown here: pages say what the tool does, not how.
 */
final class Tools {

  public const BUNDLE = 'gs_tool_page';

  /** Basemaps the embed knows (see the landing scenarios). */
  private const BASEMAPS = ['marble', 'satellite', 'dark', 'streets', 'terrain'];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Landing $landing,
    private readonly ?Markdown $markdown,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function settings(): ImmutableConfig {
    return $this->configFactory->get('gs_tools.settings');
  }

  public function find(string $slug): ?NodeInterface {
    $found = $this->etm->getStorage('node')->loadByProperties(['type' => self::BUNDLE, 'field_machine_name' => $slug]);
    $n = $found ? reset($found) : NULL;
    return ($n instanceof NodeInterface && self::isLive($n)) ? $n : NULL;
  }

  public static function isLive(NodeInterface $n): bool {
    return $n->isPublished() && ((string) $n->get('field_status')->value ?: 'active') === 'active';
  }

  /**
   * Live tool pages in index order: weight, then title.
   *
   * @param bool $indexable
   *   TRUE leaves out pages marked "Hide from search engines".
   *
   * @return list<\Drupal\node\NodeInterface>
   */
  public function all(bool $indexable = FALSE): array {
    $storage = $this->etm->getStorage('node');
    $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition('status', 1)->sort('nid')->range(0, 500)->execute();
    $out = [];
    foreach ($storage->loadMultiple($ids) as $n) {
      if (!self::isLive($n) || ($indexable && $n->hasField('field_noindex') && $n->get('field_noindex')->value)) {
        continue;
      }
      $out[] = $n;
    }
    usort($out, static function (NodeInterface $a, NodeInterface $b): int {
      $wa = $a->get('field_tool_weight')->isEmpty() ? 100 : (int) $a->get('field_tool_weight')->value;
      $wb = $b->get('field_tool_weight')->isEmpty() ? 100 : (int) $b->get('field_tool_weight')->value;
      return [$wa, mb_strtolower((string) $a->label())] <=> [$wb, mb_strtolower((string) $b->label())];
    });
    return $out;
  }

  /**
   * @return list<string>
   */
  public static function lines(string $text): array {
    $out = [];
    foreach (preg_split('/\R/', $text) ?: [] as $line) {
      $line = trim($line);
      if ($line !== '' && !str_starts_with($line, '#')) {
        $out[] = $line;
      }
    }
    return $out;
  }

  /**
   * "Title | text" per line.
   *
   * @return list<array{0: string, 1: string}>
   */
  public static function pairs(string $text, int $max = 12): array {
    $out = [];
    foreach (self::lines($text) as $line) {
      $parts = explode('|', $line, 2);
      if (count($parts) < 2 || trim($parts[0]) === '' || trim($parts[1]) === '') {
        continue;
      }
      $out[] = [mb_substr(trim($parts[0]), 0, 200), mb_substr(trim($parts[1]), 0, 1500)];
      if (count($out) >= $max) {
        break;
      }
    }
    return $out;
  }

  /**
   * Validates the embed JSON and returns a landing frame (with the camera view), or NULL.
   *
   * @return array<string, mixed>|null
   */
  public static function shot(string $json): ?array {
    $json = trim($json);
    if ($json === '') {
      return NULL;
    }
    $d = json_decode($json, TRUE);
    if (!is_array($d)) {
      return NULL;
    }
    $basemap = (string) ($d['basemap'] ?? 'marble');
    if (!in_array($basemap, self::BASEMAPS, TRUE)) {
      $basemap = 'marble';
    }
    $layers = [];
    foreach ((array) ($d['layers'] ?? []) as $l) {
      if (is_string($l) && preg_match('/^[a-z0-9][a-z0-9_\-]{0,40}$/i', $l)) {
        $layers[] = $l;
      }
    }
    $t = (array) ($d['target'] ?? []);
    foreach (['lon', 'lat', 'range', 'heading', 'pitch'] as $k) {
      if (!isset($t[$k]) || !is_numeric($t[$k])) {
        return NULL;
      }
    }
    $target = [
      'lon' => max(-180.0, min(180.0, (float) $t['lon'])),
      'lat' => max(-85.0, min(85.0, (float) $t['lat'])),
      'range' => max(1000.0, min(40000000.0, (float) $t['range'])),
      'heading' => fmod((float) $t['heading'], 360.0),
      'pitch' => max(-90.0, min(-5.0, (float) $t['pitch'])),
    ];
    return Landing::frame('tool', 'Tool view', $basemap, array_slice($layers, 0, 12), $target);
  }

  /**
   * One tool as plain data for the page, the index, the JSON-LD and llms.txt.
   *
   * @return array<string, mixed>
   */
  public function data(NodeInterface $n): array {
    $slug = (string) $n->get('field_machine_name')->value;
    $raw = trim((string) $n->get('field_body_md')->value);
    $parts = preg_split('/\R\s*\R/', $raw, 2) ?: [$raw];
    $ledeMd = trim($parts[0] ?? '');
    $restMd = trim($parts[1] ?? '');
    $headline = trim((string) $n->get('field_headline')->value) ?: (string) $n->label();
    $desc = trim((string) $n->get('field_seo_description')->value);
    $lede = self::plain($ledeMd);
    $shot = self::shot((string) $n->get('field_tool_shot')->value);
    $appUrl = $this->landing->appUrl();
    $cta = NULL;
    if ($appUrl !== '') {
      $cta = [
        'url' => $appUrl . '?' . http_build_query(['utm_source' => 'tools', 'utm_medium' => 'cta', 'utm_campaign' => $slug]),
        'label' => trim((string) $n->get('field_cta_label')->value) ?: 'Open in Full Globe',
      ];
    }
    $faq = [];
    foreach (self::pairs((string) $n->get('field_tool_faq')->value, 20) as [$q, $a]) {
      $faq[] = ['q' => $q, 'a_html' => (string) $this->markdownHtml($a), 'a_text' => self::plain($a)];
    }
    $steps = [];
    foreach (self::pairs((string) $n->get('field_tool_steps')->value, 10) as [$title, $text]) {
      $steps[] = ['title' => $title, 'html' => (string) $this->markdownHtml($text), 'text' => self::plain($text)];
    }
    $about = trim((string) $n->get('field_tool_about')->value);
    $path = Url::fromRoute('gs_tools.tool', ['slug' => $slug]);
    return [
      'slug' => $slug,
      'title' => (string) $n->label(),
      'headline' => $headline,
      'category' => trim((string) $n->get('field_tool_category')->value) ?: 'Tools',
      'seo_title' => trim((string) $n->get('field_seo_title')->value) ?: $headline,
      'description' => $desc !== '' ? $desc : mb_substr($lede, 0, 160),
      'lede' => $lede,
      'lede_html' => $ledeMd === '' ? '' : (string) $this->markdownHtml($ledeMd),
      'body_html' => $restMd === '' ? '' : (string) $this->markdownHtml($restMd),
      'steps' => $steps,
      'faq' => $faq,
      'about_html' => $about === '' ? '' : (string) $this->markdownHtml($about),
      'about_text' => self::plain($about),
      'features' => self::lines((string) $n->get('field_tool_features')->value),
      'credits' => self::lines((string) $n->get('field_tool_credits')->value),
      'embed' => $shot === NULL ? '' : $this->landing->globeEmbedUrl($shot),
      'cta' => $cta,
      'personas' => $this->personas(self::lines((string) $n->get('field_tool_personas')->value)),
      'demos' => $this->demos(self::lines((string) $n->get('field_tool_demos')->value)),
      'url' => (clone $path)->setAbsolute()->toString(),
      'path' => $path->toString(),
      'changed' => (int) $n->getChangedTime(),
      'noindex' => (bool) $n->get('field_noindex')->value,
    ];
  }

  /**
   * Persona landings (/l/for-<persona>) that exist and are live.
   *
   * @param list<string> $ids
   * @return list<array{label: string, url: string, path: string}>
   */
  public function personas(array $ids): array {
    $out = [];
    foreach (array_slice($ids, 0, 12) as $id) {
      $slug = 'for-' . strtolower($id);
      if (!preg_match('/^for-[a-z0-9][a-z0-9\-]{0,100}$/', $slug)) {
        continue;
      }
      $found = $this->etm->getStorage('node')->loadByProperties(['type' => 'gs_landing_page', 'field_machine_name' => $slug]);
      $n = $found ? reset($found) : NULL;
      if (!$n instanceof NodeInterface || !self::liveAndIndexable($n)) {
        continue;
      }
      $u = Url::fromRoute('gs_marketing.landing', ['slug' => $slug]);
      $out[] = [
        'label' => trim((string) $n->get('field_headline')->value) ?: (string) $n->label(),
        'url' => (clone $u)->setAbsolute()->toString(),
        'path' => $u->toString(),
      ];
    }
    return $out;
  }

  /**
   * Demos (/demo/<slug>) that exist and are live.
   *
   * @param list<string> $slugs
   * @return list<array{label: string, url: string, path: string}>
   */
  public function demos(array $slugs): array {
    $out = [];
    foreach (array_slice($slugs, 0, 12) as $slug) {
      $slug = strtolower($slug);
      if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,120}$/', $slug)) {
        continue;
      }
      $found = $this->etm->getStorage('node')->loadByProperties(['type' => 'gs_demo', 'field_machine_name' => $slug]);
      $n = $found ? reset($found) : NULL;
      if (!$n instanceof NodeInterface || !self::liveAndIndexable($n)) {
        continue;
      }
      $u = Url::fromRoute('gs_demo.demo', ['slug' => $slug]);
      $out[] = ['label' => (string) $n->label(), 'url' => (clone $u)->setAbsolute()->toString(), 'path' => $u->toString()];
    }
    return $out;
  }

  private static function liveAndIndexable(NodeInterface $n): bool {
    $noindex = $n->hasField('field_noindex') && $n->get('field_noindex')->value;
    return $n->isPublished() && ((string) $n->get('field_status')->value ?: 'active') === 'active' && !$noindex;
  }

  private function markdownHtml(string $text): string {
    if ($this->markdown) {
      return (string) $this->markdown->toHtml($text);
    }
    return nl2br(htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
  }

  /**
   * Markdown to one line of plain text, for descriptions and JSON-LD.
   */
  public static function plain(string $md): string {
    $t = preg_replace('/\[([^\]]+)\]\([^)]*\)/', '$1', $md) ?? $md;
    $t = preg_replace('/\*+|\x60+/', '', $t) ?? $t;
    $t = preg_replace('/^[#>\-\s]+/m', '', $t) ?? $t;
    $t = html_entity_decode(strip_tags($t), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace('/\s+/u', ' ', $t) ?? $t);
  }

}
