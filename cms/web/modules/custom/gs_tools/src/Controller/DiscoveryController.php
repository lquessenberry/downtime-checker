<?php

declare(strict_types=1);

namespace Drupal\gs_tools\Controller;

use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Cache\CacheableResponse;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_tools\Discovery;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * /robots.txt, /llms.txt and /llms-full.txt, built from Drupal content.
 *
 * Core's static web/robots.txt is removed at image build (see the Dockerfile),
 * so this route answers instead.
 */
final class DiscoveryController extends ControllerBase {

  public function __construct(private readonly Discovery $discovery) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_tools.discovery'));
  }

  private function text(string $body, array $tags): CacheableResponse {
    $r = new CacheableResponse($body, 200, [
      'Content-Type' => 'text/plain; charset=utf-8',
      'X-Content-Type-Options' => 'nosniff',
      'Cache-Control' => 'public, max-age=3600',
    ]);
    $r->addCacheableDependency((new CacheableMetadata())->setCacheTags(array_merge(['config:gs_tools.settings'], $tags))->setCacheContexts(['url.site']));
    return $r;
  }

  public function robots(Request $request): CacheableResponse {
    return $this->text($this->discovery->robots($request->getHost(), $request->getSchemeAndHttpHost()), []);
  }

  public function llms(Request $request): CacheableResponse {
    return $this->text($this->discovery->llms($request->getSchemeAndHttpHost()), ['node_list:gs_tool_page', 'node_list:gs_landing_page', 'node_list:gs_demo', 'node_list:gs_wiki_page', 'node_list:gs_kb_article']);
  }

  public function llmsFull(Request $request): CacheableResponse {
    return $this->text($this->discovery->llmsFull($request->getSchemeAndHttpHost()), ['node_list:gs_tool_page']);
  }

}
