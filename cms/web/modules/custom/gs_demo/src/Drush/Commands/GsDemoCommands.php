<?php

declare(strict_types=1);

namespace Drupal\gs_demo\Drush\Commands;

use Drupal\gs_demo\DemoData;
use Drupal\gs_demo\Generator;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Demo seeding and snapshot recording.
 */
final class GsDemoCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_demo.generator')]
    private readonly Generator $generator,
    #[Autowire(service: 'gs_demo.data')]
    private readonly DemoData $data,
  ) {
    parent::__construct();
  }

  /**
   * Add missing feature demos and every persona's landing and demo (add-only).
   */
  #[CLI\Command(name: 'gs:demo:seed')]
  public function seed(): void {
    $this->io()->writeln(json_encode($this->generator->run(), JSON_UNESCAPED_SLASHES));
  }

  /**
   * Record snapshots/<source>.json from the app's poller cache (one read each).
   */
  #[CLI\Command(name: 'gs:demo:record')]
  #[CLI\Argument(name: 'app', description: 'App base URL, e.g. https://globalstatus-stage.fly.dev/')]
  public function record(string $app = 'https://globalstatus-stage.fly.dev/'): void {
    foreach (array_keys(DemoData::SOURCES) as $s) {
      if ($s === 'nuclear') {
        continue;
      }
      $d = $this->data->fetch($s, $app);
      if ($d === NULL) {
        $this->io()->warning("$s: app did not answer; snapshot left as is");
        continue;
      }
      $d['recordedAt'] = gmdate('Y-m-d\TH:i:s\Z');
      $file = dirname(__DIR__, 3) . "/snapshots/$s.json";
      file_put_contents($file, json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n");
      $this->io()->writeln(sprintf('%s: %d items, %d bytes', $s, count($d['items']), filesize($file)));
    }
  }

}
