<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_digest\ControlPlaneReader;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Polished admin overview of per-domain daily news digests and wiki entities.
 */
final class DigestAdminController extends ControllerBase {

  public function __construct(private readonly ControlPlaneReader $reader) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_digest.reader'));
  }

  public function overview(): array {
    $s = $this->reader->stats();
    $rows = '';
    foreach ($s['by_domain'] as $dom => $info) {
      $range = ($info['min_date'] && $info['max_date']) ? ($info['min_date'] . ' → ' . $info['max_date']) : '—';
      $rows .= sprintf(
        '<tr><td><strong>%s</strong><br><span style="color:#6b7280;font-size:.78rem">%s</span></td><td>%d</td><td>%d</td><td>%d</td><td>%s</td><td><a href="/news/%s">/news</a> &middot; <a href="/wiki/domain/%s">/wiki</a></td></tr>',
        Html::escape((string) $info['label']),
        Html::escape($dom),
        (int) $info['digests'],
        (int) $info['updates'],
        (int) $info['wiki'],
        Html::escape($range),
        Html::escape($dom),
        Html::escape($dom)
      );
    }

    $types = '';
    foreach ($s['by_entry_type'] as $label => $cnt) {
      $types .= '<span class="gs-badge gs-badge--type">' . Html::escape((string) $label) . ': ' . (int) $cnt . '</span> ';
    }

    $html = '<div class="gs-digest-admin">'
      . '<header class="gs-digest__header">'
      . '<p class="gs-digest__eyebrow">Editorial Operations &middot; Fielded Drupal Entities</p>'
      . '<h1 class="gs-digest__title">News Digests &amp; Wiki Overview</h1>'
      . '<p class="gs-digest__lede">Daily digests and cross-linked app-reference wiki pages stored as fielded nodes (<code>gs_news_digest</code>, <code>gs_digest_entry</code>, <code>gs_wiki_page</code>). Editorial locks preserve manual edits across pipeline reruns. Nothing is emailed automatically.</p>'
      . '</header>'
      . '<div class="gs-digest__kv">'
      . '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Daily digests</span>' . (int) $s['digests'] . '</div>'
      . '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Digest entries</span>' . (int) $s['entries'] . '</div>'
      . '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">App-ref wiki</span>' . (int) $s['wiki_app_ref'] . '</div>'
      . '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">PyrateRadio / Ops</span>' . (int) $s['wiki_pyrateradio'] . ' / ' . (int) $s['wiki_operations'] . '</div>'
      . '<div class="gs-digest__kv-item"><span class="gs-digest__kv-label">Locked (digests / wiki)</span>' . (int) $s['locked_digests'] . ' / ' . (int) $s['locked_wiki'] . '</div>'
      . '</div>'
      . '<section class="gs-digest__section"><h2>Coverage by Domain</h2>'
      . '<table class="gs-digest__table"><thead><tr><th>Domain</th><th>Digests</th><th>Entries</th><th>Wiki refs</th><th>Date range (CT)</th><th>View</th></tr></thead><tbody>' . $rows . '</tbody></table></section>'
      . '<section class="gs-digest__section"><h2>Wiki Entry Types</h2><div class="gs-digest__pills">' . $types . '</div></section>'
      . '<section class="gs-digest__section"><h2>Quick Admin Actions</h2><div class="gs-digest__pills">'
      . '<a class="gs-pill-link" href="/admin/content?type=gs_news_digest">Manage news digests</a>'
      . '<a class="gs-pill-link" href="/admin/content?type=gs_digest_entry">Manage digest entries</a>'
      . '<a class="gs-pill-link" href="/admin/content?type=gs_wiki_page">Manage wiki pages</a>'
      . '<a class="gs-pill-link" href="/admin/marketing/feature-drops">Feature drops queue</a>'
      . '<a class="gs-pill-link" href="/news">Public /news overview</a>'
      . '<a class="gs-pill-link" href="/wiki">Public /wiki index</a>'
      . '</div></section>'
      . '</div>';

    return [
      '#type' => 'inline_template',
      '#template' => '{{ content|raw }}',
      '#context' => ['content' => $html],
      '#attached' => ['library' => ['gs_digest/digest']],
      '#cache' => ['max-age' => 0],
    ];
  }

}
