<?php

/**
 * @file
 * Hooks provided by gs_core.
 */

declare(strict_types=1);

/**
 * Alters the static /api/v1 export before it is hashed and written.
 *
 * Add a file by adding a key to $files; its payload must carry
 * '$schema' => 'schema/<name>.schema.json' and 'schema_version' => 1, and the
 * schema must ship in gs_core/schema/ (tests/app-api/export-test.php checks
 * every listed file against the schema of the same name). Never add contact,
 * CRM or secret fields: the export is public.
 *
 * @param array $files
 *   Payloads keyed by file name (without hash or extension).
 * @param \Drupal\gs_core\Export\FieldReader $read
 *   Bulk field reader (one query per field).
 */
function hook_gs_export_files_alter(array &$files, \Drupal\gs_core\Export\FieldReader $read): void {
  $files['example'] = ['$schema' => 'schema/example.schema.json', 'schema_version' => 1, 'items' => []];
}
