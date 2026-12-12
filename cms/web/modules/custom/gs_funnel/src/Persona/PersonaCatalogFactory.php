<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Persona;

/**
 * Points the catalog at the seed files that ship with the persona, core and
 * marketing modules.
 */
final class PersonaCatalogFactory {

  public static function create(): PersonaCatalog {
    $root = dirname(__DIR__, 3);
    $path = static fn (string $module, string $file): string => $root . '/' . $module . '/' . $file;
    return new PersonaCatalog(
      $path('gs_persona', 'seed/personas.json'),
      $path('gs_core', 'seed/layers.json'),
      $path('gs_marketing', 'seed/scenarios.json'),
    );
  }

}
