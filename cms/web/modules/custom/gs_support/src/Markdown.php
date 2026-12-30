<?php

declare(strict_types=1);

namespace Drupal\gs_support;

use Drupal\Core\Render\Markup;
use League\CommonMark\CommonMarkConverter;

/**
 * Markdown to safe HTML: raw HTML is escaped, javascript:/data: links dropped.
 */
final class Markdown {

  private ?CommonMarkConverter $converter = NULL;

  public function toHtml(string $md): Markup {
    $this->converter ??= new CommonMarkConverter([
      'html_input' => 'escape',
      'allow_unsafe_links' => FALSE,
      'max_nesting_level' => 20,
    ]);
    return Markup::create((string) $this->converter->convert($md));
  }

}
