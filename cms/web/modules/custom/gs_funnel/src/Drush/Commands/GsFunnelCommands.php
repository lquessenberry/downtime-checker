<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Drush\Commands;

use Drupal\gs_funnel\DbLeadRepository;
use Drupal\gs_funnel\Mail\WelcomeComposer;
use Drupal\gs_funnel\Persona\PersonaCatalog;
use Drupal\gs_funnel\SiteUrls;
use Drupal\gs_funnel\WelcomeProcessor;
use Drupal\gs_funnel\Mail\ResendConfig;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:funnel-*: process due welcome emails, preview a template, status.
 */
final class GsFunnelCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_funnel.processor')]
    private readonly WelcomeProcessor $processor,
    #[Autowire(service: 'gs_funnel.composer')]
    private readonly WelcomeComposer $composer,
    #[Autowire(service: 'gs_funnel.personas')]
    private readonly PersonaCatalog $personas,
    #[Autowire(service: 'gs_funnel.urls')]
    private readonly SiteUrls $urls,
    #[Autowire(service: 'gs_funnel.repository')]
    private readonly DbLeadRepository $repo,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:funnel-process', aliases: ['gs-funnel-process'])]
  #[CLI\Option(name: 'limit', description: 'Most leads to handle in this run.')]
  #[CLI\Usage(name: 'drush gs:funnel-process', description: 'Send (or, in dry-run mode, log) every welcome email that is due.')]
  public function process(array $options = ['limit' => 50]): void {
    $counts = $this->processor->processDue(\Drupal::time()->getRequestTime(), max(1, (int) $options['limit']));
    $this->io()->writeln('Mode: ' . json_encode(ResendConfig::fromEnv()->describe()));
    $this->io()->writeln('Result: ' . ($counts ? json_encode($counts) : 'nothing due'));
  }

  #[CLI\Command(name: 'gs:funnel-preview', aliases: ['gs-funnel-preview'])]
  #[CLI\Argument(name: 'step', description: 'Welcome email 1, 2 or 3.')]
  #[CLI\Argument(name: 'persona', description: 'Persona machine name, for example storm-spotter. Empty for a lead with no persona.')]
  #[CLI\Option(name: 'out', description: 'Path prefix: writes PREFIX.txt and PREFIX.html.')]
  #[CLI\Usage(name: 'drush gs:funnel-preview 1 storm-spotter --out=/tmp/welcome1', description: 'Render email 1 for the storm-spotter persona. Sends nothing.')]
  public function preview(string $step, string $persona = '', array $options = ['out' => '']): void {
    $site = $this->urls->site() ?: 'https://example.invalid';
    $msg = $this->composer->compose((int) $step, ['persona_slug' => $persona], (array) \Drupal::config('gs_funnel.settings')->get(), [
      'site' => $site, 'app' => $this->urls->app(), 'unsubscribe' => $site . '/unsubscribe/0/00000000000000000000000000000000',
    ]);
    $this->io()->writeln('Subject: ' . $msg['subject']);
    if ($msg['unknown_tokens']) {
      $this->io()->warning('Unknown tokens: ' . implode(', ', $msg['unknown_tokens']));
    }
    $out = trim((string) $options['out']);
    if ($out === '') {
      $this->io()->writeln($msg['text']);
      return;
    }
    file_put_contents($out . '.txt', $msg['text']);
    file_put_contents($out . '.html', $msg['html']);
    $this->io()->writeln('Wrote ' . $out . '.txt and ' . $out . '.html');
  }

  #[CLI\Command(name: 'gs:funnel-status', aliases: ['gs-funnel-status'])]
  #[CLI\Usage(name: 'drush gs:funnel-status', description: 'Send mode and lead counts. Never prints the key or any address.')]
  public function status(): void {
    $this->io()->writeln('Mode: ' . json_encode(ResendConfig::fromEnv()->describe()));
    $this->io()->writeln('Leads: ' . json_encode($this->repo->counts()));
    $this->io()->writeln('Site URL for links: ' . ($this->urls->site() ?: '(none: set GS_FUNNEL_BASE_URL)'));
  }

}
