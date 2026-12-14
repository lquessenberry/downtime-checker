<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Local JSON-LD checks: parses, has schema.org context and @type, has the
 * properties Google's rich results need for common types, and carries no
 * banned terms. Free, offline. (Google's Rich Results Test has no public API;
 * validator.schema.org has no documented API, so we do not call either.)
 */
final class SchemaValidator {

  public const REQUIRED = [
    'Article' => ['headline'],
    'NewsArticle' => ['headline', 'datePublished'],
    'BlogPosting' => ['headline'],
    'WebPage' => ['name'],
    'WebSite' => ['name', 'url'],
    'Organization' => ['name', 'url'],
    'FAQPage' => ['mainEntity'],
    'BreadcrumbList' => ['itemListElement'],
    'Event' => ['name', 'startDate', 'location'],
    'Dataset' => ['name', 'description'],
    'SoftwareApplication' => ['name', 'operatingSystem', 'applicationCategory'],
    'WebApplication' => ['name', 'applicationCategory'],
    'HowTo' => ['name', 'step'],
    'Product' => ['name'],
  ];

  /**
   * @param list<string> $blocks
   * @return array{types: list<string>, errors: list<string>, warnings: list<string>}
   */
  public static function validate(array $blocks): array {
    $types = [];
    $errors = [];
    $warnings = [];
    foreach ($blocks as $i => $raw) {
      $data = json_decode(trim($raw), TRUE);
      if (!is_array($data)) {
        $errors[] = "JSON-LD block $i does not parse: " . json_last_error_msg();
        continue;
      }
      if ($why = Guardrails::blockReason($raw)) {
        $errors[] = "JSON-LD block $i has a blocked term: $why";
      }
      $ctx = (string) ($data['@context'] ?? '');
      $items = isset($data['@graph']) && is_array($data['@graph']) ? $data['@graph'] : (array_is_list($data) ? $data : [$data]);
      if (!str_contains($ctx, 'schema.org') && !isset($data['@graph'])) {
        $isListOfContexts = array_is_list($data) && isset($data[0]['@context']);
        if (!$isListOfContexts) {
          $warnings[] = "JSON-LD block $i has no schema.org @context.";
        }
      }
      foreach ($items as $item) {
        if (!is_array($item)) {
          continue;
        }
        $t = $item['@type'] ?? NULL;
        if ($t === NULL) {
          $errors[] = "JSON-LD block $i has an item without @type.";
          continue;
        }
        foreach ((array) $t as $type) {
          $types[] = (string) $type;
          foreach (self::REQUIRED[$type] ?? [] as $prop) {
            if (!isset($item[$prop]) || $item[$prop] === '' || $item[$prop] === []) {
              $errors[] = "$type is missing $prop.";
            }
          }
        }
      }
    }
    return ['types' => array_values(array_unique($types)), 'errors' => $errors, 'warnings' => $warnings];
  }

}
