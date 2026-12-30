<?php

declare(strict_types=1);

namespace Drupal\gs_support\Controller;

use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public help site and wiki, rendered from gs_kb_article and gs_wiki_page.
 */
final class PortalController extends ControllerBase {

  private const BUNDLE = ['help' => 'gs_kb_article', 'wiki' => 'gs_wiki_page'];

  public function __construct(private readonly Markdown $markdown) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_support.markdown'));
  }

  public function helpIndex(): array {
    return $this->index('gs_kb_article', 'field_kb_category', 'gs_support.help_article',
      $this->t('Short answers about the globe, its layers and your account.'));
  }

  public function wikiIndex(): array {
    return $this->index('gs_wiki_page', 'field_wiki_space', 'gs_support.wiki_page',
      $this->t('Reference pages: analog radio (PyrateRadio), the product, and how we run it.'));
  }

  public function helpArticle(string $slug): array {
    return $this->page($this->load('gs_kb_article', $slug), 'gs_support.help');
  }

  public function wikiPage(string $slug): array {
    return $this->page($this->load('gs_wiki_page', $slug), 'gs_support.wiki');
  }

  public function title(string $slug, string $kind = 'help'): string {
    $node = $this->find(self::BUNDLE[$kind] ?? 'gs_kb_article', $slug);
    return $node ? $node->label() : (string) $this->t('Not found');
  }

  private function find(string $bundle, string $slug): ?NodeInterface {
    $ids = $this->entityTypeManager()->getStorage('node')->getQuery()
      ->accessCheck(TRUE)
      ->condition('type', $bundle)
      ->condition('status', 1)
      ->condition('field_machine_name', $slug)
      ->range(0, 1)->execute();
    $node = $ids ? $this->entityTypeManager()->getStorage('node')->load(reset($ids)) : NULL;
    return $node instanceof NodeInterface ? $node : NULL;
  }

  private function load(string $bundle, string $slug): NodeInterface {
    $node = $this->find($bundle, $slug);
    if (!$node) {
      throw new NotFoundHttpException();
    }
    if (!$node->access('view')) {
      throw new AccessDeniedHttpException();
    }
    return $node;
  }

  private function page(NodeInterface $node, string $back): array {
    $build = [
      '#type' => 'container',
      '#attributes' => ['class' => ['gs-portal', 'gs-portal--page']],
      'body' => ['#markup' => $this->markdown->toHtml((string) $node->get('field_body_md')->value)],
      'footer' => [
        '#type' => 'container',
        '#attributes' => ['class' => ['gs-portal__footer']],
        'back' => Link::fromTextAndUrl($this->t('All pages'), Url::fromRoute($back))->toRenderable(),
        'contact' => ['#markup' => ' · '],
        'ask' => Link::fromTextAndUrl($this->t('Contact support'), Url::fromRoute('gs_support.request'))->toRenderable(),
      ],
    ];
    if ($node->hasField('field_url') && !$node->get('field_url')->isEmpty()) {
      $build['source'] = [
        '#type' => 'html_tag', '#tag' => 'p', '#attributes' => ['class' => ['gs-portal__source']],
        'link' => Link::fromTextAndUrl($this->t('Original source'), Url::fromUri($node->get('field_url')->uri))->toRenderable(),
      ];
    }
    $build['#attached']['library'][] = 'gs_support/portal';
    CacheableMetadata::createFromObject($node)->addCacheContexts(['user.permissions'])->applyTo($build);
    return $build;
  }

  private function index(string $bundle, string $section_field, string $route, $lede): array {
    $storage = $this->entityTypeManager()->getStorage('node');
    $ids = $storage->getQuery()->accessCheck(TRUE)
      ->condition('type', $bundle)->condition('status', 1)
      ->sort('field_weight')->sort('title')->execute();
    $field = $this->entityTypeManager()->getStorage('field_storage_config')->load('node.' . $section_field);
    $labels = $field ? (array) $field->getSetting('allowed_values') : [];
    $sections = [];
    foreach ($storage->loadMultiple($ids) as $node) {
      if (!$node->access('view')) {
        continue;
      }
      $sec = (string) $node->get($section_field)->value;
      $item = Link::fromTextAndUrl($node->label(), Url::fromRoute($route, ['slug' => $node->get('field_machine_name')->value]))->toRenderable();
      if ($node->get('field_audience')->value === 'staff') {
        $item['#suffix'] = ' <span class="gs-portal__badge">' . $this->t('staff') . '</span>';
      }
      $sections[$sec][] = $item;
    }
    $build = [
      '#type' => 'container',
      '#attributes' => ['class' => ['gs-portal', 'gs-portal--index']],
      'lede' => ['#type' => 'html_tag', '#tag' => 'p', '#value' => $lede],
    ];
    foreach ($labels as $key => $label) {
      if (empty($sections[$key])) {
        continue;
      }
      $build[$key] = ['#theme' => 'item_list', '#title' => $label, '#items' => $sections[$key]];
    }
    $build['ask'] = Link::fromTextAndUrl($this->t("Can't find it? Contact support"), Url::fromRoute('gs_support.request'))->toRenderable();
    $build['#attached']['library'][] = 'gs_support/portal';
    $build['#cache'] = ['tags' => ['node_list:' . $bundle], 'contexts' => ['user.permissions', 'user.node_grants:view']];
    return $build;
  }

}
