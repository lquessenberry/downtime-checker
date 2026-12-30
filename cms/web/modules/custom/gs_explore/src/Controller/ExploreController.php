<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_explore\ContentStore;
use Drupal\gs_explore\EventLog;
use Drupal\gs_explore\PageRenderer;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public explore, tour, quiz, replay, journeys and article pages.
 */
final class ExploreController extends ControllerBase {

  public function __construct(
    private readonly PageRenderer $pages,
    private readonly ContentStore $content,
    private readonly EventLog $events,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      new PageRenderer($container->get('gs_explore.content')),
      $container->get('gs_explore.content'),
      $container->get('gs_explore.events'),
    );
  }

  public function hub(Request $request) {
    $this->events->record('hub_view', '/explore', (string) $request->getClientIp());
    return $this->pages->hub($request);
  }

  public function tours(Request $request) {
    return $this->pages->tours($request);
  }

  public function tour(string $domain, Request $request) {
    if (!$this->content->tour($domain)) {
      throw new NotFoundHttpException();
    }
    $this->events->record(((int) $request->query->get('stop', 0) === 0) ? 'tour_start' : 'tour_start', '/explore/tour/' . $domain, (string) $request->getClientIp(), [], $domain);
    $tour = $this->content->tour($domain);
    $stops = (array) ($tour['stops'] ?? []);
    if ((int) $request->query->get('stop', 0) >= max(0, count($stops) - 1) && count($stops) > 0) {
      $this->events->record('tour_complete', '/explore/tour/' . $domain, (string) $request->getClientIp(), [], $domain);
    }
    return $this->pages->tour($domain, $request);
  }

  public function quiz(Request $request) {
    $this->events->record('quiz_start', '/explore/quiz', (string) $request->getClientIp());
    return $this->pages->quiz($request);
  }

  public function yourMap(Request $request) {
    $this->events->record('quiz_complete', '/explore/your-map', (string) $request->getClientIp());
    $this->events->record('form_view', '/explore/your-map', (string) $request->getClientIp());
    return $this->pages->yourMap($request);
  }

  public function replay(Request $request) {
    return $this->pages->replay($request);
  }

  public function journeys(Request $request) {
    return $this->pages->journeys($request);
  }

  public function articles(Request $request) {
    return $this->pages->articles($request);
  }

  public function article(string $slug, Request $request) {
    if (!$this->content->article($slug)) {
      throw new NotFoundHttpException();
    }
    return $this->pages->article($slug, $request);
  }

  public function printTour(string $domain) {
    return $this->pages->printTour($domain);
  }

}
