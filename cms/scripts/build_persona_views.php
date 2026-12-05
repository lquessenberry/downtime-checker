<?php

/**
 * @file
 * Builds the persona admin views shipped in gs_persona/config/optional:
 *  - gs_admin_personas: the persona list (/admin/content/personas)
 *  - gs_admin_persona_content: content tagged to one persona
 *    (/admin/content/personas/%/content)
 *
 * Run on a throwaway install with gs_persona enabled, then export the two views:
 *   vendor/bin/drush php:script scripts/build_persona_views.php
 *   vendor/bin/drush config:export --destination=/tmp/gs-persona-views -y
 * Like build_admin_views.php it clones core's "content" view, so the lists keep
 * core's access rules and bulk operations.
 */

use Drupal\views\Entity\View;

$base = View::load('content');
$taggable = ['gs_landing_page', 'gs_wiki_page', 'gs_kb_article', 'gs_content_item', 'gs_campaign', 'gs_inbound_form', 'gs_abm_list', 'gs_contact', 'gs_organization', 'gs_opportunity', 'gs_layer'];

function gs_persona_field($template, $name, $label, $formatter) {
  $f = $template;
  $f['id'] = $name;
  $f['table'] = 'node__' . $name;
  $f['field'] = $name;
  unset($f['entity_field']);
  $f['label'] = $label;
  $f['type'] = $formatter;
  $ref = $formatter === 'entity_reference_label';
  $f['settings'] = $ref ? ['link' => FALSE] : [];
  $f['click_sort_column'] = $ref ? 'target_id' : 'value';
  $f['group_column'] = $ref ? 'target_id' : 'value';
  $f['plugin_id'] = 'field';
  return $f;
}

function gs_persona_table(array &$opts, array $fields, string $default, string $order) {
  $columns = [];
  $info = [];
  foreach (array_keys($fields) as $name) {
    $columns[$name] = $name;
    $info[$name] = ['sortable' => !in_array($name, ['node_bulk_form', 'operations'], TRUE), 'default_sort_order' => 'asc', 'align' => '', 'separator' => '', 'empty_column' => FALSE, 'responsive' => ''];
  }
  $opts['fields'] = $fields;
  $opts['style']['options']['columns'] = $columns;
  $opts['style']['options']['info'] = $info;
  $opts['style']['options']['default'] = $default;
  $opts['style']['options']['order'] = $order;
  $opts['pager']['options']['items_per_page'] = 100;
}

// ---- 1. Persona list.
$id = 'gs_admin_personas';
if ($e = View::load($id)) {
  $e->delete();
}
$view = $base->createDuplicate();
$view->set('id', $id);
$view->set('label', 'Admin list: Personas');
$view->set('description', 'Buyer personas (gs_persona).');
$display = $view->get('display');
$opts = &$display['default']['display_options'];
$opts['title'] = 'Personas';
$opts['filters']['type']['value'] = ['gs_persona' => 'gs_persona'];
$opts['filters']['type']['exposed'] = FALSE;
unset($opts['filters']['langcode']);
$template = $opts['fields']['type'];
$old = $opts['fields'];
$fields = ['node_bulk_form' => $old['node_bulk_form'], 'title' => $old['title']];
$fields['title']['label'] = 'Persona';
$fields['field_archetype'] = gs_persona_field($template, 'field_archetype', 'Archetype', 'string');
$fields['field_persona_priority'] = gs_persona_field($template, 'field_persona_priority', 'Priority', 'list_default');
$fields['field_validation_status'] = gs_persona_field($template, 'field_validation_status', 'Validation', 'list_default');
$fields['field_persona_tiers'] = gs_persona_field($template, 'field_persona_tiers', 'Likely tiers', 'entity_reference_label');
$fields['field_industry'] = gs_persona_field($template, 'field_industry', 'Industry', 'list_default');
$fields['changed'] = $old['changed'];
$fields['operations'] = $old['operations'];
gs_persona_table($opts, $fields, 'field_persona_priority', 'asc');
$opts['empty']['area_text_custom']['content'] = 'No personas yet. Run drush gs:persona:seed.';
$opts['header']['area_text_custom'] = [
  'id' => 'area_text_custom', 'table' => 'views', 'field' => 'area_text_custom', 'relationship' => 'none', 'group_type' => 'group',
  'admin_label' => '', 'empty' => FALSE, 'tokenize' => FALSE, 'plugin_id' => 'text_custom',
  'content' => '<p><a href="/admin/reports/gs-persona-coverage">Persona coverage report</a>: which personas have little content.</p>',
];
$page = &$display['page_1']['display_options'];
$page['path'] = 'admin/content/personas';
$page['menu'] = ['type' => 'tab', 'title' => 'Personas', 'description' => '', 'weight' => 9, 'menu_name' => 'admin', 'context' => ''];
unset($page['tab_options']);
$view->set('display', $display);
$view->save();
echo "built $id\n";

// ---- 2. Content tagged to one persona.
$id = 'gs_admin_persona_content';
if ($e = View::load($id)) {
  $e->delete();
}
$view = $base->createDuplicate();
$view->set('id', $id);
$view->set('label', 'Admin list: Content per persona');
$view->set('description', 'Everything tagged to one persona (gs_persona).');
$display = $view->get('display');
$opts = &$display['default']['display_options'];
$opts['title'] = 'Content tagged to persona';
$opts['filters']['type']['value'] = array_combine($taggable, $taggable);
$opts['filters']['type']['expose']['reduce'] = TRUE;
$fixed = $opts['filters']['type'];
$fixed['id'] = 'type_1';
$fixed['exposed'] = FALSE;
$fixed['operator'] = 'in';
$fixed['expose'] = ['operator_id' => '', 'label' => '', 'description' => '', 'use_operator' => FALSE, 'operator' => '', 'operator_limit_selection' => FALSE, 'operator_list' => [], 'identifier' => '', 'required' => FALSE, 'remember' => FALSE, 'multiple' => FALSE, 'remember_roles' => ['authenticated' => 'authenticated'], 'reduce' => FALSE];
$opts['filters']['type_1'] = $fixed;
unset($opts['filters']['langcode']);
// The persona is the content referenced from the tag field; filter on its nid.
$opts['relationships'] = [
  'field_personas' => [
    'id' => 'field_personas', 'table' => 'node__field_personas', 'field' => 'field_personas', 'relationship' => 'none',
    'group_type' => 'group', 'admin_label' => 'Persona', 'entity_type' => 'node', 'plugin_id' => 'standard', 'required' => TRUE,
  ],
];
// A node tagged to a persona is the base row here, so the relationship runs
// from the tagged node to the persona. Views joins node__field_personas.
$opts['arguments'] = [
  'nid' => [
    'id' => 'nid', 'table' => 'node_field_data', 'field' => 'nid', 'relationship' => 'field_personas', 'group_type' => 'group',
    'admin_label' => '', 'entity_type' => 'node', 'entity_field' => 'nid', 'plugin_id' => 'node_nid',
    'default_action' => 'not found', 'exception' => ['value' => 'all', 'title_enable' => FALSE, 'title' => 'All'],
    'title_enable' => TRUE, 'title' => 'Content tagged to {{ arguments.nid }}', 'default_argument_type' => 'fixed', 'default_argument_options' => ['argument' => ''],
    'summary_options' => ['base_path' => '', 'count' => TRUE, 'override' => FALSE, 'items_per_page' => 25],
    'summary' => ['sort_order' => 'asc', 'number_of_records' => 0, 'format' => 'default_summary'],
    'specify_validation' => TRUE, 'validate' => ['type' => 'entity:node', 'fail' => 'not found'],
    'validate_options' => ['bundles' => ['gs_persona' => 'gs_persona'], 'access' => TRUE, 'operation' => 'view', 'multiple' => 0],
    'break_phrase' => FALSE, 'not' => FALSE,
  ],
];
$template = $opts['fields']['type'];
$old = $opts['fields'];
$fields = ['node_bulk_form' => $old['node_bulk_form'], 'title' => $old['title'], 'type' => $old['type'], 'status' => $old['status'], 'changed' => $old['changed'], 'operations' => $old['operations']];
gs_persona_table($opts, $fields, 'changed', 'desc');
$opts['empty']['area_text_custom']['content'] = 'Nothing is tagged to this persona yet. Tick the persona on a landing page, wiki page or CRM record.';
$page = &$display['page_1']['display_options'];
$page['path'] = 'admin/content/personas/%/content';
$page['menu'] = ['type' => 'none', 'title' => '', 'description' => '', 'weight' => 0, 'menu_name' => 'admin', 'context' => ''];
unset($page['tab_options']);
$view->set('display', $display);
$view->save();
echo "built $id\n";
