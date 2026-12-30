<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_ads\AdDomains;
use Drupal\gs_ads\AdRules;
use Drupal\gs_ads\AdStats;
use Drupal\gs_ads\Adsterra\AdsterraClient;
use Drupal\gs_ads\AdsGate;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Ad domains list and the earnings report.
 */
final class AdsAdminController extends ControllerBase {

  public function __construct(
    private readonly AdDomains $domains,
    private readonly AdStats $stats,
    private readonly AdsterraClient $adsterra,
    private readonly AdsGate $gate,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_ads.domains'), $container->get('gs_ads.stats'), $container->get('gs_ads.adsterra'), $container->get('gs_ads.gate'));
  }

  public function domains(): array {
    $build = [];
    $build['intro'] = ['#markup' => '<p>' . $this->t('One Drupal site serves every domain below. Each domain has a brand, a vertical and one network. AdSense only runs on GlobalStatus-brand domains and Adsterra only on QuietEarth-brand domains. A host with no entry never shows ads. Ads also need the global switch on the Ads tab and GS_ADS_ENABLED=1.') . '</p>'];
    $build['mode'] = ['#markup' => '<p><strong>' . ($this->domains->domainModuleActive()
      ? $this->t('Domain module is on: entries with a Domain record match by record first, then by host name.')
      : $this->t('Domain module is not installed: entries match by host name.')) . '</strong> ' . $this->t('Global switch: @g.', ['@g' => $this->gate->enabled() ? 'ON' : 'OFF']) . '</p>'];
    $rows = [];
    foreach ($this->domains->all() as $id => $e) {
      $brand = (string) ($e['brand'] ?? '');
      $errors = AdRules::validateDomain($e, (string) $id);
      $rows[] = [
        Link::fromTextAndUrl((string) ($e['label'] ?? $id), Url::fromRoute('gs_ads.domain_edit', ['id' => $id])),
        implode(', ', (array) ($e['hosts'] ?? [])),
        $brand === '' ? $this->t('unassigned') : AdRules::BRANDS[$brand] ?? $brand,
        (string) ($e['vertical'] ?? ''),
        AdRules::NETWORKS[(string) ($e['network'] ?? 'none')] ?? '?',
        !empty($e['enabled']) ? $this->t('on') : $this->t('off'),
        $errors ? implode(' ', $errors) : (string) ($e['note'] ?? ''),
      ];
    }
    $build['table'] = [
      '#type' => 'table',
      '#header' => [$this->t('Domain'), $this->t('Hosts'), $this->t('Brand'), $this->t('Vertical'), $this->t('Network'), $this->t('Ads'), $this->t('Notes')],
      '#rows' => $rows,
      '#empty' => $this->t('No domains yet.'),
    ];
    $build['add'] = ['#type' => 'link', '#title' => $this->t('Add a domain'), '#url' => Url::fromRoute('gs_ads.domain_add'), '#attributes' => ['class' => ['button', 'button--primary']]];
    $build['#cache'] = ['tags' => ['config:gs_ads.domains', 'config:gs_ads.settings']];
    return $build;
  }

  public function report(): array {
    $build = ['#cache' => ['max-age' => 0]];
    $last = $this->adsterra->lastSync();
    $build['status'] = [
      '#theme' => 'item_list',
      '#title' => $this->t('Sources'),
      '#items' => [
        $this->adsterra->connected()
          ? $this->t('Adsterra: connected. Last sync @t: @m.', ['@t' => $last['time'] ? date('Y-m-d H:i T', $last['time']) : 'never', '@m' => $last['message']])
          : $this->t('Adsterra: not connected. Set the GS_ADSTERRA_API_TOKEN secret to pull stats on cron.'),
        $this->t('Google AdSense: no API connection yet. Import a report CSV from AdSense (Reports, export CSV) to fill this page.'),
      ],
    ];
    $build['import'] = ['#type' => 'link', '#title' => $this->t('Import an AdSense report CSV'), '#url' => Url::fromRoute('gs_ads.adsense_import'), '#attributes' => ['class' => ['button']]];
    if ($this->stats->count() === 0) {
      $build['empty'] = ['#markup' => '<p><strong>' . $this->t('No data yet.') . '</strong> ' . $this->t('Numbers appear here only after a network reports them. Nothing is estimated.') . '</p>'];
      return $build;
    }
    $labels = [];
    foreach ($this->domains->all() as $id => $e) {
      $labels[$id] = (string) ($e['label'] ?? $id);
    }
    $dims = [
      'domain_key' => $this->t('By domain (last 30 days)'),
      'vertical' => $this->t('By vertical (last 30 days)'),
      'network' => $this->t('By network (last 30 days)'),
      'day' => $this->t('By day (last 30 days)'),
    ];
    foreach ($dims as $dim => $title) {
      $rows = [];
      foreach ($this->stats->summary($dim) as $r) {
        $key = $dim === 'domain_key' ? ($labels[$r['key']] ?? ($r['key'] ?: '(unmatched)')) : ($dim === 'network' ? (AdRules::NETWORKS[$r['key']] ?? $r['key']) : $r['key']);
        $rows[] = [$key, number_format($r['impressions']), number_format($r['clicks']), '$' . number_format($r['revenue'], 2), $r['ecpm'] === NULL ? '—' : '$' . number_format($r['ecpm'], 2)];
      }
      $build[$dim] = [
        '#type' => 'table',
        '#caption' => $title,
        '#header' => [$this->t('Name'), $this->t('Impressions'), $this->t('Clicks'), $this->t('Revenue (USD)'), $this->t('eCPM')],
        '#rows' => $rows,
        '#empty' => $this->t('No data yet.'),
      ];
    }
    return $build;
  }

}
