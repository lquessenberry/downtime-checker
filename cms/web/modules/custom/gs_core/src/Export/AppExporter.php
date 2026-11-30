<?php

declare(strict_types=1);

namespace Drupal\gs_core\Export;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\State\StateInterface;
use Psr\Log\LoggerInterface;

/**
 * Builds the static app export: versioned, content-hashed JSON files.
 *
 * Shapes follow cms/docs/APP-DISPLAY-CONTRACT.md (what the globe reads today)
 * and the JSON Schemas in gs_core/schema/. Drupal is never on the hot path:
 * the app and the poller read these files (served statically, immutable when
 * hashed), and the last good export keeps working if Drupal is down.
 *
 * Every hashed file is deterministic: the same content gives the same bytes,
 * so an unchanged domain keeps its hash, URL and browser cache across exports.
 */
final class AppExporter {

  public const SCHEMA_VERSION = 1;

  /**
   * Hashed file name length (hex chars of xxh128). 64 bits: collision-safe here.
   */
  private const HASH_CHARS = 16;

  private const JSON_FLAGS = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR;

  /** Source fields that never leave Drupal. */
  public const INTERNAL_SOURCE_FIELDS = ['field_secret_ref', 'field_notes', 'field_health_last_error', 'field_request_budget'];

  public function __construct(
    private readonly FieldReader $read,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly FileSystemInterface $fs,
    private readonly StateInterface $state,
    private readonly LoggerInterface $logger,
    private readonly ?ModuleHandlerInterface $moduleHandler = NULL,
  ) {}

  // ------------------------------------------------------------------ build

  /**
   * Builds every export payload in memory.
   *
   * @return array{files: array<string, array>, pin_files: array<string, array>, settings: array}
   */
  public function build(): array {
    $cfg = $this->configFactory->get('gs_core.settings');

    $mn = $this->read->single('node', 'field_machine_name');
    $tmn = $this->read->single('taxonomy_term', 'field_machine_name');

    // Plan tiers: rank decides the lock flag. Gating is not enforced yet; the
    // app only shows a lock and the preview video (DATA-MODEL.md section 5).
    $tiers = $this->read->base('taxonomy_term', 'gs_plan_tier');
    $rank = $this->read->single('taxonomy_term', 'field_rank');
    $tierOut = [];
    $tierRank = [];
    foreach ($tiers as $tid => $t) {
      $key = (string) ($tmn[$tid] ?? '');
      $tierRank[$tid] = (int) ($rank[$tid] ?? $t['weight']);
      $tierOut[] = ['key' => $key, 'label' => $t['label'], 'rank' => $tierRank[$tid], 'description' => self::plain($t['description'])];
    }
    usort($tierOut, static fn ($a, $b) => $a['rank'] <=> $b['rank']);
    $tierKey = static fn (?int $tid): string => $tid && isset($tiers[$tid]) ? (string) ($tmn[$tid] ?? 'free') : 'free';
    $tierRankOf = static fn (?int $tid): int => $tid && isset($tierRank[$tid]) ? $tierRank[$tid] : 0;

    // ---------------------------------------------------------------- groups
    $groups = $this->read->base('taxonomy_term', 'gs_layer_group');
    $gIcon = $this->read->single('taxonomy_term', 'field_icon_key');
    $gTier = $this->read->single('taxonomy_term', 'field_min_tier', 'target_id');
    $gPick = $this->read->single('taxonomy_term', 'field_picker_id');
    $gView = $this->read->single('taxonomy_term', 'field_view_bbox');
    $gViewP = $this->read->single('taxonomy_term', 'field_view_bbox_phone');
    $groupOut = [];
    $groupKey = [];
    foreach ($groups as $tid => $g) {
      $groupKey[$tid] = (string) ($tmn[$tid] ?? '');
    }
    foreach ($groups as $tid => $g) {
      $tier = isset($gTier[$tid]) ? (int) $gTier[$tid] : NULL;
      $groupOut[] = [
        'key' => $groupKey[$tid],
        'label' => $g['label'],
        'weight' => $g['weight'],
        'parent' => $g['parent'] && isset($groupKey[$g['parent']]) ? $groupKey[$g['parent']] : NULL,
        'subtitle' => self::plain($g['description']),
        'picker_id' => ($gPick[$tid] ?? '') !== '' ? (string) $gPick[$tid] : $groupKey[$tid],
        'icon_key' => (string) ($gIcon[$tid] ?? ''),
        'view' => self::bbox($gView[$tid] ?? NULL),
        'view_phone' => self::bbox($gViewP[$tid] ?? NULL),
        'min_tier' => $tierKey($tier),
        'locked' => $tierRankOf($tier) > 0,
      ];
    }
    usort($groupOut, static fn ($a, $b) => [$a['weight'], $a['key']] <=> [$b['weight'], $b['key']]);
    $groupWeight = array_column($groupOut, 'weight', 'key');
    $groupTierRank = [];
    foreach ($groups as $tid => $g) {
      $groupTierRank[$groupKey[$tid]] = isset($gTier[$tid]) ? $tierRankOf((int) $gTier[$tid]) : 0;
    }

    // --------------------------------------------------------------- sources
    $sources = $this->read->base('node', 'gs_data_source');
    $sMode = $this->read->single('node', 'field_access_mode');
    $sStatus = $this->read->single('node', 'field_status');
    $sProv = $this->read->single('node', 'field_provider', 'target_id');
    $sEndpoint = $this->read->single('node', 'field_endpoint');
    $sDocs = $this->read->single('node', 'field_docs_url', 'uri');
    $sFormat = $this->read->single('node', 'field_format');
    $sAuth = $this->read->single('node', 'field_auth');
    $sCad = $this->read->single('node', 'field_cadence_seconds');
    $sStore = $this->read->single('node', 'field_storage_path');
    $sLic = $this->read->single('node', 'field_license', 'target_id');
    $sLicNote = $this->read->single('node', 'field_license_note');
    $sOk = $this->read->single('node', 'field_health_last_ok');
    $sourceKey = [];
    foreach ($sources as $nid => $s) {
      $status = (string) ($sStatus[$nid] ?? 'active');
      $mode = (string) ($sMode[$nid] ?? '');
      // Candidates are catalogued but not wired; retired ones are gone.
      if ($status === 'retired' || $status === 'candidate' || $mode === 'candidate') {
        unset($sources[$nid]);
        continue;
      }
      $sourceKey[$nid] = (string) ($mn[$nid] ?? '');
    }

    // ------------------------------------------------------------- providers
    $providers = $this->read->base('node', 'gs_provider');
    $pKind = $this->read->single('node', 'field_provider_kind');
    $pUrl = $this->read->single('node', 'field_url', 'uri');
    $pTerms = $this->read->single('node', 'field_terms');
    $pLic = $this->read->single('node', 'field_license', 'target_id');
    $pDes = $this->read->single('node', 'field_is_designator');
    $pLegal = $this->read->single('node', 'field_legal_status');
    $pIcon = $this->read->single('node', 'field_icon', 'target_id');
    $licenses = $this->read->base('taxonomy_term', 'gs_license');
    $lCom = $this->read->single('taxonomy_term', 'field_commercial_use');
    $lUrl = $this->read->single('taxonomy_term', 'field_url', 'uri');
    $licKey = static fn ($tid) => $tid && isset($licenses[(int) $tid]) ? (string) ($tmn[(int) $tid] ?? '') : NULL;

    // ---------------------------------------------------------------- layers
    $layers = $this->read->base('node', 'gs_layer');
    $f = fn (string $field, string $col = 'value') => $this->read->single('node', $field, $col);
    $lGroup = $f('field_layer_group', 'target_id');
    $lSub = $f('field_subgroup');
    $lKind = $f('field_layer_kind');
    $lDesc = $f('field_description');
    $lCredit = $f('field_credit');
    $lCreditUrl = $f('field_credit_url', 'uri');
    $lCaveat = $f('field_caveat');
    $lOpt = $f('field_opt_in');
    $lSens = $f('field_sensitivity');
    $lTier = $f('field_min_tier', 'target_id');
    $lColor = $f('field_color');
    $lIconKey = $f('field_icon_key');
    $lMarker = $f('field_marker_icon', 'target_id');
    $lVideo = $f('field_preview_video', 'target_id');
    $lLang = $f('field_language', 'target_id');
    $lApi = $f('field_api_path');
    $lRefresh = $f('field_refresh_seconds');
    $lRender = $f('field_render_config');
    $lStatus = $f('field_status');
    $lWeight = $f('field_weight');
    $lModule = $f('field_app_module');
    $lLegacy = $f('field_legacy_key');
    $lSwatch = $f('field_swatch');
    $lLegend = $f('field_legend');
    $lView = $f('field_overview_bbox');
    $lNearby = $f('field_nearby');
    $lSources = $this->read->values('node', 'field_sources', 'target_id');
    $lRegions = $this->read->values('node', 'field_regions', 'target_id');
    $lTags = $this->read->values('node', 'field_tags', 'target_id');
    $lRelated = $this->read->values('node', 'field_related_layers', 'target_id');
    $media = $this->read->mediaFiles(array_merge(array_values($lMarker), array_values($lVideo), array_values($pIcon)));

    $layerOut = [];
    $layerKeyById = [];
    $sourceLayers = [];
    foreach ($layers as $nid => $l) {
      if (($lStatus[$nid] ?? 'active') !== 'active' || !isset($lGroup[$nid], $groups[(int) $lGroup[$nid]])) {
        continue;
      }
      $layerKeyById[$nid] = (string) ($mn[$nid] ?? '');
    }
    foreach ($layerKeyById as $nid => $key) {
      $group = $groupKey[(int) $lGroup[$nid]];
      $render = self::jsonObject($lRender[$nid] ?? NULL);
      $tid = isset($lTier[$nid]) ? (int) $lTier[$nid] : NULL;
      $rankEff = max($tierRankOf($tid), $groupTierRank[$group] ?? 0);
      $srcKeys = [];
      foreach ($lSources[$nid] ?? [] as $sid) {
        if (isset($sourceKey[(int) $sid])) {
          $srcKeys[] = $sourceKey[(int) $sid];
          $sourceLayers[(int) $sid][] = $key;
        }
      }
      $video = isset($lVideo[$nid]) ? ($media[(int) $lVideo[$nid]]['url'] ?? NULL) : NULL;
      $inPicker = !array_key_exists('in_picker', $render) || $render['in_picker'] !== FALSE;
      unset($render['in_picker']);
      $layerOut[] = [
        'key' => $key,
        'legacy_key' => ($lLegacy[$nid] ?? '') !== '' ? (string) $lLegacy[$nid] : $key,
        'name' => $layers[$nid]['label'],
        'group' => $group,
        'sub' => (string) ($lSub[$nid] ?? ''),
        'kind' => (string) ($lKind[$nid] ?? ''),
        'module' => (string) ($lModule[$nid] ?? ''),
        'in_picker' => $inPicker,
        'weight' => isset($lWeight[$nid]) ? (int) $lWeight[$nid] : NULL,
        'color' => (string) ($lColor[$nid] ?? ''),
        'swatch' => (string) ($lSwatch[$nid] ?? ''),
        'legend' => self::jsonList($lLegend[$nid] ?? NULL),
        'icon_key' => (string) ($lIconKey[$nid] ?? ''),
        'marker_icon' => isset($lMarker[$nid]) ? ($media[(int) $lMarker[$nid]]['url'] ?? NULL) : NULL,
        'desc' => self::plain($lDesc[$nid] ?? ''),
        'credit' => self::plain($lCredit[$nid] ?? ''),
        'credit_url' => self::publicUrl($lCreditUrl[$nid] ?? NULL),
        'caveat' => self::plain($lCaveat[$nid] ?? ''),
        'opt_in' => (bool) ($lOpt[$nid] ?? FALSE),
        'sensitivity' => (string) ($lSens[$nid] ?? 'none'),
        'min_tier' => $rankEff > 0 && $tierRankOf($tid) < $rankEff ? self::tierForRank($tierOut, $rankEff) : $tierKey($tid),
        'locked' => $rankEff > 0,
        'preview_video' => $video,
        'api_path' => (string) ($lApi[$nid] ?? ''),
        'refresh' => (int) ($lRefresh[$nid] ?? 0),
        'overview' => self::bbox($lView[$nid] ?? NULL),
        'nearby' => (bool) ($lNearby[$nid] ?? FALSE),
        'language' => isset($lLang[$nid]) ? ($tmn[(int) $lLang[$nid]] ?? NULL) : NULL,
        'regions' => self::keys($lRegions[$nid] ?? [], $tmn),
        'topics' => self::keys($lTags[$nid] ?? [], $tmn),
        'related' => self::keys($lRelated[$nid] ?? [], $layerKeyById),
        'sources' => $srcKeys,
        'render' => (object) $render,
      ];
    }
    // Picker order: group weight, layer weight (unset last), then name. One sort, O(n log n).
    usort($layerOut, static function (array $a, array $b) use ($groupWeight): int {
      return [$groupWeight[$a['group']] ?? PHP_INT_MAX, $a['weight'] ?? PHP_INT_MAX, strtolower($a['name']), $a['key']]
        <=> [$groupWeight[$b['group']] ?? PHP_INT_MAX, $b['weight'] ?? PHP_INT_MAX, strtolower($b['name']), $b['key']];
    });

    // ------------------------------------------------------- sources (public)
    $sourceOut = [];
    foreach ($sources as $nid => $s) {
      $sourceOut[] = [
        'key' => $sourceKey[$nid],
        'label' => $s['label'],
        'provider' => isset($sProv[$nid]) ? ($mn[(int) $sProv[$nid]] ?? NULL) : NULL,
        'access_mode' => (string) ($sMode[$nid] ?? ''),
        'status' => (string) ($sStatus[$nid] ?? 'active'),
        'format' => ($sFormat[$nid] ?? NULL) ?: NULL,
        'auth' => (string) ($sAuth[$nid] ?? 'none'),
        'endpoint' => (string) ($sEndpoint[$nid] ?? ''),
        'docs_url' => self::publicUrl($sDocs[$nid] ?? NULL),
        'license' => $licKey($sLic[$nid] ?? NULL),
        'license_note' => (string) ($sLicNote[$nid] ?? ''),
        'cadence_seconds' => (int) ($sCad[$nid] ?? 0),
        'storage_path' => (string) ($sStore[$nid] ?? ''),
        'last_ok' => isset($sOk[$nid]) ? self::utc((string) $sOk[$nid]) : NULL,
        'layers' => array_values(array_unique($sourceLayers[$nid] ?? [])),
      ];
    }
    usort($sourceOut, static fn ($a, $b) => strcmp($a['key'], $b['key']));

    // --------------------------------------------------------------- credits
    $provOut = [];
    foreach ($providers as $nid => $p) {
      $provOut[] = [
        'key' => (string) ($mn[$nid] ?? ''),
        'label' => $p['label'],
        'kind' => ($pKind[$nid] ?? NULL) ?: NULL,
        'url' => self::publicUrl($pUrl[$nid] ?? NULL),
        'terms' => (string) ($pTerms[$nid] ?? ''),
        'license' => $licKey($pLic[$nid] ?? NULL),
        'is_designator' => (bool) ($pDes[$nid] ?? FALSE),
        'legal_status' => (string) ($pLegal[$nid] ?? ''),
        'icon' => isset($pIcon[$nid]) ? ($media[(int) $pIcon[$nid]]['url'] ?? NULL) : NULL,
      ];
    }
    usort($provOut, static fn ($a, $b) => strcmp($a['key'], $b['key']));
    $licOut = [];
    foreach ($licenses as $tid => $t) {
      $licOut[] = ['key' => (string) ($tmn[$tid] ?? ''), 'label' => $t['label'], 'commercial_use' => (bool) ($lCom[$tid] ?? FALSE), 'url' => self::publicUrl($lUrl[$tid] ?? NULL)];
    }
    usort($licOut, static fn ($a, $b) => strcmp($a['key'], $b['key']));
    $srcByKey = array_column($sourceOut, NULL, 'key');
    $layerCredits = [];
    foreach ($layerOut as $l) {
      $provs = [];
      foreach ($l['sources'] as $sk) {
        if (!empty($srcByKey[$sk]['provider'])) {
          $provs[] = $srcByKey[$sk]['provider'];
        }
      }
      $layerCredits[$l['key']] = ['text' => $l['credit'], 'url' => $l['credit_url'], 'providers' => array_values(array_unique($provs))];
    }

    // ------------------------------------------------------------------ pins
    $pins = $this->read->base('node', 'gs_pin');
    $pGeo = $this->read->values('node', 'field_geo', ['lat', 'lon']);
    $pPlace = $f('field_place');
    $pDate = $f('field_date_label');
    $pSum = $f('field_summary');
    $pDet = $f('field_details');
    $pCat = $f('field_category');
    $pSec = $f('field_sections');
    $pW = $f('field_weight');
    $pType = $f('field_pin_type');
    $pY0 = $f('field_year_start');
    $pY1 = $f('field_year_end');
    $pLayers = $this->read->values('node', 'field_layers', 'target_id');
    $pRefs = $this->read->values('node', 'field_references', 'uri');
    $pinsByLayer = [];
    foreach ($pins as $nid => $p) {
      $geo = $pGeo[$nid][0] ?? NULL;
      if (!$geo || !is_numeric($geo['lat'] ?? NULL) || !is_numeric($geo['lon'] ?? NULL)) {
        continue;
      }
      foreach ($pLayers[$nid] ?? [] as $lid) {
        if (!isset($layerKeyById[(int) $lid])) {
          continue;
        }
        $pinsByLayer[$layerKeyById[(int) $lid]][] = [
          'id' => (string) ($mn[$nid] ?? ''),
          'lat' => (float) $geo['lat'],
          'lon' => (float) $geo['lon'],
          'name' => $p['label'],
          'place' => (string) ($pPlace[$nid] ?? ''),
          'date' => (string) ($pDate[$nid] ?? ''),
          'summary' => self::plain($pSum[$nid] ?? ''),
          'details' => (string) ($pDet[$nid] ?? ''),
          'category' => (string) ($pCat[$nid] ?? ''),
          'sections' => self::jsonList($pSec[$nid] ?? NULL),
          'type' => (string) ($pType[$nid] ?? ''),
          'year_start' => isset($pY0[$nid]) ? (int) $pY0[$nid] : NULL,
          'year_end' => isset($pY1[$nid]) ? (int) $pY1[$nid] : NULL,
          'refs' => array_values(array_filter(array_map([self::class, 'publicUrl'], $pRefs[$nid] ?? []))),
          'w' => isset($pW[$nid]) ? (int) $pW[$nid] : PHP_INT_MAX,
        ];
      }
    }
    foreach ($pinsByLayer as &$list) {
      usort($list, static fn ($a, $b) => [$a['w'], $a['id']] <=> [$b['w'], $b['id']]);
    }
    unset($list);

    // Pin files: one per app pack (exact layers-data/pack-N.json shape), plus
    // one GeoJSON per non-pack pin layer, plus every pin as one GeoJSON.
    $pinFiles = [];
    $layerByKey = array_column($layerOut, NULL, 'key');
    $allFeatures = [];
    foreach ($pinsByLayer as $lkey => $list) {
      $render = (array) ($layerByKey[$lkey]['render'] ?? []);
      $pack = $render['pack'] ?? NULL;
      if (is_string($pack) && preg_match('/^pack-(\d+)\.json$/', $pack, $m)) {
        $name = 'pins/pack-' . $m[1];
        $pinFiles[$name] ??= ['ext' => 'json', 'payload' => ['pack' => (int) $m[1], 'layers' => []], 'count' => 0];
        $pinFiles[$name]['payload']['layers'][$lkey] = array_map(static fn ($p) => [$p['lat'], $p['lon'], $p['name'], $p['place'], $p['date'], $p['summary'], $p['details']], $list);
        $pinFiles[$name]['count'] += count($list);
      }
      else {
        $name = 'pins/' . $lkey;
        $pinFiles[$name] = ['ext' => 'geojson', 'payload' => self::featureCollection($lkey, $list), 'count' => count($list)];
      }
      foreach (self::featureCollection($lkey, $list)['features'] as $feat) {
        $allFeatures[] = $feat;
      }
    }
    ksort($pinFiles);
    foreach ($pinFiles as &$pf) {
      if (isset($pf['payload']['layers'])) {
        ksort($pf['payload']['layers']);
      }
    }
    unset($pf);

    // ------------------------------------------------------------ simulators
    $sims = $this->read->base('node', 'gs_simulator');
    $smMode = $f('field_hazard_mode');
    $smGroup = $f('field_sim_group');
    $smClass = $f('field_sim_class');
    $smColor = $f('field_color');
    $smFile = $f('field_data_file');
    $smParam = $f('field_parameters');
    $smTier = $f('field_min_tier', 'target_id');
    $smTrial = $f('field_trial_runs');
    $smVideo = $f('field_preview_video', 'target_id');
    $smReviewed = $f('field_last_reviewed');
    $smW = $f('field_weight');
    $smDisc = $f('field_disclaimer');
    $smHist = $this->read->values('node', 'field_history', 'target_id');
    $smSrc = $this->read->values('node', 'field_sources', 'target_id');
    $simMedia = $this->read->mediaFiles(array_values($smVideo));
    $simOut = [];
    foreach ($sims as $nid => $s) {
      $tid = isset($smTier[$nid]) ? (int) $smTier[$nid] : NULL;
      $simOut[] = [
        'key' => (string) ($mn[$nid] ?? ''),
        'name' => $s['label'],
        'mode' => (string) ($smMode[$nid] ?? ''),
        'group' => (string) ($smGroup[$nid] ?? ''),
        'class' => (string) ($smClass[$nid] ?? ''),
        'color' => (string) ($smColor[$nid] ?? ''),
        'file' => (string) ($smFile[$nid] ?? ''),
        'weight' => isset($smW[$nid]) ? (int) $smW[$nid] : NULL,
        'min_tier' => $tierKey($tid),
        'locked' => $tierRankOf($tid) > 0,
        'trial_runs' => (int) ($smTrial[$nid] ?? 1),
        'preview_video' => isset($smVideo[$nid]) ? ($simMedia[(int) $smVideo[$nid]]['url'] ?? NULL) : NULL,
        'parameters' => (object) self::jsonObject($smParam[$nid] ?? NULL),
        'history' => self::keys($smHist[$nid] ?? [], $mn),
        'sources' => self::keys(array_filter($smSrc[$nid] ?? [], static fn ($id) => isset($sourceKey[(int) $id])), $sourceKey),
        'disclaimer' => self::plain($smDisc[$nid] ?? ''),
        'last_reviewed' => isset($smReviewed[$nid]) ? substr((string) $smReviewed[$nid], 0, 10) : NULL,
      ];
    }
    usort($simOut, static fn ($a, $b) => [$a['mode'], $a['weight'] ?? PHP_INT_MAX, $a['key']] <=> [$b['mode'], $b['weight'] ?? PHP_INT_MAX, $b['key']]);
    $modes = (array) ($cfg->get('simulator_modes') ?? []);

    // ----------------------------------------------------------------- icons
    $iconLayers = [];
    foreach ($layerOut as $l) {
      $render = (array) $l['render'];
      $iconLayers[$l['key']] = (object) array_filter([
        'icon_key' => $l['icon_key'] ?: NULL,
        'marker' => $l['marker_icon'],
        'color' => $l['color'] ?: NULL,
        'swatch' => $l['swatch'] ?: NULL,
        'swatch_class' => $render['swatch_class'] ?? NULL,
      ], static fn ($v) => $v !== NULL);
    }
    $iconMedia = [];
    foreach ($media as $mid => $m) {
      $iconMedia[] = ['id' => $mid] + $m;
    }

    // ------------------------------------------------------------------ i18n
    $langs = $this->read->base('taxonomy_term', 'gs_language');
    $rtl = $this->read->single('taxonomy_term', 'field_rtl');
    $langOut = [];
    foreach ($langs as $tid => $t) {
      $langOut[] = ['code' => (string) ($tmn[$tid] ?? ''), 'label' => $t['label'], 'rtl' => (bool) ($rtl[$tid] ?? FALSE)];
    }
    usort($langOut, static fn ($a, $b) => strcmp($a['code'], $b['code']));
    $strings = ['groups' => [], 'group_subtitles' => [], 'layers' => [], 'simulator_modes' => []];
    foreach ($groupOut as $g) {
      $strings['groups'][$g['key']] = $g['label'];
      if ($g['subtitle'] !== '') {
        $strings['group_subtitles'][$g['key']] = $g['subtitle'];
      }
    }
    foreach ($layerOut as $l) {
      $strings['layers'][$l['key']] = $l['name'];
    }
    foreach ($modes as $k => $m) {
      $strings['simulator_modes'][$k] = ['title' => $m['title'] ?? '', 'rail' => $m['rail'] ?? '', 'lede' => $m['lede'] ?? ''];
    }

    // ------------------------------------------- registry (drop-in for the app)
    $regChanged = 0;
    foreach ($layerKeyById as $nid => $key) {
      if (($lModule[$nid] ?? '') === 'GsaExtraLayers') {
        $regChanged = max($regChanged, $layers[$nid]['changed']);
      }
    }
    $registry = $this->registryCompat($layerOut, $groupOut, $regChanged ? gmdate('Y-m-d', $regChanged) : '');

    // Relative to the file itself; the schemas ship next to the export (schema/).
    $schema = fn (string $name) => 'schema/' . $name . '.schema.json';
    $files = [
      'groups' => ['$schema' => $schema('groups'), 'schema_version' => self::SCHEMA_VERSION, 'items' => $groupOut],
      'layers' => ['$schema' => $schema('layers'), 'schema_version' => self::SCHEMA_VERSION, 'items' => $layerOut],
      'sources' => ['$schema' => $schema('sources'), 'schema_version' => self::SCHEMA_VERSION, 'items' => $sourceOut],
      'credits' => ['$schema' => $schema('credits'), 'schema_version' => self::SCHEMA_VERSION, 'providers' => $provOut, 'licenses' => $licOut, 'layers' => (object) $layerCredits],
      'simulators' => ['$schema' => $schema('simulators'), 'schema_version' => self::SCHEMA_VERSION, 'disclaimer' => (string) $cfg->get('simulator_disclaimer'), 'modes' => (object) $modes, 'items' => $simOut],
      'icons' => ['$schema' => $schema('icons'), 'schema_version' => self::SCHEMA_VERSION, 'groups' => (object) array_column($groupOut, 'icon_key', 'key'), 'layers' => (object) $iconLayers, 'media' => $iconMedia],
      'i18n.en' => ['$schema' => $schema('i18n'), 'schema_version' => self::SCHEMA_VERSION, 'locale' => 'en', 'dir' => 'ltr', 'languages' => $langOut, 'strings' => $strings],
      'registry' => $registry,
      'pins' => ['type' => 'FeatureCollection', 'features' => $allFeatures],
    ];
    // Add-on modules (gs_wiring) add their own files or i18n strings. Every
    // added file needs a schema of the same name in gs_core/schema/.
    $this->moduleHandler?->alter('gs_export_files', $files, $this->read);
    return [
      'files' => $files,
      'pin_files' => $pinFiles,
      'settings' => ['plan_tiers' => $tierOut],
    ];
  }

  /**
   * window.GSX_REGISTRY as extra-layers-registry.js has it, rebuilt from the
   * CMS (registry layers only), so extra-layers.js can switch with one line.
   */
  private function registryCompat(array $layerOut, array $groupOut, string $version): array {
    $reg = [];
    $groupsWithOther = [];
    foreach ($layerOut as $l) {
      if ($l['module'] !== 'GsaExtraLayers') {
        $groupsWithOther[$l['group']] = TRUE;
        continue;
      }
      $render = (array) $l['render'];
      $row = ['key' => $l['key'], 'name' => $l['name'], 'group' => $l['group'], 'sub' => $l['sub'], 'kind' => $l['kind']];
      if ($l['color'] !== '') {
        $row['color'] = $l['color'];
      }
      $row += ['desc' => $l['desc'], 'credit' => $l['credit']];
      if ($l['api_path'] !== '') {
        $row['url'] = $l['api_path'];
      }
      if ($l['refresh'] > 0) {
        $row['refresh'] = $l['refresh'];
      }
      unset($render['swatch_class']);
      $row += $render;
      $reg[] = [$l['weight'] ?? PHP_INT_MAX, $l['key'], $row];
    }
    usort($reg, static fn ($a, $b) => [$a[0], $a[1]] <=> [$b[0], $b[1]]);
    $layers = array_column($reg, 2);
    $regGroups = array_flip(array_column($layers, 'group'));
    $new = [];
    foreach ($groupOut as $g) {
      if (isset($regGroups[$g['key']]) && !isset($groupsWithOther[$g['key']])) {
        $new[] = ['id' => $g['key'], 'label' => $g['label']];
      }
    }
    return ['version' => $version, 'newGroups' => $new, 'layers' => $layers];
  }

  /**
   * In-memory build for the live preview (gs_preview): never written, never
   * hashed into the public export. $drafts also reads unpublished items.
   */
  public function buildPreview(bool $drafts = TRUE): array {
    return $drafts ? $this->read->withUnpublished(fn () => $this->build()) : $this->build();
  }

  // ------------------------------------------------------------------ write

  /**
   * Builds and writes the export. Unchanged files keep their hash and are not rewritten.
   *
   * @return array<string, mixed>
   *   Stats: ms, files, bytes, gz_bytes, revision, changed.
   */
  public function export(bool $write = TRUE): array {
    $t0 = hrtime(TRUE);
    $cfg = $this->configFactory->get('gs_core.settings');
    $built = $this->build();
    $tBuild = (hrtime(TRUE) - $t0) / 1e6;
    $algo = in_array('xxh128', hash_algos(), TRUE) ? 'xxh128' : 'sha256';
    $base = rtrim((string) ($cfg->get('export.directory') ?: 'public://gs-export'), '/') . '/api/' . ($cfg->get('export.api_version') ?: 'v1');
    $dir = $this->fs->realpath($base) ?: NULL;
    if ($write) {
      $this->fs->prepareDirectory($base, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
      $pinsDir = $base . '/pins';
      $this->fs->prepareDirectory($pinsDir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
      $schemaDir = $base . '/schema';
      $this->fs->prepareDirectory($schemaDir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
      $dir = $this->fs->realpath($base);
      $this->writeServerHints($dir);
      foreach (glob(dirname(__DIR__, 2) . '/schema/*.schema.json') ?: [] as $src) {
        $dst = $dir . '/schema/' . basename($src);
        if (!is_file($dst) || file_get_contents($dst) !== file_get_contents($src)) {
          self::atomicWrite($dst, (string) file_get_contents($src));
        }
      }
    }

    $entries = [];
    $written = 0;
    $all = [];
    foreach ($built['files'] as $name => $payload) {
      $all[$name] = ['ext' => $name === 'pins' ? 'geojson' : 'json', 'payload' => $payload, 'count' => self::countOf($payload)];
    }
    foreach ($built['pin_files'] as $name => $pf) {
      $all[$name] = $pf;
    }
    $bytes = 0;
    $gzBytes = 0;
    foreach ($all as $name => $spec) {
      $json = json_encode($spec['payload'], self::JSON_FLAGS);
      $hash = hash($algo, $json);
      $file = $name . '.' . substr($hash, 0, self::HASH_CHARS) . '.' . $spec['ext'];
      $gz = gzencode($json, 9);
      if ($write && !is_file($dir . '/' . $file)) {
        self::atomicWrite($dir . '/' . $file, $json);
        self::atomicWrite($dir . '/' . $file . '.gz', $gz);
        $written++;
      }
      $bytes += strlen($json);
      $gzBytes += strlen($gz);
      $entries[$name] = ['path' => $file, 'hash' => $hash, 'bytes' => strlen($json), 'gz_bytes' => strlen($gz), 'count' => $spec['count']];
    }
    ksort($entries);
    $revision = substr(hash($algo, implode("\n", array_map(static fn ($k, $e) => $k . ' ' . $e['hash'], array_keys($entries), $entries))), 0, self::HASH_CHARS);
    $prev = $this->state->get('gs_core.export_last', []);
    $generated = ($prev['revision'] ?? NULL) === $revision && !empty($prev['generated']) ? $prev['generated'] : gmdate('Y-m-d\TH:i:s\Z');
    $manifest = [
      'updated' => $generated,
      'hashAlgo' => $algo,
      'revision' => $revision,
      'files' => $entries,
    ];
    $appConfig = [
      '$schema' => 'schema/app-config.schema.json',
      'schema_version' => self::SCHEMA_VERSION,
      'api' => 'v1',
      'generated' => $generated,
      'revision' => $revision,
      'hashAlgo' => $algo,
      'base' => './',
      'gating' => ['enforced' => FALSE, 'plan_tiers' => $built['settings']['plan_tiers']],
      'cache' => ['hashed' => 'public, max-age=31536000, immutable', 'entry' => 'public, max-age=' . (int) ($cfg->get('export.manifest_max_age') ?? 60) . ', stale-while-revalidate=300'],
      'fallback' => 'If this file or any listed file fails to load, keep using the catalogs bundled with the app.',
      'files' => $entries,
    ];
    $tWrite = 0.0;
    if ($write) {
      $t1 = hrtime(TRUE);
      foreach (['manifest.json' => $manifest, 'app-config.json' => $appConfig] as $file => $payload) {
        $json = json_encode($payload, self::JSON_FLAGS | JSON_PRETTY_PRINT) . "\n";
        if (!is_file($dir . '/' . $file) || file_get_contents($dir . '/' . $file) !== $json) {
          self::atomicWrite($dir . '/' . $file, $json);
          self::atomicWrite($dir . '/' . $file . '.gz', gzencode($json, 9));
        }
      }
      $this->prune($dir, $entries);
      $this->state->set('gs_core.export_last', ['revision' => $revision, 'generated' => $generated, 'at' => time()]);
      $tWrite = (hrtime(TRUE) - $t1) / 1e6;
    }
    $ms = (hrtime(TRUE) - $t0) / 1e6;
    $stats = [
      'revision' => $revision, 'changed' => ($prev['revision'] ?? NULL) !== $revision, 'files' => count($entries),
      'written' => $written, 'bytes' => $bytes, 'gz_bytes' => $gzBytes, 'build_ms' => round($tBuild, 1),
      'write_ms' => round($tWrite, 1), 'ms' => round($ms, 1), 'peak_mb' => round(memory_get_peak_usage(TRUE) / 1048576, 1),
      'dir' => $dir, 'entries' => $entries,
    ];
    if ($write) {
      $this->logger->info('App export @rev: @n files, @kb KB (@gz KB gzip), @ms ms.', [
        '@rev' => $revision, '@n' => count($entries), '@kb' => round($bytes / 1024), '@gz' => round($gzBytes / 1024), '@ms' => round($ms),
      ]);
    }
    return $stats;
  }

  /**
   * Keeps the current generation plus the last N-1, so tabs that loaded an
   * older app-config.json can still fetch the files it names.
   */
  private function prune(string $dir, array $entries): void {
    $keep = max(1, (int) ($this->configFactory->get('gs_core.settings')->get('export.keep_generations') ?? 3));
    $gens = $this->state->get('gs_core.export_generations', []);
    $current = array_values(array_column($entries, 'path'));
    if (!$gens || end($gens) !== $current) {
      $gens[] = $current;
    }
    $gens = array_slice($gens, -$keep);
    $this->state->set('gs_core.export_generations', $gens);
    $live = [];
    foreach ($gens as $g) {
      foreach ($g as $p) {
        $live[$p] = TRUE;
        $live[$p . '.gz'] = TRUE;
      }
    }
    $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
    foreach ($it as $file) {
      $rel = substr($file->getPathname(), strlen($dir) + 1);
      if (preg_match('/\.[0-9a-f]{' . self::HASH_CHARS . '}\.(json|geojson)(\.gz)?$/', $rel) && !isset($live[$rel])) {
        @unlink($file->getPathname());
      }
    }
  }

  /**
   * Header hints for static hosts: Apache (.htaccess) and a Caddy snippet.
   */
  private function writeServerHints(string $dir): void {
    $origins = (array) ($this->configFactory->get('gs_core.settings')->get('cors.allowed_origins') ?? []);
    $re = implode('|', array_map(static fn ($o) => preg_quote($o, '#'), $origins));
    $htaccess = <<<HT
# Generated by gs_core (AppExporter). Static app export: hashed files never change.
<IfModule mod_headers.c>
  <FilesMatch "\\.[0-9a-f]{16}\\.(json|geojson)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "^(app-config|manifest)\\.json$">
    Header set Cache-Control "public, max-age=60, stale-while-revalidate=300"
  </FilesMatch>
  SetEnvIf Origin "^($re)$" GS_CORS=\$0
  Header set Access-Control-Allow-Origin "%{GS_CORS}e" env=GS_CORS
  Header merge Vary Origin
</IfModule>
<IfModule mod_mime.c>
  AddType application/geo+json .geojson
</IfModule>
Options -Indexes

HT;
    if (!is_file($dir . '/.htaccess') || file_get_contents($dir . '/.htaccess') !== $htaccess) {
      self::atomicWrite($dir . '/.htaccess', $htaccess);
    }
  }

  // ---------------------------------------------------------------- helpers

  private static function atomicWrite(string $path, string $data): void {
    $tmp = $path . '.tmp' . getmypid();
    if (file_put_contents($tmp, $data) === FALSE || !rename($tmp, $path)) {
      @unlink($tmp);
      throw new \RuntimeException("Could not write $path");
    }
  }

  private static function countOf(array $payload): ?int {
    foreach (['items', 'layers', 'features', 'providers'] as $k) {
      if (isset($payload[$k]) && is_array($payload[$k])) {
        return count($payload[$k]);
      }
    }
    return NULL;
  }

  /** Text for the app: tags removed, whitespace collapsed (the app renders plain text). */
  public static function plain(mixed $v): string {
    $s = html_entity_decode(strip_tags((string) ($v ?? '')), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace('/\s+/u', ' ', $s) ?? '');
  }

  /** Only http(s) links leave Drupal (no internal:, entity:, javascript:). */
  public static function publicUrl(mixed $uri): ?string {
    $uri = is_string($uri) ? trim($uri) : '';
    return preg_match('#^https?://#i', $uri) ? $uri : NULL;
  }

  /** "w,s,e,n" -> [w,s,e,n] floats, or NULL when absent or invalid. */
  public static function bbox(mixed $v): ?array {
    if (!is_string($v) || trim($v) === '') {
      return NULL;
    }
    $p = array_map('trim', explode(',', $v));
    if (count($p) !== 4 || array_filter($p, static fn ($x) => !is_numeric($x))) {
      return NULL;
    }
    $p = array_map('floatval', $p);
    return ($p[1] < $p[3] && abs($p[0]) <= 180 && abs($p[2]) <= 180 && $p[1] >= -90 && $p[3] <= 90) ? $p : NULL;
  }

  /**
   * A JSON object as a top-level array whose nested values stay objects, so
   * {"palette": {"0": "#ff0"}} round-trips as an object, not a list.
   */
  private static function jsonObject(mixed $v): array {
    $d = is_string($v) && $v !== '' ? json_decode($v, FALSE) : NULL;
    return $d instanceof \stdClass ? get_object_vars($d) : [];
  }

  private static function jsonList(mixed $v): array {
    $d = is_string($v) && $v !== '' ? json_decode($v, TRUE) : NULL;
    return is_array($d) && array_is_list($d) ? $d : [];
  }

  /** Entity ids -> machine names, skipping ids that are not exported. */
  private static function keys(array $ids, array $names): array {
    $out = [];
    foreach ($ids as $id) {
      if (isset($names[(int) $id]) && $names[(int) $id] !== '') {
        $out[] = (string) $names[(int) $id];
      }
    }
    return array_values(array_unique($out));
  }

  private static function tierForRank(array $tiers, int $rank): string {
    foreach ($tiers as $t) {
      if ($t['rank'] >= $rank) {
        return $t['key'];
      }
    }
    return 'free';
  }

  private static function utc(string $v): ?string {
    $ts = strtotime($v . (str_contains($v, 'Z') || str_contains($v, '+') ? '' : 'Z'));
    return $ts ? gmdate('Y-m-d\TH:i:s\Z', $ts) : NULL;
  }

  /** GeoJSON [lon, lat] order (RFC 7946); ids are the pin machine names. */
  private static function featureCollection(string $layer, array $list): array {
    $features = [];
    foreach ($list as $p) {
      $props = ['layer' => $layer, 'name' => $p['name'], 'place' => $p['place'], 'date' => $p['date'], 'summary' => $p['summary']];
      foreach (['details', 'category', 'type'] as $k) {
        if ($p[$k] !== '') {
          $props[$k] = $p[$k];
        }
      }
      foreach (['year_start', 'year_end'] as $k) {
        if ($p[$k] !== NULL) {
          $props[$k] = $p[$k];
        }
      }
      if ($p['sections']) {
        $props['sections'] = $p['sections'];
      }
      if ($p['refs']) {
        $props['refs'] = $p['refs'];
      }
      $features[] = ['type' => 'Feature', 'id' => $p['id'], 'geometry' => ['type' => 'Point', 'coordinates' => [$p['lon'], $p['lat']]], 'properties' => $props];
    }
    return ['type' => 'FeatureCollection', 'features' => $features];
  }

}
