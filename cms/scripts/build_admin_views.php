<?php

/**
 * @file
 * Builds the per-type admin lists shipped in gs_admin_ux/config/optional.
 *
 * Run on a throwaway install, then export:
 *   vendor/bin/drush php:script scripts/build_admin_views.php
 * It clones core's "content" view so the lists keep core's filters, bulk
 * operations and access rules, then swaps in type-specific columns.
 */

use Drupal\views\Entity\View;

$lists = [
  'gs_admin_layers' => [
    'bundle' => 'gs_layer', 'path' => 'layers', 'title' => 'Layers', 'weight' => -9,
    'fields' => [
      'field_machine_name' => ['Key', 'string'],
      'field_layer_group' => ['Group', 'entity_reference_label'],
      'field_layer_kind' => ['Kind', 'list_default'],
      'field_status' => ['Feed status', 'list_default'],
      'field_min_tier' => ['Tier', 'entity_reference_label'],
    ],
  ],
  'gs_admin_sources' => [
    'bundle' => 'gs_data_source', 'path' => 'sources', 'title' => 'Data sources', 'weight' => -8,
    'fields' => [
      'field_machine_name' => ['Key', 'string'],
      'field_provider' => ['Provider', 'entity_reference_label'],
      'field_status' => ['Feed status', 'list_default'],
      'field_cadence_seconds' => ['Poll (s)', 'number_integer'],
    ],
  ],
  'gs_admin_pins' => [
    'bundle' => 'gs_pin', 'path' => 'pins', 'title' => 'Pins', 'weight' => -7,
    'fields' => [
      'field_machine_name' => ['Key', 'string'],
      'field_pin_type' => ['Type', 'list_default'],
      'field_place' => ['Place', 'string'],
      'field_year_start' => ['Year', 'number_integer'],
    ],
  ],
  'gs_admin_simulators' => [
    'bundle' => 'gs_simulator', 'path' => 'simulators', 'title' => 'Simulators', 'weight' => -6,
    'fields' => [
      'field_machine_name' => ['Key', 'string'],
      'field_sim_class' => ['Class', 'string'],
      'field_sim_group' => ['Group', 'string'],
    ],
  ],
];

// Add-on module lists (only when the module is enabled on the build site).
$module_lists = [
  'gs_wiring' => [
    'gs_admin_wiring' => [
      'bundles' => ['gs_endpoint', 'gs_job', 'gs_stream', 'gs_playlist', 'gs_basemap', 'gs_feature_flag', 'gs_ui_string', 'gs_grid_target', 'gs_resource', 'gs_feed'],
      'path' => 'wiring', 'title' => 'Wiring', 'weight' => -5,
      'fields' => [
        'field_machine_name' => ['Key', 'string'],
        'type' => ['Type', 'entity_reference_label'],
      ],
    ],
  ],
  'gs_support' => [
    'gs_admin_pages' => [
      'bundles' => ['gs_wiki_page', 'gs_kb_article'],
      'path' => 'pages', 'title' => 'Wiki and help', 'weight' => -4,
      'fields' => [
        'field_machine_name' => ['Key', 'string'],
        'type' => ['Type', 'entity_reference_label'],
        'field_audience' => ['Audience', 'list_default'],
      ],
    ],
    'gs_admin_tickets' => [
      'bundle' => 'gs_ticket', 'path' => 'tickets', 'title' => 'Support tickets', 'weight' => -3,
      'fields' => [
        'field_ticket_status' => ['Ticket status', 'list_default'],
        'field_ticket_priority' => ['Priority', 'list_default'],
        'field_ticket_channel' => ['Came in by', 'list_default'],
      ],
    ],
  ],
  'gs_crm' => [
    'gs_admin_contacts' => [
      'bundle' => 'gs_contact', 'path' => 'contacts', 'title' => 'Contacts', 'weight' => -2,
      'fields' => [
        'field_lifecycle' => ['Stage', 'list_default'],
        'field_lead_score' => ['Score', 'number_integer'],
        'field_organization' => ['Organization', 'entity_reference_label'],
      ],
    ],
    'gs_admin_organizations' => [
      'bundle' => 'gs_organization', 'path' => 'organizations', 'title' => 'Organizations', 'weight' => -1,
      'fields' => [
        'field_domain' => ['Domain', 'string'],
        'field_org_tier' => ['Tier', 'list_default'],
        'field_abm_score' => ['ABM score', 'number_integer'],
      ],
    ],
    'gs_admin_opportunities' => [
      'bundle' => 'gs_opportunity', 'path' => 'opportunities', 'title' => 'Opportunities', 'weight' => 0,
      'fields' => [
        'field_opp_stage' => ['Stage', 'list_default'],
        'field_amount_cents' => ['Amount (cents)', 'number_integer'],
        'field_first_campaign' => ['First touch', 'entity_reference_label'],
      ],
    ],
    'gs_admin_touchpoints' => [
      'bundle' => 'gs_touchpoint', 'path' => 'touchpoints', 'title' => 'Touchpoints', 'weight' => 1,
      'fields' => [
        'field_touch_type' => ['Type', 'list_default'],
        'field_campaign' => ['Campaign', 'entity_reference_label'],
        'field_utm_source' => ['Source', 'string'],
      ],
    ],
    'gs_admin_marketing' => [
      'bundles' => ['gs_campaign', 'gs_inbound_form', 'gs_abm_list'],
      'path' => 'marketing', 'title' => 'Campaigns and forms', 'weight' => 2,
      'fields' => [
        'field_machine_name' => ['Key', 'string'],
        'type' => ['Type', 'entity_reference_label'],
      ],
    ],
  ],
  'gs_billing' => [
    'gs_admin_subscriptions' => [
      'bundle' => 'gs_subscription', 'path' => 'subscriptions', 'title' => 'Subscriptions', 'weight' => 3,
      'fields' => [
        'field_sub_status' => ['Status', 'list_default'],
        'field_plan' => ['Plan', 'entity_reference_label'],
        'field_period_end' => ['Paid through', 'datetime_default'],
      ],
    ],
    'gs_admin_invoices' => [
      'bundles' => ['gs_invoice', 'gs_payment'],
      'path' => 'invoices', 'title' => 'Invoices and payments', 'weight' => 4,
      'fields' => [
        'type' => ['Type', 'entity_reference_label'],
        'field_amount_cents' => ['Amount (cents)', 'number_integer'],
      ],
    ],
    'gs_admin_plans' => [
      'bundles' => ['gs_plan', 'gs_coupon'],
      'path' => 'plans', 'title' => 'Plans and coupons', 'weight' => 5,
      'fields' => [
        'field_machine_name' => ['Key', 'string'],
        'type' => ['Type', 'entity_reference_label'],
        'field_status' => ['Status', 'list_default'],
      ],
    ],
  ],
  'gs_app_data' => [
    'gs_admin_app_data' => [
      'bundles' => ['gs_blast_zone', 'gs_nuke_preset', 'gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_sim_place', 'gs_ticker_item', 'gs_alert_category', 'gs_idea', 'gs_station_link'],
      'path' => 'app-data', 'title' => 'App data', 'weight' => 8,
      'fields' => [
        'field_machine_name' => ['Key', 'string'],
        'type' => ['Type', 'entity_reference_label'],
        'field_simulator' => ['Simulator', 'entity_reference_label'],
        'field_status' => ['In export', 'list_default'],
      ],
    ],
  ],
  'gs_marketing' => [
    'gs_admin_calendar' => [
      'bundle' => 'gs_content_item', 'path' => 'calendar', 'title' => 'Content calendar', 'weight' => 6,
      'fields' => [
        'field_publish_on' => ['Publish on', 'datetime_default'],
        'field_content_channel' => ['Channel', 'list_default'],
        'field_content_stage' => ['Stage', 'list_default'],
      ],
    ],
    'gs_admin_landing' => [
      'bundle' => 'gs_landing_page', 'path' => 'landing-pages', 'title' => 'Landing pages', 'weight' => 7,
      'fields' => [
        'field_machine_name' => ['Address (/l/…)', 'string'],
        'field_campaign' => ['Campaign', 'entity_reference_label'],
        'field_status' => ['Status', 'list_default'],
      ],
    ],
  ],
];
foreach ($module_lists as $module => $defs) {
  if (\Drupal::moduleHandler()->moduleExists($module)) {
    foreach ($defs as $id => $def) {
      $lists[$id] = $def + ['module' => $module];
    }
  }
}

$base = View::load('content');
foreach ($lists as $id => $def) {
  if ($existing = View::load($id)) {
    $existing->delete();
  }
  $view = $base->createDuplicate();
  $view->set('id', $id);
  $view->set('label', 'Admin list: ' . $def['title']);
  $view->set('description', 'Global Status admin list for ' . $def['title'] . ' (gs_admin_ux).');
  $display = $view->get('display');
  $opts = &$display['default']['display_options'];
  $opts['title'] = $def['title'];

  if (!empty($def['bundles'])) {
    // Several bundles: keep the exposed "Content type" select, reduced to them.
    $opts['filters']['type']['value'] = array_combine($def['bundles'], $def['bundles']);
    $opts['filters']['type']['expose']['reduce'] = TRUE;
    // "- Any -" in the exposed select adds no condition, so a fixed, hidden
    // filter keeps the list to these bundles.
    $fixed = $opts['filters']['type'];
    $fixed['id'] = 'type_1';
    $fixed['exposed'] = FALSE;
    $fixed['operator'] = 'in';
    $fixed['expose'] = ['operator_id' => '', 'label' => '', 'description' => '', 'use_operator' => FALSE, 'operator' => '', 'operator_limit_selection' => FALSE, 'operator_list' => [], 'identifier' => '', 'required' => FALSE, 'remember' => FALSE, 'multiple' => FALSE, 'remember_roles' => ['authenticated' => 'authenticated'], 'reduce' => FALSE];
    $opts['filters']['type_1'] = $fixed;
  }
  else {
    // Fixed bundle filter instead of the exposed "Content type" select.
    $opts['filters']['type']['value'] = [$def['bundle'] => $def['bundle']];
    $opts['filters']['type']['exposed'] = FALSE;
  }
  unset($opts['filters']['langcode']);

  // Columns: bulk, title, type-specific fields, status, changed, operations.
  $template = $opts['fields']['type'];
  $old = $opts['fields'];
  $fields = ['node_bulk_form' => $old['node_bulk_form'], 'title' => $old['title']];
  foreach ($def['fields'] as $name => [$label, $formatter]) {
    if ($name === 'type') {
      $f = $template;
      $f['label'] = $label;
      $fields['type'] = $f;
      continue;
    }
    $f = $template;
    $f['id'] = $name;
    $f['table'] = 'node__' . $name;
    $f['field'] = $name;
    unset($f['entity_field']);
    $f['label'] = $label;
    $f['type'] = $formatter;
    $f['settings'] = $formatter === 'entity_reference_label' ? ['link' => FALSE] : ($formatter === 'number_integer' ? ['thousand_separator' => '', 'prefix_suffix' => FALSE] : []);
    $f['click_sort_column'] = $formatter === 'entity_reference_label' ? 'target_id' : 'value';
    $f['group_column'] = $formatter === 'entity_reference_label' ? 'target_id' : 'value';
    $f['plugin_id'] = 'field';
    $fields[$name] = $f;
  }
  $fields['status'] = $old['status'];
  $fields['changed'] = $old['changed'];
  $fields['operations'] = $old['operations'];
  $opts['fields'] = $fields;

  // Table: every column sortable except bulk and operations; newest first.
  $columns = [];
  $info = [];
  foreach (array_keys($fields) as $name) {
    $columns[$name] = $name;
    $info[$name] = [
      'sortable' => !in_array($name, ['node_bulk_form', 'operations'], TRUE),
      'default_sort_order' => 'asc',
      'align' => '',
      'separator' => '',
      'empty_column' => FALSE,
      'responsive' => '',
    ];
  }
  $opts['style']['options']['columns'] = $columns;
  $opts['style']['options']['info'] = $info;
  $opts['style']['options']['default'] = 'changed';
  $opts['style']['options']['order'] = 'desc';
  $opts['pager']['options']['items_per_page'] = 100;
  $opts['empty']['area_text_custom']['content'] = 'No ' . mb_strtolower($def['title']) . ' yet.';

  $page = &$display['page_1']['display_options'];
  $page['path'] = 'admin/content/' . $def['path'];
  $page['menu'] = [
    'type' => 'tab',
    'title' => $def['title'],
    'description' => '',
    'weight' => $def['weight'],
    'menu_name' => 'admin',
    'context' => '',
  ];
  unset($page['tab_options']);
  $view->set('display', $display);
  $view->save();
  echo "built $id\n";
}
