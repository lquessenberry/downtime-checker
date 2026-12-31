<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Form;

use Drupal\Component\Serialization\Yaml;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Config\TypedConfigManagerInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\Core\Form\ConfigFormBase;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\gs_web_app\SiteAppRegistry;
use Drupal\gs_web_app\WebsiteViewCatalog;

/**
 * Settings and text of the globalstatus.app 2D Website View.
 */
final class WebsiteViewSettingsForm extends ConfigFormBase {

  /**
   * Constructs the Website View settings form.
   */
  public function __construct(
    ConfigFactoryInterface $config_factory,
    TypedConfigManagerInterface $typed_config_manager,
    private readonly WebsiteViewCatalog $catalog,
    private readonly ModuleExtensionList $moduleList,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly object $exportScheduler,
  ) {
    parent::__construct($config_factory, $typed_config_manager);
  }

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('config.factory'),
      $container->get('config.typed'),
      $container->get('gs_web_app.catalog'),
      $container->get('extension.list.module'),
      $container->get('entity_type.manager'),
      $container->get('gs_core.export_scheduler'),
    );
  }

  private const BOOLS = [
    'presentation_mode' => [
      'Show Presentation Mode',
      'Turns Presentation Mode and the Launch Presentation buttons on or off.',
    ],
    'ticker_enabled' => [
      'Show the ticker',
      'Shows ticker messages above the page.',
    ],
    'grid_default_on' => [
      'Start with the grid on',
      'Visitors can still switch it.',
    ],
    'collapse_globe_sidebar' => [
      'Collapse the 3D layers sidebar when a card opens the globe',
      'The visitor already chose a layer.',
    ],
    'follow_globe_layers' => [
      'Hide cards whose linked globe layer is off',
      'Applies to cards with a Linked globe layer that is unpublished or not Active.',
    ],
  ];

  /**
   * {@inheritdoc}
   */
  public function getFormId(): string {
    return 'gs_web_app_settings';
  }

  /**
   * {@inheritdoc}
   */
  protected function getEditableConfigNames(): array {
    return [WebsiteViewCatalog::CONFIG];
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state): array {
    $s = $this->catalog->settings();
    $text = static fn (string $title, $v, bool $req = FALSE, string $desc = ''): array => [
      '#type' => 'textfield',
      '#title' => $title,
      '#default_value' => $v,
      '#required' => $req,
      '#maxlength' => 512,
      '#description' => $desc,
    ];
    $area = static fn (string $title, $v, string $desc = '', int $rows = 3): array => [
      '#type' => 'textarea',
      '#title' => $title,
      '#default_value' => $v,
      '#rows' => $rows,
      '#description' => $desc,
    ];
    $num = static fn (string $title, $v, $min, $max, $step = 1): array => [
      '#type' => 'number',
      '#title' => $title,
      '#default_value' => $v,
      '#min' => $min,
      '#max' => $max,
      '#step' => $step,
      '#required' => TRUE,
    ];
    $box = static fn (string $title, bool $open = FALSE): array => [
      '#type' => 'details',
      '#title' => $title,
      '#open' => $open,
    ];

    $form['intro'] = [
      '#markup' => '<p class="gs-form-intro">' . $this->t(
        'Controls the globalstatus.app 2D Website View. Edit <a href=":cats">categories</a> and <a href=":layers">layer cards</a>, or <a href=":add">add a layer card</a>. Changes show on the next page load.',
        [
          ':cats' => Url::fromUserInput('/admin/structure/taxonomy/manage/' . WebsiteViewCatalog::VOCAB . '/overview')->toString(),
          ':layers' => Url::fromUserInput('/admin/content', ['query' => ['type' => WebsiteViewCatalog::BUNDLE]])->toString(),
          ':add' => '/node/add/' . WebsiteViewCatalog::BUNDLE,
        ]
      ) . '</p>',
    ];
    $override = array_diff_key(
      (array) $this->config('gs_web_app.site_catalogs')->get('sites.globalstatus'),
      array_flip(['categories', 'featured_cards', 'datasets', 'layer_count', 'category_count'])
    );
    if (is_array($override) && $override) {
      $this->messenger()->addWarning($this->t(
        'Overrides saved in gs_web_app.site_catalogs take priority for: @keys',
        ['@keys' => implode(', ', array_keys($override))]
      ));
    }

    $form['page'] = $box('Page', TRUE);
    $form['page']['label'] = $text('Page title', $s['label'], TRUE);
    $form['page']['focus'] = $area('Introduction', $s['focus']);
    $form['page']['announcement'] = $text('Announcement banner', $s['announcement'], FALSE, 'Leave empty to hide the banner.');
    $media = $s['default_picture'] ? $this->media($s['default_picture']) : NULL;
    $form['page']['default_picture'] = [
      '#type' => 'entity_autocomplete',
      '#target_type' => 'media',
      '#title' => 'Default picture',
      '#default_value' => $media,
      '#selection_settings' => [
        'target_bundles' => ['gs_image' => 'gs_image'],
      ],
      '#description' => $this->t('An image from the media library, shown beside the map before a layer is chosen and on cards without a picture.'),
    ];
    $form['page']['page_size'] = $num('Layer cards per page', $s['page_size'], 4, 48);
    $form['page']['quick_count'] = $num('Quick-pick buttons above the cards', $s['quick_count'], 0, 12);
    foreach (self::BOOLS as $k => [$title, $desc]) {
      $form['page'][$k] = [
        '#type' => 'checkbox',
        '#title' => $title,
        '#default_value' => !empty($s[$k]),
        '#description' => $desc,
      ];
    }
    $form['page']['hidden_ticker'] = $area(
      'Hidden ticker item keys',
      implode("\n", $s['hidden_ticker']),
      'One key per line (for example ticker-nuke-sim).',
      2
    );

    $form['map'] = $box('Map and base maps', FALSE);
    $form['map']['default_basemap'] = [
      '#type' => 'select',
      '#title' => 'Starting base map',
      '#options' => array_column($s['basemaps'], 'label', 'key'),
      '#default_value' => $s['default_basemap'],
    ];
    $form['map']['center_lat'] = $num('Whole-world center latitude', $s['center_lat'], -85, 85, 0.1);
    $form['map']['center_lon'] = $num('Whole-world center longitude', $s['center_lon'], -180, 180, 0.1);
    $form['map']['basemaps'] = ['#tree' => TRUE];
    foreach ($s['basemaps'] as $i => $b) {
      $form['map']['basemaps'][$i] = $box('Base map: ' . $b['label'], FALSE);
      $form['map']['basemaps'][$i]['key'] = ['#type' => 'value', '#value' => $b['key']];
      $form['map']['basemaps'][$i]['enabled'] = [
        '#type' => 'checkbox',
        '#title' => 'Offer this base map',
        '#default_value' => !empty($b['enabled']),
      ];
      $form['map']['basemaps'][$i]['label'] = $text('Button name', $b['label'], TRUE);
      $form['map']['basemaps'][$i]['url'] = $text('Tile URL ({z}/{x}/{y})', $b['url'], TRUE);
      $form['map']['basemaps'][$i]['labels_url'] = $text('Optional labels overlay URL', $b['labels_url']);
      $form['map']['basemaps'][$i]['max_zoom'] = $num('Maximum zoom', $b['max_zoom'], 4, 22);
      $form['map']['basemaps'][$i]['credit'] = $text('Attribution', $b['credit']);
    }

    $form['lists'] = $box('Regions, live feed tabs and nearby layers', FALSE);
    $form['lists']['regions'] = $area(
      'Region picker options',
      implode("\n", array_map(
        static fn ($r) => implode(' | ', [$r['label'], $r['lat'], $r['lon'], $r['zoom']]),
        $s['regions']
      )),
      'One per line: Name | latitude | longitude | zoom',
      8
    );
    $form['lists']['feeds'] = $area(
      'Live feeds tabs',
      implode("\n", array_map(
        static fn ($f) => $f['layer'] . ' | ' . $f['label'],
        $s['feeds']
      )),
      'One per line: layer key | tab name',
      6
    );
    $form['lists']['nearby_layers'] = $area(
      'Nearby events layers',
      implode("\n", $s['nearby_layers']),
      'One layer key per line.',
      4
    );

    $form['labels'] = $box('Button and heading text', FALSE) + ['#tree' => TRUE];
    $schema = Yaml::decode(file_get_contents(
      $this->moduleList->getPath('gs_web_app') . '/config/schema/gs_web_app.schema.yml'
    ))['gs_web_app.globalstatus']['mapping']['labels']['mapping'];
    foreach ($schema as $k => $info) {
      $form['labels'][$k] = $text($info['label'], $s['labels'][$k] ?? '', TRUE);
    }

    $showMapSaved = $this->config(WebsiteViewCatalog::CONFIG)->get('show_map_on_first_open');
    $showMapSaved = is_array($showMapSaved) ? $showMapSaved : [];
    $form['show_map_on_first_open'] = [
      '#type' => 'details',
      '#title' => $this->t('Show map on first open (per site)'),
      '#description' => $this->t('Choose whether each site shows its 2D map open by default for first-time visitors. A visitor who clicks Hide map or Show map keeps their own choice in localStorage.'),
      '#open' => TRUE,
      '#tree' => TRUE,
    ];
    foreach (SiteAppRegistry::SITES as $domain => $siteInfo) {
      $siteKey = (string) $siteInfo['key'];
      $form['show_map_on_first_open'][$siteKey] = [
        '#type' => 'checkbox',
        '#title' => $this->t('@domain', ['@domain' => $domain]),
        '#default_value' => array_key_exists($siteKey, $showMapSaved) ? (bool) $showMapSaved[$siteKey] : TRUE,
      ];
    }

    return parent::buildForm($form, $form_state);
  }

  /**
   * {@inheritdoc}
   */
  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $on = [];
    foreach ((array) $form_state->getValue('basemaps') as $i => $b) {
      if (!WebsiteViewCatalog::validTiles(trim((string) $b['url']))) {
        $form_state->setErrorByName("basemaps][$i][url", $this->t('Enter an https tile address containing {z}, {x} and {y}.'));
      }
      $labels = trim((string) $b['labels_url']);
      if ($labels !== '' && !WebsiteViewCatalog::validTiles($labels)) {
        $form_state->setErrorByName("basemaps][$i][labels_url", $this->t('Enter an https tile address containing {z}, {x} and {y}, or leave it empty.'));
      }
      if (!empty($b['enabled'])) {
        $on[] = $b['key'];
      }
    }
    if (!in_array($form_state->getValue('default_basemap'), $on, TRUE)) {
      $form_state->setErrorByName('default_basemap', $this->t('The starting base map must be one you offer.'));
    }
    foreach (self::rows($form_state->getValue('regions')) as $r) {
      if (count($r) !== 4 || $r[0] === '' || !is_numeric($r[1]) || !is_numeric($r[2]) || !is_numeric($r[3]) || abs((float) $r[1]) > 85 || abs((float) $r[2]) > 180 || $r[3] < 1 || $r[3] > 18) {
        $form_state->setErrorByName('regions', $this->t('Check the region line "@line". Use name | latitude | longitude | zoom.', ['@line' => implode(' | ', $r)]));
        break;
      }
    }
    foreach (self::rows($form_state->getValue('feeds')) as $r) {
      if (count($r) !== 2 || $r[0] === '' || $r[1] === '') {
        $form_state->setErrorByName('feeds', $this->t('Check the feed line "@line". Use layer key | tab name.', ['@line' => implode(' | ', $r)]));
        break;
      }
    }
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $c = $this->config(WebsiteViewCatalog::CONFIG);
    $clean = static fn ($v): string => trim(strip_tags((string) $v));
    foreach (['label', 'focus', 'announcement', 'default_basemap'] as $k) {
      $c->set($k, $clean($form_state->getValue($k)));
    }
    foreach (array_keys(self::BOOLS) as $k) {
      $c->set($k, (bool) $form_state->getValue($k));
    }
    foreach (['page_size', 'quick_count'] as $k) {
      $c->set($k, (int) $form_state->getValue($k));
    }
    foreach (['center_lat', 'center_lon'] as $k) {
      $c->set($k, (float) $form_state->getValue($k));
    }
    foreach (['hidden_ticker', 'nearby_layers'] as $k) {
      $c->set($k, array_values(array_unique(array_filter(array_column(self::rows($form_state->getValue($k)), 0)))));
    }
    $mid = (int) $form_state->getValue('default_picture');
    $media = $mid ? $this->entityTypeManager->getStorage('media')->load($mid) : NULL;
    $c->set('default_picture', $media ? $media->uuid() : '');
    $bases = [];
    foreach ((array) $form_state->getValue('basemaps') as $b) {
      $bases[] = [
        'key' => (string) $b['key'],
        'label' => $clean($b['label']),
        'url' => trim((string) $b['url']),
        'labels_url' => trim((string) $b['labels_url']),
        'max_zoom' => (int) $b['max_zoom'],
        'credit' => $clean($b['credit']),
        'enabled' => (bool) $b['enabled'],
      ];
    }
    $c->set('basemaps', $bases);
    $regions = [];
    foreach (self::rows($form_state->getValue('regions')) as $i => $r) {
      $regions[] = [
        'key' => (WebsiteViewCatalog::slug($r[0]) ?: 'region') . '-' . $i,
        'label' => $clean($r[0]),
        'lat' => (float) $r[1],
        'lon' => (float) $r[2],
        'zoom' => (float) $r[3],
      ];
    }
    $c->set('regions', $regions);
    $c->set('feeds', array_map(
      static fn ($r) => ['layer' => $clean($r[0]), 'label' => $clean($r[1])],
      self::rows($form_state->getValue('feeds'))
    ));
    $c->set('labels', array_map($clean, (array) $form_state->getValue('labels')));
    $showMapValues = (array) $form_state->getValue('show_map_on_first_open');
    $showMapClean = [];
    foreach (SiteAppRegistry::SITES as $siteInfo) {
      $siteKey = (string) $siteInfo['key'];
      $showMapClean[$siteKey] = array_key_exists($siteKey, $showMapValues) ? (bool) $showMapValues[$siteKey] : TRUE;
    }
    $c->set('show_map_on_first_open', $showMapClean);
    $c->save();
    $this->exportScheduler->markDirty();
    parent::submitForm($form, $form_state);
  }

  /**
   * Loads a media entity by UUID.
   */
  private function media(string $uuid) {
    $found = $this->entityTypeManager->getStorage('media')->loadByProperties(['uuid' => $uuid]);
    return reset($found) ?: NULL;
  }

  /**
   * Splits pipe-delimited multiline textarea rows.
   *
   * @return list<list<string>>
   *   Parsed rows of trimmed cells.
   */
  private static function rows(mixed $v): array {
    $out = [];
    foreach (preg_split('/\R/', (string) $v) as $line) {
      if (trim($line) !== '') {
        $out[] = array_map('trim', explode('|', $line));
      }
    }
    return $out;
  }

}
