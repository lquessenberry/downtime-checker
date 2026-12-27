<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

/**
 * Turns an editor's plain-text template into a text and an HTML body.
 *
 * Template syntax (what editors type in Drupal):
 * - {{ token }} is replaced from the token map. Unknown tokens become empty.
 * - A blank line starts a new paragraph. Lines that start with "- " are a list.
 * - "## Heading" is a heading. [label](https://url) is a link. **bold** works.
 * Everything else is escaped, so a template cannot inject markup.
 */
final class TemplateRenderer {

  /**
   * @param array<string, string> $tokens
   */
  public static function fill(string $template, array $tokens): string {
    return (string) preg_replace_callback('/\{\{\s*([a-z0-9_]+)\s*\}\}/i', static fn (array $m): string => (string) ($tokens[strtolower($m[1])] ?? ''), $template);
  }

  /**
   * Tokens named in a template that the map does not provide.
   *
   * @param array<string, string> $tokens
   *
   * @return list<string>
   */
  public static function unknownTokens(string $template, array $tokens): array {
    preg_match_all('/\{\{\s*([a-z0-9_]+)\s*\}\}/i', $template, $m);
    return array_values(array_unique(array_filter(array_map('strtolower', $m[1]), static fn (string $t): bool => !array_key_exists($t, $tokens))));
  }

  /**
   * Plain-text body: links become "label (url)", bold markers are dropped.
   */
  public static function toText(string $filled): string {
    $t = str_replace(["\r\n", "\r"], "\n", $filled);
    $t = (string) preg_replace('/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/', '$1 ($2)', $t);
    $t = (string) preg_replace('/\*\*([^*]+)\*\*/', '$1', $t);
    $t = (string) preg_replace('/^##\s+/m', '', $t);
    $t = (string) preg_replace("/\n{3,}/", "\n\n", trim($t));
    return $t . "\n";
  }

  /**
   * Inner HTML (paragraphs, lists, headings) for the layout.
   */
  public static function toHtml(string $filled): string {
    $html = '';
    $mode = '';
    $close = static function () use (&$html, &$mode): void {
      if ($mode === 'p') {
        $html .= "</p>\n";
      }
      elseif ($mode === 'ul') {
        $html .= "</ul>\n";
      }
      $mode = '';
    };
    foreach (explode("\n", str_replace(["\r\n", "\r"], "\n", trim($filled))) as $line) {
      $line = rtrim($line);
      if (trim($line) === '') {
        $close();
      }
      elseif (preg_match('/^##\s+(.+)$/', $line, $m)) {
        $close();
        $html .= '<h2 style="margin:24px 0 8px;font-size:18px;color:#0b3d1a;">' . self::inline($m[1]) . "</h2>\n";
      }
      elseif (preg_match('/^\s*-\s+(.+)$/', $line, $m)) {
        if ($mode !== 'ul') {
          $close();
          $html .= '<ul style="margin:0 0 16px;padding-left:20px;">';
          $mode = 'ul';
        }
        $html .= '<li style="margin:0 0 6px;">' . self::inline($m[1]) . '</li>';
      }
      else {
        if ($mode !== 'p') {
          $close();
          $html .= '<p style="margin:0 0 16px;">';
          $mode = 'p';
        }
        else {
          $html .= '<br>';
        }
        $html .= self::inline($line);
      }
    }
    $close();
    return $html;
  }

  /**
   * Wraps inner HTML in the email layout.
   */
  public static function layout(string $inner, string $preheader, string $siteUrl): string {
    $site = htmlspecialchars($siteUrl, ENT_QUOTES);
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Global Status</title></head>'
      . '<body style="margin:0;background:#050805;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#d7ffe4;line-height:1.55;">'
      . '<div style="display:none;max-height:0;overflow:hidden;">' . htmlspecialchars($preheader, ENT_QUOTES) . '</div>'
      . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">'
      . '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#07100a;border:1px solid #1d3a28;">'
      . '<tr><td style="background:#050805;padding:16px 24px;"><a href="' . $site . '" style="color:#39f26a;text-decoration:none;font:700 14px/1 monospace;letter-spacing:2px;">GLOBAL STATUS</a></td></tr>'
      . '<tr><td style="padding:24px;font-size:15px;color:#d7ffe4;">' . $inner . '</td></tr>'
      . '</table></td></tr></table></body></html>';
  }

  private static function inline(string $s): string {
    $e = htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $e = (string) preg_replace_callback('/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/', static fn (array $m): string => '<a href="' . $m[2] . '" style="color:#39f26a;">' . $m[1] . '</a>', $e);
    return (string) preg_replace('/\*\*([^*]+)\*\*/', '<strong>$1</strong>', $e);
  }

}
