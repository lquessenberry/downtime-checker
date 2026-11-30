<?php

declare(strict_types=1);

namespace Drupal\gs_preview;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\Core\State\StateInterface;

/**
 * Settings, the save counter and which edit forms get the preview pane.
 */
final class PreviewContext {

  public const REV_KEY = 'gs_preview.rev';

  /** Modules whose bundles are app catalog data (pane on their forms). */
  private const APP_MODULES = ['gs_core', 'gs_wiring', 'gs_app_data'];

  /** @var array<string, bool> */
  private array $bundleCache = [];

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly StateInterface $state,
    private readonly ModuleExtensionList $modules,
  ) {}

  /** App URL with a trailing slash (env GS_PREVIEW_APP_URL wins, for local tests). */
  public function appUrl(): string {
    $url = (string) (getenv('GS_PREVIEW_APP_URL') ?: $this->configFactory->get('gs_preview.settings')->get('app_url') ?: 'https://globalstatus-stage.fly.dev/');
    if (!preg_match('#^https?://[A-Za-z0-9.-]+(:\d+)?(/[^\s"\'<>]*)?$#', $url)) {
      $url = 'https://globalstatus-stage.fly.dev/';
    }
    $p = parse_url($url);
    $path = $p['path'] ?? '/';
    return $this->appOrigin($url) . (str_ends_with($path, '/') ? $path : $path . '/');
  }

  /** scheme://host[:port] of the app, the only origin the preview API answers. */
  public function appOrigin(?string $url = NULL): string {
    $url ??= $this->appUrl();
    $p = parse_url($url);
    return strtolower(($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '')) . (isset($p['port']) ? ':' . $p['port'] : '');
  }

  public function pollMs(): int {
    $ms = (int) ($this->configFactory->get('gs_preview.settings')->get('poll_ms') ?? 2000);
    return max(1000, min(60000, $ms ?: 2000));
  }

  /** Save counter the app frame polls; changes on every catalog save. */
  public function rev(): int {
    return (int) $this->state->get(self::REV_KEY, 0);
  }

  public function bump(): void {
    // Milliseconds; strictly increasing even for two saves in one millisecond.
    $now = (int) floor(microtime(TRUE) * 1000);
    $this->state->set(self::REV_KEY, max($now, $this->rev() + 1));
  }

  /** TRUE when edits to this bundle show up in the app (pane on its form). */
  public function isAppBundle(string $entity_type, string $bundle): bool {
    $id = $entity_type . ':' . $bundle;
    if (isset($this->bundleCache[$id])) {
      return $this->bundleCache[$id];
    }
    $extra = (array) ($this->configFactory->get('gs_preview.settings')->get('extra_bundles') ?? []);
    $file = match ($entity_type) {
      'node' => 'node.type.' . $bundle . '.yml',
      'taxonomy_term' => 'taxonomy.vocabulary.' . $bundle . '.yml',
      default => NULL,
    };
    $hit = in_array($bundle, $extra, TRUE);
    if (!$hit && $file !== NULL && preg_match('/^gs_[a-z0-9_]+$/', $bundle)) {
      foreach (self::APP_MODULES as $module) {
        if ($this->modules->exists($module) && is_file($this->modules->getPath($module) . '/config/install/' . $file)) {
          $hit = TRUE;
          break;
        }
      }
    }
    return $this->bundleCache[$id] = $hit;
  }

}
