<?php

declare(strict_types=1);

namespace Drupal\gs_dam\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_dam\DamScanner;
use Drupal\gs_dam\DamStore;
use Drupal\gs_dam\Policy;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Polished DAM library, asset detail, picker, and rescan action.
 */
final class DamLibraryController extends ControllerBase {

  public function __construct(
    private readonly DamStore $store,
    private readonly DamScanner $scanner,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_dam.store'),
      $container->get('gs_dam.scanner'),
    );
  }

  public function library(Request $request): array {
    $filters = [
      'q' => trim((string) $request->query->get('q', '')),
      'kind' => trim((string) $request->query->get('kind', '')),
      'section' => trim((string) $request->query->get('section', '')),
      'visibility' => trim((string) $request->query->get('visibility', '')),
      'domain' => trim((string) $request->query->get('domain', '')),
    ];
    $page = max(0, (int) $request->query->get('page', 0));
    $items = $this->store->query(array_filter($filters), 48, $page * 48);
    return [
      '#theme' => 'gs_dam_library',
      '#stats' => $this->store->stats(),
      '#filters' => $filters,
      '#items' => array_map([$this, 'present'], $items),
      '#page' => $page,
      '#csrf' => \Drupal::csrfToken()->get('admin/content/gs-dam/rescan'),
      '#attached' => ['library' => ['gs_dam/admin']],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function asset(int $id): array {
    $asset = $this->store->load($id);
    if (!$asset) {
      throw $this->createNotFoundException();
    }
    return [
      '#theme' => 'gs_dam_asset',
      '#asset' => $this->present($asset),
      '#aliases' => $this->store->aliases($id),
      '#attached' => ['library' => ['gs_dam/admin']],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function picker(Request $request): array {
    $build = $this->library($request);
    $build['#theme'] = 'gs_dam_picker';
    $build['#target'] = (string) $request->query->get('target', '');
    return $build;
  }

  public function rescan(): RedirectResponse {
    $this->scanner->rescan(TRUE);
    $this->messenger()->addStatus($this->t('DAM rescan finished. Existing checksums were reused.'));
    return new RedirectResponse(Url::fromRoute('gs_dam.library')->toString());
  }

  /**
   * @param array<string, mixed> $asset
   * @return array<string, mixed>
   */
  private function present(array $asset): array {
    $sha = (string) $asset['sha256'];
    $public = Policy::isPubliclyCacheable($asset);
    $thumb = '';
    if (in_array($asset['kind'], ['image', 'icon'], TRUE)) {
      $thumb = Policy::publicUrl($sha, 'w640', 'webp');
    }
    $asset['thumb'] = $thumb;
    $asset['url'] = Policy::publicUrl($sha, 'orig');
    $asset['detail_url'] = Url::fromRoute('gs_dam.asset', ['id' => $asset['id']])->toString();
    $asset['cache_policy'] = $public ? 'public immutable' : 'private, no-store';
    $asset['media_edit'] = !empty($asset['media_id']) ? '/media/' . $asset['media_id'] . '/edit' : '';
    return $asset;
  }

}
