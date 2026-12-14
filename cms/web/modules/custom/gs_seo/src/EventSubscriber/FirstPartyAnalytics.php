<?php

declare(strict_types=1);

namespace Drupal\gs_seo\EventSubscriber;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Routing\AdminContext;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Cookieless first-party pageview counter (off by default).
 *
 * Counts HTML GET 200 responses per day, path, referrer host and utm_source.
 * No IP address, user ID, cookie or fingerprint is stored. Admin routes and
 * obvious bots are skipped. Runs after the response is sent.
 */
final class FirstPartyAnalytics implements EventSubscriberInterface {

  private const BOTS = '/bot|crawl|spider|slurp|preview|monitor|curl|wget|python|headless|lighthouse|pagespeed/i';

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly Connection $db,
    private readonly AdminContext $adminContext,
  ) {}

  public static function getSubscribedEvents(): array {
    return [KernelEvents::TERMINATE => ['onTerminate', 0]];
  }

  public function onTerminate(TerminateEvent $event): void {
    if (!$this->configFactory->get('gs_seo.settings')->get('first_party_analytics')) {
      return;
    }
    $req = $event->getRequest();
    $res = $event->getResponse();
    if ($req->getMethod() !== 'GET' || $res->getStatusCode() !== 200 || !str_contains((string) $res->headers->get('Content-Type'), 'text/html')) {
      return;
    }
    if ($this->adminContext->isAdminRoute() || preg_match(self::BOTS, (string) $req->headers->get('User-Agent'))) {
      return;
    }
    $ref = (string) parse_url((string) $req->headers->get('Referer'), PHP_URL_HOST);
    if ($ref === $req->getHost()) {
      $ref = '(internal)';
    }
    try {
      $this->db->merge('gs_seo_hits')
        ->keys([
          'day' => gmdate('Y-m-d'),
          'path' => mb_substr($req->getPathInfo(), 0, 190),
          'ref_host' => mb_substr($ref === '' ? '(direct)' : $ref, 0, 128),
          'utm_source' => mb_substr((string) $req->query->get('utm_source', ''), 0, 64),
        ])
        ->insertFields(['hits' => 1])
        ->expression('hits', 'hits + 1')
        ->execute();
    }
    catch (\Throwable) {
      // Never break a page for analytics.
    }
  }

}
