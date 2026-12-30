<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_ma\Engine\Automation;
use Drupal\gs_ma\Engine\Flag;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Dark admin screens for the automation dashboard, contacts and campaign builder.
 */
final class AdminController extends ControllerBase {

  public function __construct(private readonly Automation $engine) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_ma.engine'));
  }

  public function dashboard(): array {
    $report = $this->engine->report();
    $rows = [];
    foreach ($report['domains'] as $domain => $r) {
      $rows[] = [$domain, $r['list'], $r['visits'], $r['signups'], $r['conversions'], '$' . number_format($r['revenue_cents'] / 100, 2)];
    }
    $flag = Flag::enabled() ? 'on' : 'off';
    $dry = Flag::resendDryRun() ? 'dry run' : 'LIVE';
    return [
      '#attached' => ['library' => ['gs_ma/admin']],
      '#cache' => ['max-age' => 0],
      'banner' => ['#markup' => '<div class="gs-ma"><p class="gs-ma-banner">Feature flag GS_MA_ENABLED is <strong>' . $flag . '</strong>. Mail is <strong>' . $dry . '</strong>. Inspired by Mautic; native Drupal, no Mautic server.</p>'],
      'lists' => ['#markup' => '<p>Global Status list: ' . (int) $report['lists']['globalstatus'] . ' · QuietEarth list: ' . (int) $report['lists']['quietearth'] . '</p>'],
      'table' => [
        '#type' => 'table',
        '#header' => ['Domain', 'List', 'Visits', 'Signups', 'Conversions', 'Revenue'],
        '#rows' => $rows,
        '#attributes' => ['class' => ['gs-ma-table']],
      ],
      'nav' => ['#markup' => '<p><a href="/admin/reports/gs-ma/contacts">Contacts</a> · <a href="/admin/reports/gs-ma/campaigns">Campaign builder</a></p></div>'],
    ];
  }

  public function contacts(): array {
    $rows = [];
    foreach (\Drupal::database()->query('SELECT id, email, list, domain, score, lifecycle, unsubscribed FROM {gs_ma_contact} ORDER BY id DESC LIMIT 200') as $c) {
      $rows[] = [
        ['data' => ['#markup' => '<a href="/admin/reports/gs-ma/contacts/' . (int) $c->id . '">' . htmlspecialchars($c->email, ENT_QUOTES) . '</a>']],
        $c->list,
        $c->domain,
        $c->score,
        $c->lifecycle,
        $c->unsubscribed ? 'yes' : 'no',
      ];
    }
    return [
      '#attached' => ['library' => ['gs_ma/admin']],
      '#cache' => ['max-age' => 0],
      'table' => ['#type' => 'table', '#header' => ['Email', 'List', 'Domain', 'Score', 'Lifecycle', 'Unsubscribed'], '#rows' => $rows, '#empty' => 'No contacts yet.', '#attributes' => ['class' => ['gs-ma-table']]],
    ];
  }

  public function contact(int $id): array {
    $c = \Drupal::database()->query('SELECT * FROM {gs_ma_contact} WHERE id = :id', [':id' => $id])->fetchAssoc();
    if (!$c) {
      throw new NotFoundHttpException();
    }
    $items = [];
    foreach ($this->engine->timeline($id) as $e) {
      $items[] = gmdate('Y-m-d H:i', (int) $e['created']) . ' · ' . $e['type'] . ' · ' . $e['path'] . ' · ' . $e['utm_campaign'];
    }
    return [
      '#attached' => ['library' => ['gs_ma/admin']],
      '#cache' => ['max-age' => 0],
      'head' => ['#markup' => '<div class="gs-ma"><h2>' . htmlspecialchars($c['email'], ENT_QUOTES) . '</h2><p>List ' . htmlspecialchars($c['list'], ENT_QUOTES) . ' · score ' . (int) $c['score'] . ' · ' . htmlspecialchars($c['lifecycle'], ENT_QUOTES) . '</p>'],
      'timeline' => ['#theme' => 'item_list', '#items' => $items, '#empty' => 'No activity yet.'],
      'end' => ['#markup' => '</div>'],
    ];
  }

  public function campaigns(): array {
    $camps = [];
    foreach (\Drupal::database()->query('SELECT id, label, list, domain, graph FROM {gs_ma_campaign} ORDER BY domain, id') as $c) {
      $camps[] = ['id' => $c->id, 'label' => $c->label, 'list' => $c->list, 'domain' => $c->domain, 'graph' => json_decode($c->graph, TRUE)];
    }
    return [
      '#attached' => [
        'library' => ['gs_ma/admin'],
        'drupalSettings' => ['gsMa' => ['campaigns' => $camps, 'tokenUrl' => '/session/token']],
      ],
      '#cache' => ['max-age' => 0],
      'ui' => ['#markup' => '<div class="gs-ma" id="gs-ma-builder"><p>Visual campaign builder. Triggers, delays, decisions and actions. Saves stay on this CMS.</p><div id="gs-ma-canvas"></div></div>'],
    ];
  }

  public function saveCampaign(Request $request, string $id): JsonResponse {
    $camp = $this->engine->campaign($id);
    if (!$camp) {
      throw new NotFoundHttpException();
    }
    $in = json_decode((string) $request->getContent(), TRUE);
    if (!is_array($in) || empty($in['graph']) || !is_array($in['graph'])) {
      return new JsonResponse(['ok' => FALSE, 'error' => 'graph'], 422);
    }
    $this->engine->saveCampaign($id, $in['graph']);
    $r = new JsonResponse(['ok' => TRUE]);
    $r->headers->set('Cache-Control', 'no-store, private');
    return $r;
  }

}
