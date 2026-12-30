<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

use Drupal\Component\Utility\Html;
use Drupal\Core\Url;
use Drupal\node\NodeInterface;

/**
 * The tools and demos a persona landing (/l/for-<persona>) links to.
 *
 * Tools are the live tool pages that list the persona (editors change that on
 * the tool page). Demos are the feature demos below, in order. Only live,
 * indexable pages are linked, so a hidden tool or demo simply drops out. No
 * crime or surveillance pages are ever listed here.
 */
final class PersonaLinks {

  /** Persona => feature demos that fit it, best first. */
  public const DEMOS = [
    'prepared-household' => ['history-storms-floods-fires', 'history-hurricanes', 'history-earthquakes'],
    'storm-spotter' => ['history-storms-floods-fires', 'history-hurricanes'],
    'aviation-space-watcher' => ['live-skies-launches', 'history-asteroids'],
    'otr-trucker' => ['history-storms-floods-fires'],
    'ham-operator' => ['radio-shack', 'live-skies-launches'],
    'radio-mesh-operator' => ['radio-shack', 'live-skies-launches'],
    'meshtastic-enthusiast' => ['radio-shack'],
    'meshcore-enthusiast' => ['radio-shack'],
    'neighborhood-watch' => ['history-storms-floods-fires'],
    'fleet-driver' => ['history-storms-floods-fires'],
    'first-responder-volunteer' => ['history-earthquakes', 'history-storms-floods-fires', 'history-hurricanes'],
    'civics-geography-teacher' => ['history-earthquakes', 'history-volcanoes', 'history-asteroids', 'history-hurricanes'],
    'newsroom-researcher' => ['history-earthquakes', 'history-hurricanes', 'history-volcanoes'],
    'county-emergency-manager' => ['history-storms-floods-fires', 'history-earthquakes', 'history-hurricanes'],
    'fleet-dispatcher' => ['live-skies-launches', 'history-hurricanes'],
    'ems-responder' => ['history-storms-floods-fires'],
    'fire-responder' => ['history-storms-floods-fires'],
    'police-responder' => ['history-storms-floods-fires'],
  ];

  public function __construct(
    private readonly Tools $tools,
  ) {}

  /**
   * @return array{tools: list<array{label: string, path: string, note: string}>, demos: list<array{label: string, url: string, path: string}>}
   */
  public function forPersona(string $persona): array {
    $tools = [];
    foreach ($this->tools->all(TRUE) as $n) {
      if (in_array($persona, Tools::lines((string) $n->get('field_tool_personas')->value), TRUE)) {
        $d = $this->tools->data($n);
        $tools[] = ['label' => (string) $d['headline'], 'path' => (string) $d['path'], 'note' => (string) $d['description']];
      }
    }
    return ['tools' => array_slice($tools, 0, 8), 'demos' => $this->tools->demos(self::DEMOS[$persona] ?? [])];
  }

  /**
   * Markdown-free HTML for the landing section, or '' when nothing fits.
   */
  public function html(string $persona, string $appUrl): string {
    $l = $this->forPersona($persona);
    if ($l['tools'] === [] && $l['demos'] === []) {
      return '';
    }
    $h = '<div class="gs-persona-next" data-gs-persona-next="' . Html::escape($persona) . '">';
    if ($l['tools']) {
      $h .= '<h3>Tools for you</h3><ul>';
      foreach ($l['tools'] as $t) {
        $h .= '<li><a href="' . Html::escape($t['path']) . '" data-gs-persona-tool>' . Html::escape($t['label']) . '</a></li>';
      }
      $h .= '</ul>';
    }
    if ($l['demos']) {
      $h .= '<h3>Watch a demo</h3><ul>';
      foreach ($l['demos'] as $d) {
        $h .= '<li><a href="' . Html::escape($d['path']) . '" data-gs-persona-demo>' . Html::escape($d['label']) . '</a></li>';
      }
      $h .= '</ul>';
    }
    if ($appUrl !== '') {
      $u = $appUrl . '?' . http_build_query(['utm_source' => 'persona', 'utm_medium' => 'landing', 'utm_campaign' => 'for-' . $persona]);
      $h .= '<p><a class="gs-landing__btn gs-landing__btn--ghost" href="' . Html::escape($u) . '" data-gs-persona-globe>Open the full globe</a></p>';
    }
    $h .= '<p><a href="' . Html::escape(Url::fromRoute('gs_tools.index')->toString()) . '">All tools</a></p>';
    return $h . '</div>';
  }

  public static function personaOf(NodeInterface $landing, string $slug): ?string {
    if ($landing->bundle() !== 'gs_landing_page' || !preg_match('/^for-([a-z0-9][a-z0-9\-]{0,100})$/', $slug, $m)) {
      return NULL;
    }
    return $m[1];
  }

}
