<?php

declare(strict_types=1);

namespace Drupal\gs_tools\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Render\Markup;
use Drupal\Core\Url;
use Drupal\gs_tools\AdGate;
use Drupal\gs_tools\Schema;
use Drupal\gs_tools\Tools;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * /tools (the hub) and /tools/{slug} (one tool per page).
 */
final class ToolsController extends ControllerBase {

  public function __construct(
    private readonly Tools $tools,
    private readonly AdGate $ads,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_tools.tools'), $container->get('gs_tools.ads'));
  }

  public function indexTitle(): string {
    return (string) $this->tools->settings()->get('index_title');
  }

  public function toolTitle(string $slug): string {
    $n = $this->tools->find($slug);
    if (!$n) {
      throw new NotFoundHttpException();
    }
    return trim((string) $n->get('field_headline')->value) ?: (string) $n->label();
  }

  public function index(): array {
    $cfg = $this->tools->settings();
    $home = Url::fromRoute('<front>')->setAbsolute()->toString();
    $self = Url::fromRoute('gs_tools.index')->setAbsolute()->toString();
    $all = [];
    $groups = [];
    foreach ($this->tools->all() as $n) {
      $d = $this->tools->data($n);
      $all[] = $d;
      $groups[$d['category']][] = ['headline' => $d['headline'], 'description' => $d['description'], 'path' => $d['path'], 'slug' => $d['slug']];
    }
    $title = trim((string) $cfg->get('index_seo_title')) ?: (string) $cfg->get('index_title');
    $desc = trim((string) $cfg->get('index_seo_description'));
    $build = [
      '#theme' => 'gs_tools_index',
      '#title_text' => (string) $cfg->get('index_title'),
      '#intro' => (string) $cfg->get('index_intro'),
      '#groups' => $groups,
      '#ads' => $this->ads->slots('index'),
      '#app' => \Drupal::service('gs_marketing.landing')->globeUrl(),
    ];
    $this->decorate($build, $title, $desc, $self, FALSE, Schema::index(array_values(array_filter($all, static fn ($d) => !$d['noindex'])), (string) $cfg->get('index_title'), $desc, $self, $home), ['node_list:' . Tools::BUNDLE]);
    return $build;
  }

  public function tool(string $slug): array {
    $n = $this->tools->find($slug);
    if (!$n) {
      throw new NotFoundHttpException();
    }
    $d = $this->tools->data($n);
    $home = Url::fromRoute('<front>')->setAbsolute()->toString();
    $index = Url::fromRoute('gs_tools.index')->setAbsolute()->toString();
    $more = [];
    foreach ($this->tools->all() as $other) {
      if ($other->id() !== $n->id()) {
        $o = $this->tools->data($other);
        $more[] = ['headline' => $o['headline'], 'path' => $o['path'], 'description' => $o['description']];
      }
    }
    $build = [
      '#theme' => 'gs_tool_page',
      '#tool' => $d,
      '#ads' => $this->ads->slots('tool-' . $slug),
      '#more' => $more,
      '#index_path' => Url::fromRoute('gs_tools.index')->toString(),
    ];
    $this->decorate($build, $d['seo_title'], $d['description'], $d['url'], $d['noindex'], Schema::tool($d, $home, $index), array_merge($n->getCacheTags(), ['node_list:' . Tools::BUNDLE]));
    return $build;
  }

  /**
   * Meta tags, canonical link, JSON-LD and cache metadata.
   *
   * @param array<string, mixed> $build
   * @param array<string, mixed> $jsonld
   * @param list<string> $tags
   */
  private function decorate(array &$build, string $title, string $desc, string $self, bool $noindex, array $jsonld, array $tags): void {
    $build['#attached']['library'][] = 'gs_tools/tools';
    $head = [
      ['og:title', 'property', $title], ['og:type', 'property', 'website'], ['og:url', 'property', $self],
      ['og:site_name', 'property', Schema::ORG], ['twitter:card', 'name', 'summary'], ['twitter:title', 'name', $title],
    ];
    if ($desc !== '') {
      $head[] = ['description', 'name', $desc];
      $head[] = ['og:description', 'property', $desc];
      $head[] = ['twitter:description', 'name', $desc];
    }
    if ($noindex) {
      $head[] = ['robots', 'name', 'noindex, nofollow'];
    }
    foreach ($head as $i => [$key, $attr, $value]) {
      $build['#attached']['html_head'][] = [['#tag' => 'meta', '#attributes' => [$attr => $key, 'content' => $value]], 'gs_tools_' . $i];
    }
    $build['#attached']['html_head'][] = [[
      '#type' => 'html_tag', '#tag' => 'script', '#attributes' => ['type' => 'application/ld+json'],
      '#value' => Markup::create(Schema::encode($jsonld)),
    ], 'gs_tools_jsonld'];
    $build['#attached']['html_head_link'][] = [['rel' => 'canonical', 'href' => $self], TRUE];
    $uid = (int) $this->currentUser()->id();
    $build['#cache'] = [
      'tags' => array_merge($tags, ['node_list:gs_landing_page', 'node_list:gs_demo', 'config:gs_tools.settings'], $uid ? ['user:' . $uid] : []),
      'contexts' => ['url.path', 'user'],
    ];
  }

}
