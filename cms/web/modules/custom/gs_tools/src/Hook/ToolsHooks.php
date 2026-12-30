<?php

declare(strict_types=1);

namespace Drupal\gs_tools\Hook;

use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Url;
use Drupal\Core\Render\Markup;
use Drupal\gs_tools\PersonaLinks;
use Drupal\gs_tools\Tools;
use Drupal\node\NodeInterface;

/**
 * Theme, sitemap entries, and tidy-up on save.
 */
final class ToolsHooks {

  public function __construct(
    private readonly Tools $tools,
    private readonly RouteMatchInterface $routeMatch,
  ) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_tool_page' => ['variables' => ['tool' => [], 'ads' => [], 'more' => [], 'index_path' => '']],
      'gs_tools_index' => ['variables' => ['title_text' => '', 'intro' => '', 'groups' => [], 'ads' => [], 'app' => '']],
    ];
  }

  /**
   * Adds /tools, each live tool page and each live demo to /sitemap.xml.
   *
   * Only adds. Every landing, wiki, help and pricing entry the sitemap already
   * has (PyrateRadio included) is left exactly as it was.
   *
   * @param list<array{loc: string, lastmod: ?string}> $urls
   */
  #[Hook('gs_marketing_sitemap_alter')]
  public function sitemap(array &$urls): void {
    $seen = array_flip(array_column($urls, 'loc'));
    $add = static function (string $loc, ?int $changed) use (&$urls, &$seen): void {
      if (!isset($seen[$loc])) {
        $seen[$loc] = TRUE;
        $urls[] = ['loc' => $loc, 'lastmod' => $changed ? gmdate('Y-m-d', $changed) : NULL];
      }
    };
    try {
      $tools = $this->tools->all(TRUE);
      $latest = 0;
      foreach ($tools as $n) {
        $latest = max($latest, (int) $n->getChangedTime());
      }
      $add(Url::fromRoute('gs_tools.index')->setAbsolute()->toString(), $latest ?: NULL);
      foreach ($tools as $n) {
        $add(Url::fromRoute('gs_tools.tool', ['slug' => (string) $n->get('field_machine_name')->value])->setAbsolute()->toString(), (int) $n->getChangedTime());
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_tools')->warning('Sitemap skipped tool pages: @msg', ['@msg' => $e->getMessage()]);
    }
    try {
      $storage = \Drupal::entityTypeManager()->getStorage('node');
      $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_demo')->condition('status', 1)->sort('field_machine_name')->range(0, 1000);
      $definitions = \Drupal::service('entity_field.manager')->getFieldDefinitions('node', 'gs_demo');
      if (isset($definitions['field_noindex'])) {
        $q->condition($q->orConditionGroup()->notExists('field_noindex')->condition('field_noindex', 0));
      }
      if (isset($definitions['field_status'])) {
        $q->condition($q->orConditionGroup()->notExists('field_status')->condition('field_status', 'active'));
      }
      foreach ($storage->loadMultiple($q->execute()) as $n) {
        $add(Url::fromRoute('gs_demo.demo', ['slug' => (string) $n->get('field_machine_name')->value])->setAbsolute()->toString(), (int) $n->getChangedTime());
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_tools')->warning('Sitemap skipped demo pages: @msg', ['@msg' => $e->getMessage()]);
    }
  }

  /**
   * The browser tab title is the page's search title when it has one.
   *
   * @param array<string, mixed> $variables
   */
  #[Hook('preprocess_html')]
  public function preprocessHtml(array &$variables): void {
    $route = $this->routeMatch->getRouteName();
    $title = '';
    if ($route === 'gs_tools.tool') {
      $n = $this->tools->find((string) $this->routeMatch->getParameter('slug'));
      $title = $n ? trim((string) $n->get('field_seo_title')->value) : '';
    }
    elseif ($route === 'gs_tools.index') {
      $title = trim((string) $this->tools->settings()->get('index_seo_title'));
    }
    if ($title !== '') {
      $variables['head_title'] = ['title' => $title];
    }
  }

  /**
   * Persona landings (/l/for-<persona>) link their tool pages and demos, then
   * the full globe: search -> demo -> persona -> globe. Only adds a section;
   * the landing's own text, CTAs and wiki links (PyrateRadio included) stay.
   *
   * @param array<string, mixed> $build
   */
  #[Hook('gs_marketing_landing_alter')]
  public function landingAlter(array &$build, NodeInterface $node, string $slug): void {
    $persona = PersonaLinks::personaOf($node, $slug);
    $build['#cache']['tags'] = array_values(array_unique(array_merge($build['#cache']['tags'] ?? [], ['node_list:' . Tools::BUNDLE])));
    if ($persona === NULL) {
      return;
    }
    // The persona globe link stays on this brand. The preview app URL can be
    // the staging host, which is not where this page's visitors should go.
    $html = (new PersonaLinks($this->tools))->html($persona, '/app/');
    if ($html === '') {
      return;
    }
    $section = ['title' => (string) t('Tools and demos for you'), 'html' => Markup::create($html)];
    if (!empty($build['#sections'])) {
      $build['#sections'][] = $section;
    }
    elseif (!empty($build['#prose'])) {
      $build['#prose'] = Markup::create($build['#prose'] . '<h2>' . $section['title'] . '</h2>' . $html);
    }
    else {
      $build['#sections'] = [$section];
    }
  }

  #[Hook('node_presave')]
  public function presave(NodeInterface $node): void {
    if ($node->bundle() !== Tools::BUNDLE) {
      return;
    }
    $node->set('field_machine_name', mb_strtolower(trim((string) $node->get('field_machine_name')->value)));
    $d = trim((string) $node->get('field_seo_description')->value);
    if (mb_strlen($d) > 160) {
      $node->set('field_seo_description', rtrim(mb_substr($d, 0, 159)) . '…');
    }
  }

  /**
   * Checks the embedded-view JSON on the tool page form.
   *
   * @param array<string, mixed> $form
   */
  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    if (!in_array($form_id, ['node_gs_tool_page_form', 'node_gs_tool_page_edit_form'], TRUE) || !isset($form['field_tool_shot'])) {
      return;
    }
    $form['#validate'][] = static function (array &$form, FormStateInterface $state): void {
      $json = trim((string) $state->getValue(['field_tool_shot', 0, 'value']));
      if ($json !== '' && Tools::shot($json) === NULL) {
        $state->setErrorByName('field_tool_shot', t('The embedded globe view is not valid. It needs a "target" with lon, lat, range, heading and pitch, for example {"basemap":"marble","layers":["worldpop"],"target":{"lon":-98,"lat":39,"range":9000000,"heading":0,"pitch":-80}}.'));
      }
    };
  }

}
