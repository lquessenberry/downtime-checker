<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Cache\CacheableResponse;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_crm\Crm;
use Drupal\gs_marketing\Landing;
use Drupal\gs_support\Form\SupportRequestForm;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Landing pages, sitemap and the marketing dashboard.
 */
final class MarketingController extends ControllerBase {

  /** Funnel steps in order (CRM touch types). */
  public const STEPS = ['form' => 'Form sent', 'signup' => 'Sign-up', 'trial' => 'Trial started', 'demo' => 'Demo', 'purchase' => 'Purchase'];

  public function __construct(
    private readonly Crm $crm,
    private readonly ?Markdown $markdown,
    private readonly Landing $landing,
    private readonly FloodInterface $flood,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      $container->get('gs_crm.crm'),
      $container->has('gs_support.markdown') ? $container->get('gs_support.markdown') : NULL,
      $container->get('gs_marketing.landing'),
      $container->get('flood'),
    );
  }

  private function page(string $slug): NodeInterface {
    $n = $this->crm->findOne('gs_landing_page', 'field_machine_name', $slug);
    if (!$n || !$n->isPublished() || ($n->get('field_status')->value ?: 'active') !== 'active') {
      throw new NotFoundHttpException();
    }
    return $n;
  }

  public function landingTitle(string $slug): string {
    $page = $this->page($slug);
    $title = trim((string) $page->get('field_seo_title')->value) ?: (string) $page->get('field_headline')->value;
    return self::seoTitle($title);
  }

  /**
   * Keep SEO titles within 60 characters, and keep a PyrateRadio mention.
   */
  public static function seoTitle(string $title): string {
    $title = trim(preg_replace('/\s+/', ' ', $title) ?? $title);
    if (mb_strlen($title) <= 60 || str_contains($title, 'PyrateRadio')) {
      return $title;
    }
    $cut = rtrim(mb_substr($title, 0, 60));
    $space = mb_strrpos($cut, ' ');
    return $space !== FALSE && $space >= 40 ? rtrim(mb_substr($cut, 0, $space)) : $cut;
  }

  /**
   * Public canonical links use https, including when the request arrived as http.
   */
  public static function httpsCanonical(string $url): string {
    $host = (string) parse_url($url, PHP_URL_HOST);
    if ($host === '' || $host === 'localhost' || str_ends_with($host, '.localhost') || str_ends_with($host, '.ddev.site')) {
      return $url;
    }
    return preg_replace('#^http://#i', 'https://', $url) ?? $url;
  }

  public function landing(string $slug): array {
    $n = $this->page($slug);
    $headline = (string) $n->get('field_headline')->value;
    $title = self::seoTitle(trim((string) $n->get('field_seo_title')->value) ?: $headline);
    $desc = trim((string) $n->get('field_seo_description')->value);
    $self = self::httpsCanonical(Url::fromRoute('gs_marketing.landing', ['slug' => $slug])->setAbsolute()->toString());
    $build = $this->landing->build($n, $slug);
    $build['#attached']['library'][] = 'gs_marketing/landing';
    $head = [
      ['og:title', 'property', $title], ['og:type', 'property', 'website'], ['og:url', 'property', $self],
      ['twitter:card', 'name', 'summary'], ['twitter:title', 'name', $title],
    ];
    if ($desc !== '') {
      $head[] = ['description', 'name', $desc];
      $head[] = ['og:description', 'property', $desc];
      $head[] = ['twitter:description', 'name', $desc];
    }
    if ($n->get('field_noindex')->value) {
      $head[] = ['robots', 'name', 'noindex, nofollow'];
    }
    foreach ($head as $i => [$key, $attr, $value]) {
      $build['#attached']['html_head'][] = [['#tag' => 'meta', '#attributes' => [$attr => $key, 'content' => $value]], 'gs_landing_' . $i];
    }
    $build['#attached']['html_head_link'][] = [['rel' => 'canonical', 'href' => $self], TRUE];
    // First baked poster: start the hero image with the HTML. AVIF only, with
    // type, so browsers without AVIF skip it instead of fetching twice.
    $first = $build['#tour'][0]['poster'] ?? NULL;
    if (is_array($first)) {
      foreach (['wide' => '(min-width: 40.01rem)', 'square' => '(max-width: 40rem)'] as $shape => $media) {
        $href = $first[$shape]['avif'] ?? ($shape === 'square' ? ($first['wide']['avif'] ?? '') : '');
        if ($href !== '') {
          $build['#attached']['html_head_link'][] = [[
            'rel' => 'preload', 'as' => 'image', 'href' => $href, 'type' => 'image/avif',
            'media' => $media, 'fetchpriority' => 'high',
          ], FALSE];
        }
      }
    }
    if ($build['#globe_origin'] ?? '') {
      $build['#attached']['html_head_link'][] = [['rel' => 'preconnect', 'href' => $build['#globe_origin']], FALSE];
    }
    return $build;
  }

  /**
   * Email capture for the hero nuke demo. Honeypot hits store nothing.
   */
  public function play(Request $request): JsonResponse {
    $origin = (string) $request->headers->get('Origin', '');
    if ($origin !== '') {
      $originHost = parse_url($origin, PHP_URL_HOST);
      if (!is_string($originHost) || strcasecmp($originHost, $request->getHost()) !== 0) {
        return $this->playJson(['ok' => FALSE, 'error' => 'origin'], 403);
      }
    }
    $data = json_decode((string) $request->getContent(), TRUE);
    if (!is_array($data)) {
      return $this->playJson(['ok' => FALSE, 'error' => 'body'], 400);
    }
    if (trim((string) ($data['website'] ?? '')) !== '') {
      return $this->playJson(['ok' => TRUE]);
    }
    $email = Crm::normalizeEmail((string) ($data['email'] ?? ''));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 254) {
      return $this->playJson(['ok' => FALSE, 'error' => 'email'], 400);
    }
    $floodId = SupportRequestForm::floodId($request->getClientIp());
    if (!$this->flood->isAllowed('gs_marketing.play', 8, 3600, $floodId)) {
      return $this->playJson(['ok' => FALSE, 'error' => 'flood'], 429);
    }
    $this->flood->register('gs_marketing.play', 3600, $floodId);
    $campaign = mb_strtolower(trim((string) ($data['campaign'] ?? '')));
    $campaign = preg_replace('/[^a-z0-9\-]/', '', $campaign) ?? '';
    $campaign = mb_substr($campaign, 0, 80);
    $contact = $this->crm->upsertContact($email, [
      'lifecycle' => 'lead',
      'consent' => !empty($data['consent']),
      'consent_source' => 'landing:nuke-me',
    ]);
    $this->crm->touch('demo', $contact, [
      'utm_source' => 'landing',
      'utm_medium' => 'cta',
      'utm_campaign' => $campaign,
      'utm_content' => 'nuke-me',
    ], [
      'path' => '/l/' . $campaign,
      'referer' => $request->headers->get('referer'),
    ]);
    return $this->playJson(['ok' => TRUE]);
  }

  /**
   * @param array<string, mixed> $data
   */
  private function playJson(array $data, int $status = 200): JsonResponse {
    $response = new JsonResponse($data, $status);
    $response->headers->set('Cache-Control', 'no-store');
    return $response;
  }

  /**
   * Public pages for search engines: help, wiki (public pages), pricing, landing pages.
   */
  public function sitemap(): CacheableResponse {
    $storage = $this->entityTypeManager()->getStorage('node');
    $urls = [];
    $add = static function (Url $u, ?int $changed = NULL) use (&$urls): void {
      $urls[] = ['loc' => $u->setAbsolute()->toString(), 'lastmod' => $changed ? gmdate('Y-m-d', $changed) : NULL];
    };
    foreach (['gs_support.help', 'gs_support.wiki', 'gs_billing.pricing'] as $route) {
      try {
        $add(Url::fromRoute($route));
      }
      catch (\Throwable) {
      }
    }
    $sets = [
      ['gs_kb_article', 'gs_support.help_article'],
      ['gs_wiki_page', 'gs_support.wiki_page'],
      ['gs_landing_page', 'gs_marketing.landing'],
    ];
    foreach ($sets as [$bundle, $route]) {
      try {
        if (!$this->entityTypeManager()->getStorage('node_type')->load($bundle)) {
          continue;
        }
        $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', $bundle)->condition('status', 1)->range(0, 5000);
        $fields = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('node');
        if (isset($fields['field_machine_name'])) {
          $q->sort('field_machine_name');
        }
        if ($bundle !== 'gs_landing_page') {
          if (isset($fields['field_audience'])) {
            $q->condition($q->orConditionGroup()->notExists('field_audience')->condition('field_audience', 'staff', '<>'));
          }
        }
        else {
          if (isset($fields['field_noindex'])) {
            $q->condition($q->orConditionGroup()->notExists('field_noindex')->condition('field_noindex', 0));
          }
          if (isset($fields['field_status'])) {
            $q->condition($q->orConditionGroup()->notExists('field_status')->condition('field_status', 'active'));
          }
        }
        foreach (array_chunk($q->execute(), 200) as $chunk) {
          foreach ($storage->loadMultiple($chunk) as $n) {
            $slug = $n->hasField('field_machine_name') ? (string) $n->get('field_machine_name')->value : '';
            if ($slug === '') {
              continue;
            }
            $add(Url::fromRoute($route, ['slug' => $slug]), (int) $n->getChangedTime());
          }
        }
      }
      catch (\Throwable $e) {
        \Drupal::logger('gs_marketing')->warning('Sitemap skipped @bundle: @msg', ['@bundle' => $bundle, '@msg' => $e->getMessage()]);
      }
    }
    // Single-origin front door: the live globe is a public page of this site.
    if (($globe = \Drupal\gs_marketing\Landing::globePath()) !== '') {
      $add(Url::fromUserInput($globe));
    }
    // Other modules (gs_tools) add their public pages here; entries above stay as they are.
    try {
      $this->moduleHandler()->alter('gs_marketing_sitemap', $urls);
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_marketing')->error('Sitemap alter failed: @msg', ['@msg' => $e->getMessage()]);
    }
    $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
    foreach ($urls as $u) {
      $xml .= '  <url><loc>' . Html::escape($u['loc']) . '</loc>' . ($u['lastmod'] ? '<lastmod>' . $u['lastmod'] . '</lastmod>' : '') . "</url>\n";
    }
    $xml .= "</urlset>\n";
    $r = new CacheableResponse($xml, 200, ['Content-Type' => 'application/xml; charset=utf-8']);
    $r->addCacheableDependency((new CacheableMetadata())->setCacheTags(['node_list:gs_kb_article', 'node_list:gs_wiki_page', 'node_list:gs_landing_page', 'node_list:gs_tool_page', 'node_list:gs_demo'])->setCacheContexts(['url.site']));
    return $r;
  }

  /**
   * Touches per type and campaign channel since $days ago.
   *
   * @return array<string, array<string, int>>
   *   [touch type][channel or 'direct'] => count.
   */
  public function counts(int $days, ?int $now = NULL): array {
    $now ??= \Drupal::time()->getRequestTime();
    $q = \Drupal::database()->select('node__field_touch_type', 't');
    $q->join('node__field_occurred_on', 'o', 'o.entity_id = t.entity_id');
    $q->leftJoin('node__field_campaign', 'c', 'c.entity_id = t.entity_id');
    $q->leftJoin('node__field_campaign_channel', 'ch', 'ch.entity_id = c.field_campaign_target_id');
    $q->addField('t', 'field_touch_type_value', 'type');
    $q->addField('ch', 'field_campaign_channel_value', 'channel');
    $q->addExpression('COUNT(DISTINCT t.entity_id)', 'touches');
    $q->condition('t.bundle', 'gs_touchpoint');
    $q->condition('o.field_occurred_on_value', gmdate('Y-m-d\TH:i:s', $now - $days * 86400), '>=');
    $q->groupBy('type')->groupBy('channel');
    $out = [];
    foreach ($q->execute() as $r) {
      $out[$r->type][$r->channel ?: 'direct'] = (int) $r->touches;
    }
    return $out;
  }

  /**
   * Touch counts per step and channel, step conversion, and the calendar.
   */
  public function dashboard(): array {
    $now = \Drupal::time()->getRequestTime();
    $count = fn (int $days) => $this->counts($days, $now);
    $d30 = $count(30);
    $d90 = $count(90);
    $sum = static fn (array $d, string $t) => array_sum($d[$t] ?? []);
    $rows = [];
    $prev = NULL;
    foreach (self::STEPS as $k => $label) {
      $n30 = $sum($d30, $k);
      $n90 = $sum($d90, $k);
      $rows[] = [$this->t($label), $n30, $n90, $prev === NULL ? '—' : ($prev > 0 ? round(100 * $n90 / $prev) . '%' : '—')];
      $prev = $n90;
    }
    $channels = [];
    foreach ($d90 as $type => $byChannel) {
      foreach ($byChannel as $ch => $n) {
        $channels[$ch][$type] = $n;
      }
    }
    ksort($channels);
    $chRows = [];
    foreach ($channels as $ch => $byType) {
      $row = [$ch];
      foreach (array_keys(self::STEPS) as $k) {
        $row[] = $byType[$k] ?? 0;
      }
      $chRows[] = $row;
    }
    $storage = $this->entityTypeManager()->getStorage('node');
    $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_content_item')
      ->condition('field_content_stage', ['published', 'dropped'], 'NOT IN')
      ->condition('field_publish_on', gmdate('Y-m-d\TH:i:s', $now + 14 * 86400), '<=')->sort('field_publish_on')->range(0, 50);
    $cal = [];
    foreach ($storage->loadMultiple($q->execute()) as $item) {
      $when = (string) $item->get('field_publish_on')->value;
      $overdue = $when !== '' && strtotime($when . ' UTC') < $now;
      $cal[] = [
        ($overdue ? $this->t('Overdue') . ': ' : '') . ($when !== '' ? gmdate('D j M H:i', strtotime($when . ' UTC')) . ' UTC' : ''),
        Link::fromTextAndUrl($item->label(), $item->toUrl('edit-form')),
        (string) $item->get('field_content_channel')->value,
        (string) $item->get('field_content_stage')->value,
        $item->get('field_assignee')->entity?->getDisplayName() ?? '—',
      ];
    }
    $qIds = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_content_item')
      ->condition('field_content_stage', 'review')->sort('field_publish_on')->range(0, 50)->execute();
    $queue = [];
    foreach ($storage->loadMultiple($qIds) as $item) {
      $when = (string) $item->get('field_publish_on')->value;
      $queue[] = [
        $when !== '' ? gmdate('D j M H:i', strtotime($when . ' UTC')) . ' UTC' : '',
        Link::fromTextAndUrl($item->label(), $item->toUrl('edit-form')),
        (string) $item->get('field_content_channel')->value,
        preg_match('/^brand: (\S+)/m', (string) $item->get('field_notes')->value, $m) ? $m[1] : '',
      ];
    }
    $head = [$this->t('Channel')];
    foreach (self::STEPS as $label) {
      $head[] = $this->t($label);
    }
    return [
      'intro' => ['#markup' => '<p>' . $this->t('Counts come from CRM touchpoints (forms, sign-ups, trials, demos, purchases). Conversion compares each step with the one before it over 90 days. Channel is the linked campaign\'s channel; touches without a campaign count as direct.') . '</p>'],
      'funnel' => ['#type' => 'table', '#caption' => $this->t('Funnel'),
        '#header' => [$this->t('Step'), $this->t('Last 30 days'), $this->t('Last 90 days'), $this->t('From previous step (90 days)')], '#rows' => $rows],
      'channels' => ['#type' => 'table', '#caption' => $this->t('By channel (90 days)'), '#header' => $head, '#rows' => $chRows, '#empty' => $this->t('No tracked touches yet.')],
      'calendar' => ['#type' => 'table', '#caption' => $this->t('Content calendar: overdue and next 14 days'),
        '#header' => [$this->t('When'), $this->t('Item'), $this->t('Channel'), $this->t('Stage'), $this->t('Owner')], '#rows' => $cal,
        '#empty' => $this->t('Nothing due in the next 14 days.')],
      'queue' => ['#type' => 'table', '#caption' => $this->t('Approval queue: drafts waiting for review (move to Scheduled to approve; nothing is sent automatically)'),
        '#header' => [$this->t('Slot'), $this->t('Item'), $this->t('Channel'), $this->t('Brand')], '#rows' => $queue,
        '#empty' => $this->t('Nothing waiting for approval.')],
      '#cache' => ['max-age' => 0],
    ];
  }

}
