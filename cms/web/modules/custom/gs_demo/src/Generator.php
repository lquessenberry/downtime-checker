<?php

declare(strict_types=1);

namespace Drupal\gs_demo;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\gs_marketing\Landing;
use Drupal\node\NodeInterface;

/**
 * Seeds the feature demos and generates a persona landing (/l/for-<persona>)
 * and persona demo (/demo/for-<persona>) for every persona. Data-driven: a
 * persona added later (seed, editor, or a new wave) gets both on its next
 * save or on drush gs:demo:seed. Add-only: an existing demo or landing is
 * never rewritten, so editor changes stay.
 *
 * All copy comes from the persona record (archetype, summary, pains, jobs,
 * tier note) and the feature demos; no figure is invented here.
 */
class Generator {

  /** Landing scenario => feature demo that shows it. */
  public const LANDING_DEMO = [
    'outages' => 'outages',
    'live-map' => 'outages',
    'hazards' => 'hazards',
    'skies' => 'skies',
    'infrastructure' => 'infrastructure',
    'nuclear' => 'nuclear',
    'space' => 'space',
    'global-status' => 'outages',
  ];

  /** Words in a persona's pain mapping that point at a feature demo. */
  public const HINTS = [
    'outages' => ['outage', 'grid', 'power', 'internet', 'in the dark', 'routing', 'status page', 'ping'],
    'hazards' => ['hazard', 'storm', 'fire', 'flood', 'weather', 'quake', 'river', 'radar', 'earth science'],
    'skies' => ['aircraft', 'air ', 'flight', 'jamming', 'gps', 'tfr', 'sky', 'traffic', 'vessel', 'ship', 'port', 'signal', 'sdr'],
    'infrastructure' => ['infrastructure', 'hospital', 'mesh', 'tower', 'plant', 'services', 'depot', 'comms', 'failover'],
    'nuclear' => ['nuclear', 'blast', 'detonation', 'simulator', 'history', 'historical'],
    'space' => ['space', 'satellite', 'aurora', 'iss', 'hf ', 'ionosonde'],
  ];

  public function __construct(
    protected EntityTypeManagerInterface $etm,
  ) {}

  /**
   * @return array<string, mixed>
   */
  public static function seed(): array {
    $d = json_decode((string) @file_get_contents(dirname(__DIR__) . '/seed/demos.json'), TRUE);
    return is_array($d) ? $d : [];
  }

  /**
   * Feature demos from seed/demos.json, then every persona.
   *
   * @return array{demos: list<string>, personas: list<string>}
   */
  public function run(): array {
    $made = ['demos' => [], 'personas' => []];
    foreach ((self::seed()['items'] ?? []) as $item) {
      if (is_array($item) && $this->ensureDemo($item)) {
        $made['demos'][] = (string) $item['id'];
      }
    }
    $storage = $this->etm->getStorage('node');
    $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_persona')->execute();
    foreach ($storage->loadMultiple($ids) as $persona) {
      foreach ($this->forPersona($persona) as $what) {
        $made['personas'][] = $what;
      }
    }
    return $made;
  }

  private function find(string $bundle, string $machine): ?NodeInterface {
    $found = $this->etm->getStorage('node')->loadByProperties(['type' => $bundle, 'field_machine_name' => $machine]);
    $n = $found ? reset($found) : NULL;
    return $n instanceof NodeInterface ? $n : NULL;
  }

  /**
   * Creates one demo node unless it exists. TRUE when created.
   *
   * @param array<string, mixed> $item
   */
  public function ensureDemo(array $item, array $personaIds = []): bool {
    $id = (string) ($item['id'] ?? '');
    if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,120}$/', $id) || $this->find('gs_demo', $id)) {
      return FALSE;
    }
    $node = $this->etm->getStorage('node')->create(['type' => 'gs_demo']);
    $node->setTitle(mb_substr((string) ($item['label'] ?? $id), 0, 250));
    $node->set('field_machine_name', $id);
    $node->set('field_headline', mb_substr((string) ($item['headline'] ?? ''), 0, 250));
    $node->set('field_body_md', (string) ($item['body'] ?? ''));
    $node->set('field_demo_kind', (string) ($item['kind'] ?? 'scan'));
    if (($item['source'] ?? '') !== '') {
      $node->set('field_demo_source', (string) $item['source']);
    }
    $node->set('field_demo_landing', (string) ($item['landing'] ?? ''));
    $node->set('field_demo_steps', (string) ($item['steps'] ?? ''));
    $node->set('field_demo_chain', (string) ($item['chain'] ?? ''));
    $node->set('field_cta_label', mb_substr((string) ($item['cta_label'] ?? 'Start 14-day trial'), 0, 250));
    $node->set('field_url', ['uri' => (string) ($item['cta_uri'] ?? 'internal:/pricing')]);
    $node->set('field_seo_title', mb_substr((string) ($item['seo_title'] ?? ''), 0, 250));
    $node->set('field_seo_description', mb_substr((string) ($item['seo_description'] ?? ''), 0, 160));
    $node->set('field_status', 'active');
    $node->set('field_noindex', FALSE);
    if ($personaIds) {
      $node->set('field_personas', array_map(static fn ($t) => ['target_id' => $t], $personaIds));
    }
    $node->setPublished();
    $node->setOwnerId(1);
    $node->save();
    return TRUE;
  }

  /**
   * @return list<string>
   */
  private static function lines(NodeInterface $n, string $field): array {
    if (!$n->hasField($field)) {
      return [];
    }
    return array_values(array_filter(array_map('trim', preg_split('/\R/', (string) $n->get($field)->value) ?: [])));
  }

  /**
   * Feature demos for a persona, in the order of its landings, then any its
   * pains point at. Data-driven from the persona record.
   *
   * @return list<string>
   */
  public static function chainFor(array $landings, array $pains): array {
    $chain = [];
    foreach ($landings as $l) {
      $d = self::LANDING_DEMO[$l] ?? NULL;
      if ($d && !in_array($d, $chain, TRUE)) {
        $chain[] = $d;
      }
    }
    foreach ($pains as $pain) {
      $hay = ' ' . mb_strtolower($pain) . ' ';
      foreach (self::HINTS as $demo => $words) {
        if (in_array($demo, $chain, TRUE)) {
          continue;
        }
        foreach ($words as $w) {
          if (str_contains($hay, $w)) {
            $chain[] = $demo;
            break;
          }
        }
      }
    }
    if ($chain === []) {
      $chain[] = 'outages';
    }
    // Outages first when it is in the chain at all is not forced: the persona's
    // own landing order decides. Keep at most four so the demo stays short.
    return array_slice($chain, 0, 4);
  }

  /**
   * The pain (left of " :: ") that best fits a demo, for its lead-in.
   */
  public static function leadFor(string $demo, array $pains, array $jobs, array &$used = []): string {
    $fallback = '';
    foreach (array_merge($pains, $jobs) as $line) {
      $hay = ' ' . mb_strtolower($line) . ' ';
      $text = trim(explode(' :: ', $line)[0]);
      foreach (self::HINTS[$demo] ?? [] as $w) {
        if (str_contains($hay, $w)) {
          if (!isset($used[$text])) {
            $used[$text] = TRUE;
            return $text;
          }
          $fallback = $fallback ?: $text;
        }
      }
    }
    return $fallback;
  }

  /**
   * Call to action from the persona's tier note: Data partner, Member trial
   * or Free.
   *
   * @return array{0: string, 1: string}
   */
  public static function cta(string $tierNote): array {
    $t = mb_strtolower(trim($tierNote));
    if (str_starts_with($t, 'data partner')) {
      return ['See Data partner plans', 'internal:/pricing'];
    }
    if (str_starts_with($t, 'free') || str_starts_with($t, 'mostly free')) {
      return ['Start free', 'internal:/subscribe/free'];
    }
    return ['Start 14-day trial', 'internal:/subscribe/supporter-monthly'];
  }

  public static function you(string $summary): string {
    $s = trim(strip_tags($summary));
    $s = preg_replace('/^Wants\b/u', 'You want', $s) ?? $s;
    $s = preg_replace('/^Needs\b/u', 'You need', $s) ?? $s;
    $s = preg_replace('/\b(she|he) can\b/u', 'you can', $s) ?? $s;
    return $s;
  }

  public static function lc(string $s): string {
    // "IT, SRE" stays; "County or regional" becomes "county or regional".
    return preg_match('/^\p{Lu}\p{Ll}/u', $s) ? mb_strtolower(mb_substr($s, 0, 1)) . mb_substr($s, 1) : $s;
  }

  /**
   * Persona landing and demo. Returns what was created.
   *
   * @return list<string>
   */
  public function forPersona(NodeInterface $persona): array {
    if ($persona->bundle() !== 'gs_persona') {
      return [];
    }
    $slug = (string) $persona->get('field_machine_name')->value;
    if (!preg_match('/^[a-z0-9][a-z0-9\-]{0,100}$/', $slug)) {
      return [];
    }
    $archetype = trim((string) ($persona->hasField('field_archetype') ? $persona->get('field_archetype')->value : '')) ?: (string) $persona->label();
    $summary = $persona->hasField('field_summary') ? (string) $persona->get('field_summary')->value : '';
    $pains = self::lines($persona, 'field_persona_pains');
    $jobs = self::lines($persona, 'field_persona_jobs');
    $landings = [];
    if ($persona->hasField('field_persona_landings')) {
      foreach ($persona->get('field_persona_landings')->referencedEntities() as $l) {
        $landings[] = (string) $l->get('field_machine_name')->value;
      }
    }
    $tierNote = $persona->hasField('field_persona_tier_note') ? (string) $persona->get('field_persona_tier_note')->value : '';
    [$ctaLabel, $ctaUri] = self::cta($tierNote);
    $chain = self::chainFor($landings, $pains);
    $made = [];
    $pid = (int) $persona->id();
    $who = self::lc($archetype);

    $steps = [];
    $used = [];
    foreach ($chain as $d) {
      $demo = $this->find('gs_demo', $d);
      $label = $demo ? (string) $demo->label() : ucfirst($d);
      $label = trim(preg_replace('/\s+demo$/i', '', $label) ?? $label);
      $lead = str_replace('|', '/', self::leadFor($d, $pains, $jobs, $used));
      $steps[] = "$d | $label | | | $lead";
    }
    $demoSlug = 'for-' . $slug;
    if ($this->ensureDemo([
      'id' => $demoSlug,
      'label' => 'Demo for the ' . $who,
      'kind' => 'chain',
      'source' => '',
      'landing' => $demoSlug,
      'headline' => 'Your demo: built for the ' . $who,
      'body' => self::you($summary) . "\n\nThis demo plays the parts of Global Status that answer that, one after another, from cached data.",
      'steps' => implode("\n", $steps),
      'chain' => implode(', ', $chain),
      'cta_label' => $ctaLabel,
      'cta_uri' => $ctaUri,
      'seo_title' => 'Global Status demo for the ' . $who,
      'seo_description' => self::you($summary),
    ], [$pid])) {
      $made[] = 'demo:' . $demoSlug;
    }

    if (!$this->find('gs_landing_page', $demoSlug)) {
      $body = self::you($summary) . "\n\n## What gets in the way\n";
      foreach ($pains as $p) {
        $body .= '- ' . trim(explode(' :: ', $p)[0]) . "\n";
      }
      $body .= "\n## What you can do here\n";
      foreach ($jobs as $j) {
        $body .= '- ' . $j . "\n";
      }
      $body .= "\n## Demos for you\n- [Your guided demo](/demo/$demoSlug)\n";
      foreach ($chain as $d) {
        $demo = $this->find('gs_demo', $d);
        if ($demo) {
          $body .= '- [' . $demo->label() . "](/demo/$d)\n";
        }
      }
      $reads = $this->taggedWiki($pid);
      $text = implode("\n", array_merge($pains, self::lines($persona, 'field_persona_channels'), self::lines($persona, 'field_persona_content_ideas')));
      if (stripos($text, 'pyrateradio') !== FALSE) {
        foreach ($this->wikiByPrefix('pyrateradio') as $w) {
          if (!in_array($w, $reads, TRUE)) {
            $reads[] = $w;
          }
        }
      }
      if ($reads) {
        $body .= "\n## Read next\n";
        foreach ($reads as [$title, $wslug]) {
          $body .= "- [$title](/wiki/$wslug)\n";
        }
      }
      $node = $this->etm->getStorage('node')->create(['type' => 'gs_landing_page']);
      $node->setTitle(mb_substr('For the ' . $who, 0, 250));
      $node->set('field_machine_name', $demoSlug);
      $node->set('field_headline', mb_substr('Built for the ' . $who, 0, 250));
      $node->set('field_body_md', $body);
      $node->set('field_cta_label', $ctaLabel);
      $node->set('field_url', ['uri' => $ctaUri]);
      $node->set('field_seo_title', mb_substr('Global Status for the ' . $who, 0, 250));
      $node->set('field_seo_description', mb_substr(self::you($summary), 0, 160));
      $node->set('field_status', 'active');
      $node->set('field_noindex', FALSE);
      if ($node->hasField('field_hero_beats')) {
        $node->set('field_hero_beats', self::heroBeats($landings, $chain));
      }
      if ($node->hasField('field_personas')) {
        $node->set('field_personas', [['target_id' => $pid]]);
      }
      $node->setPublished();
      $node->setOwnerId(1);
      $node->save();
      $made[] = 'landing:' . $demoSlug;
    }
    return $made;
  }

  /**
   * Hero views for a persona landing: the first beat of each of its
   * scenarios, as editor lines. They match baked beats exactly, so the baked
   * posters are reused (Landing::beats() matches by beat key).
   *
   * @param list<string> $landings
   * @param list<string> $chain
   */
  public static function heroBeats(array $landings, array $chain): string {
    $scen = array_values(array_unique(array_merge(array_filter($landings, static fn ($l) => Landing::scenario($l) !== []), array_filter($chain, static fn ($l) => Landing::scenario($l) !== []))));
    $lines = [];
    $seen = [];
    foreach ($scen as $s) {
      foreach (array_slice(Landing::tour($s), 0, 2) as $b) {
        if (isset($seen[$b['id']]) || count($lines) >= 5) {
          continue;
        }
        $seen[$b['id']] = TRUE;
        $t = $b['target'];
        $lines[] = implode(' | ', [
          $b['id'],
          $b['label'],
          $b['basemap'],
          implode(', ', $b['layers']),
          implode(', ', [$t['lon'], $t['lat'], $t['range'], $t['heading'], $t['pitch']]),
          str_replace('|', '/', (string) ($b['caption'] ?? '')),
          str_replace('|', '/', (string) ($b['credit'] ?? '')),
        ]);
        break;
      }
    }
    return implode("\n", $lines);
  }

  /**
   * Public wiki pages whose machine name starts with a prefix.
   *
   * @return list<array{0: string, 1: string}>
   */
  private function wikiByPrefix(string $prefix): array {
    $out = [];
    try {
      $storage = $this->etm->getStorage('node');
      $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_wiki_page')->condition('status', 1)->condition('field_machine_name', $prefix, 'STARTS_WITH')->sort('field_machine_name')->range(0, 8);
      foreach ($storage->loadMultiple($q->execute()) as $w) {
        $out[] = [str_replace(['[', ']'], '', (string) $w->label()), (string) $w->get('field_machine_name')->value];
      }
    }
    catch (\Throwable) {
    }
    return $out;
  }

  /**
   * Public wiki pages tagged with this persona.
   *
   * @return list<array{0: string, 1: string}>
   */
  private function taggedWiki(int $pid): array {
    $out = [];
    try {
      $storage = $this->etm->getStorage('node');
      $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_wiki_page')->condition('status', 1)->condition('field_personas', $pid)->sort('title')->range(0, 6);
      foreach ($storage->loadMultiple($q->execute()) as $w) {
        if ($w->hasField('field_audience') && (string) $w->get('field_audience')->value === 'staff') {
          continue;
        }
        $out[] = [str_replace(['[', ']'], '', (string) $w->label()), (string) $w->get('field_machine_name')->value];
      }
    }
    catch (\Throwable) {
    }
    return $out;
  }

}
