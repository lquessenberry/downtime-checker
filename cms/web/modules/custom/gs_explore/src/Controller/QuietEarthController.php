<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_explore\ContentStore;
use Drupal\gs_explore\EventLog;
use Drupal\gs_explore\Puzzle;
use Drupal\gs_explore\QuietEarthRenderer;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * QuietEarth campaign routes.
 */
final class QuietEarthController extends ControllerBase {

  public function __construct(
    private readonly QuietEarthRenderer $pages,
    private readonly ContentStore $content,
    private readonly EventLog $events,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      new QuietEarthRenderer($container->get('gs_explore.content')),
      $container->get('gs_explore.content'),
      $container->get('gs_explore.events'),
    );
  }

  public function terminal(Request $request) {
    $this->events->record('terminal_session', '/terminal', (string) $request->getClientIp());
    if ($request->query->get('code')) {
      $this->events->record('poster_code', '/terminal', (string) $request->getClientIp(), [], (string) $request->query->get('code'));
    }
    return $this->pages->terminal($request);
  }

  public function posters(Request $request) {
    return $this->pages->posters($request);
  }

  public function code(string $code, Request $request) {
    $this->events->record('poster_code', '/explore/code/' . $code, (string) $request->getClientIp(), [], $code);
    return $this->pages->code($code);
  }

  public function puzzles(Request $request) {
    return $this->pages->puzzles($request);
  }

  public function puzzle(string $slug, Request $request) {
    $guess = (string) $request->query->get('guess', '');
    if ($guess !== '') {
      foreach ((array) (($this->content->all()['quietearth']['puzzles'] ?? [])) as $p) {
        if (is_array($p) && ($p['slug'] ?? '') === $slug && Puzzle::solved($p, $guess)) {
          $this->events->record('puzzle_solved', '/puzzles/' . $slug, (string) $request->getClientIp(), [], $slug);
        }
      }
    }
    return $this->pages->puzzle($slug, $request);
  }

}
