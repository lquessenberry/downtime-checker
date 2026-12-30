<?php

/**
 * @file
 * Hooks provided by gs_ads.
 */

declare(strict_types=1);

/**
 * Decide whether consent is ready before any ad script may load.
 *
 * gs_ads never loads the AdSense script until this resolves to TRUE. By
 * default it is TRUE only when the "Consent" setting says Google's certified
 * CMP (AdSense Privacy & messaging: the GDPR/TCF v2.3 message and the US state
 * regulations message) is published for this site. A module wiring a
 * different certified CMP can set $ready here instead.
 *
 * @param bool $ready
 *   Whether ads may load. Start value comes from config.
 * @param array{path: string, mode: string} $context
 *   The request path and the configured consent mode.
 */
function hook_gs_ads_consent_alter(bool &$ready, array $context): void {
  if ($context['mode'] === 'custom_cmp') {
    $ready = \Drupal::state()->get('my_cmp.published', FALSE);
  }
}
