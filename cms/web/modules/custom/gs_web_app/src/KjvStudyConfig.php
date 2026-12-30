<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Symfony\Component\Yaml\Yaml;

/**
  * Installs default gs_web_app.kjv_study config without overwriting edits.
  *
  * Installs default gs_web_app.kjv_study config without overwriting
  * edits.
 */
final class KjvStudyConfig {

  /**
   * Installs the default reader configuration.
   */
  public static function installConfig(): string {
    $config = \Drupal::configFactory()->getEditable('gs_web_app.kjv_study');
    $defaultsPath = dirname(__DIR__) . '/config/install/gs_web_app.kjv_study.yml';
    $defaults = is_file($defaultsPath) ? Yaml::parseFile($defaultsPath) : [];
    if (!is_array($defaults)) {
      $defaults = [];
    }
    $added = [];
    foreach ($defaults as $key => $value) {
      if ($config->get((string) $key) === NULL) {
        $config->set((string) $key, $value);
        $added[] = (string) $key;
      }
    }
    if ($added !== []) {
      $config->save();
      return 'Installed gs_web_app.kjv_study defaults: ' . implode(', ', $added) . '.';
    }
    return 'gs_web_app.kjv_study config already present; existing editor values kept.';
  }

}
