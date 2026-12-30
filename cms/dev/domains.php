<?php

/**
 * @file
 * Dev-only host map: dev.<domain> => <domain>, and each domain's public app host.
 *
 * Keep in step with BrandCatalog::DOMAINS (checked by dev/check.sh).
 */

return [
  'globalstatus.app' => 'gsapp-globalstatus.fly.dev',
  'noglobe.app' => 'gsapp-noglobe.fly.dev',
  'quietearth.app' => 'gsapp-quietearth.fly.dev',
  'sdr-mesh.app' => 'gsapp-sdrmesh.fly.dev',
  'globalsims.app' => 'gsapp-sims.fly.dev',
  'globalhistory.app' => 'gsapp-history.fly.dev',
  'globalbiblehistory.app' => 'gsapp-bible.fly.dev',
  'globalwarhistory.app' => 'gsapp-war.fly.dev',
  'globalbigfootsightings.app' => 'gsapp-bigfoot.fly.dev',
];
