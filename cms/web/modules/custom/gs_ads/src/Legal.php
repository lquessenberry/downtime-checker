<?php

declare(strict_types=1);

namespace Drupal\gs_ads;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Render\Markup;
use Drupal\gs_support\Markdown;

/**
 * The editable legal and trust pages (/privacy, /terms, /cookies, /about, /contact).
 *
 * Bodies are Markdown in gs_ads.pages config. Placeholders: [site_name],
 * [entity_name] (falls back to the site name), [contact_email] (a mailto
 * link) and [postal_address_line] (empty unless an address is set). Owner
 * to-dos live in gs_ads.settings:todo and are never rendered.
 */
final class Legal {

  public const PAGES = ['privacy', 'terms', 'cookies', 'about', 'contact'];

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly Markdown $markdown,
  ) {}

  /** @return array{title: string, description: string, body: string} */
  public function raw(string $page): array {
    $p = (array) ($this->configFactory->get('gs_ads.pages')->get('pages.' . $page) ?? []);
    return ['title' => (string) ($p['title'] ?? ''), 'description' => (string) ($p['description'] ?? ''), 'body' => (string) ($p['body'] ?? '')];
  }

  public function updated(): string {
    return (string) $this->configFactory->get('gs_ads.pages')->get('updated');
  }

  public function fill(string $text, bool $markdown = FALSE): string {
    $s = $this->configFactory->get('gs_ads.settings');
    $site = trim((string) $s->get('site_name')) ?: 'Global Status';
    $entity = trim((string) $s->get('legal_entity_name')) ?: $site;
    $email = trim((string) $s->get('contact_email'));
    $addr = trim((string) $s->get('postal_address'));
    $map = [
      '[site_name]' => $site,
      '[entity_name]' => $entity,
      '[contact_email]' => $email === '' ? 'the contact page' : ($markdown ? '[' . $email . '](mailto:' . $email . ')' : $email),
      '[postal_address_line]' => $addr === '' ? '' : ($markdown ? "\n\nPostal address: " . $addr : ' ' . $addr),
    ];
    $out = strtr($text, $map);
    // An owner note must never reach a public page.
    return (string) preg_replace('/\[TODO:[^\]]*\]/i', '', $out);
  }

  public function title(string $page): string {
    return $this->fill($this->raw($page)['title']);
  }

  public function description(string $page): string {
    return $this->fill($this->raw($page)['description']);
  }

  public function body(string $page): Markup {
    return $this->markdown->toHtml($this->fill($this->raw($page)['body'], TRUE));
  }

}
