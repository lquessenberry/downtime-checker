<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * SQLite tables for marketing automation. High-volume visits stay in these
 * tables rather than Drupal nodes, so the 512 MB CMS machine is not asked to
 * load an entity for every page view.
 */
final class Schema {

  /**
   * @return list<string>
   */
  public static function statements(): array {
    return [
      'CREATE TABLE IF NOT EXISTS gs_ma_contact (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        list TEXT NOT NULL,
        domain TEXT NOT NULL,
        persona TEXT NOT NULL DEFAULT \'\',
        interests TEXT NOT NULL DEFAULT \'[]\',
        visitor_id TEXT NOT NULL DEFAULT \'\',
        score INTEGER NOT NULL DEFAULT 0,
        lifecycle TEXT NOT NULL DEFAULT \'visitor\',
        consent INTEGER NOT NULL DEFAULT 0,
        consented_at INTEGER,
        unsubscribed INTEGER NOT NULL DEFAULT 0,
        bounced INTEGER NOT NULL DEFAULT 0,
        crm_nid INTEGER,
        utm_source TEXT NOT NULL DEFAULT \'\',
        utm_medium TEXT NOT NULL DEFAULT \'\',
        utm_campaign TEXT NOT NULL DEFAULT \'\',
        utm_term TEXT NOT NULL DEFAULT \'\',
        utm_content TEXT NOT NULL DEFAULT \'\',
        last_activity INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL,
        timezone TEXT NOT NULL DEFAULT \'America/Chicago\',
        UNIQUE (email, list)
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_event (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        contact_id INTEGER,
        visitor_id TEXT NOT NULL DEFAULT \'\',
        type TEXT NOT NULL,
        domain TEXT NOT NULL DEFAULT \'\',
        path TEXT NOT NULL DEFAULT \'\',
        list TEXT NOT NULL DEFAULT \'\',
        utm_source TEXT NOT NULL DEFAULT \'\',
        utm_medium TEXT NOT NULL DEFAULT \'\',
        utm_campaign TEXT NOT NULL DEFAULT \'\',
        utm_term TEXT NOT NULL DEFAULT \'\',
        utm_content TEXT NOT NULL DEFAULT \'\',
        meta TEXT NOT NULL DEFAULT \'{}\',
        value_cents INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL
      )',
      'CREATE INDEX IF NOT EXISTS gs_ma_event_contact ON gs_ma_event (contact_id, created)',
      'CREATE INDEX IF NOT EXISTS gs_ma_event_visitor ON gs_ma_event (visitor_id, created)',
      'CREATE INDEX IF NOT EXISTS gs_ma_event_type ON gs_ma_event (type, created)',
      'CREATE TABLE IF NOT EXISTS gs_ma_segment (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        list TEXT NOT NULL,
        filters TEXT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_segment_member (
        segment_id TEXT NOT NULL,
        contact_id INTEGER NOT NULL,
        PRIMARY KEY (segment_id, contact_id)
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_campaign (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        list TEXT NOT NULL,
        domain TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT \'active\',
        graph TEXT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_enrollment (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        campaign_id TEXT NOT NULL,
        contact_id INTEGER NOT NULL,
        step_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT \'active\',
        next_at INTEGER NOT NULL,
        UNIQUE (campaign_id, contact_id)
      )',
      'CREATE INDEX IF NOT EXISTS gs_ma_enroll_due ON gs_ma_enrollment (status, next_at)',
      'CREATE TABLE IF NOT EXISTS gs_ma_send (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idempotency TEXT NOT NULL UNIQUE,
        campaign_id TEXT NOT NULL,
        contact_id INTEGER NOT NULL,
        step_id TEXT NOT NULL,
        variant TEXT NOT NULL DEFAULT \'\',
        template TEXT NOT NULL,
        status TEXT NOT NULL,
        created INTEGER NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_ab (
        campaign_id TEXT NOT NULL,
        step_id TEXT NOT NULL,
        variant TEXT NOT NULL,
        sends INTEGER NOT NULL DEFAULT 0,
        opens INTEGER NOT NULL DEFAULT 0,
        clicks INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (campaign_id, step_id, variant)
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_form (
        id TEXT PRIMARY KEY,
        domain TEXT NOT NULL,
        list TEXT NOT NULL,
        headline TEXT NOT NULL,
        cta TEXT NOT NULL,
        consent_text TEXT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_page (
        slug TEXT PRIMARY KEY,
        domain TEXT NOT NULL,
        list TEXT NOT NULL,
        headline TEXT NOT NULL,
        cta TEXT NOT NULL,
        seo_title TEXT NOT NULL,
        seo_description TEXT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS gs_ma_freq (
        email TEXT NOT NULL,
        day TEXT NOT NULL,
        n INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (email, day)
      )',
    ];
  }

  public static function install(Sql $sql): void {
    foreach (self::statements() as $stmt) {
      $sql->exec($stmt);
    }
    $cols = $sql->all('PRAGMA table_info(gs_ma_contact)');
    $names = array_column($cols, 'name');
    if ($names !== [] && !in_array('timezone', $names, TRUE)) {
      $sql->exec("ALTER TABLE gs_ma_contact ADD COLUMN timezone TEXT NOT NULL DEFAULT 'America/Chicago'");
    }
  }

}
