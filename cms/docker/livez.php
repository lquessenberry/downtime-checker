<?php

/**
 * @file
 * Liveness: PHP is running. Does not boot Drupal.
 */

declare(strict_types=1);

header('Content-Type: application/json');
header('Cache-Control: no-store');
echo json_encode(['live' => TRUE, 'php' => PHP_VERSION]);
