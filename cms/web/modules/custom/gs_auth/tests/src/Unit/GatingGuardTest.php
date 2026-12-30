<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_auth\Unit;

use Drupal\gs_auth\GatingSwitch;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Group;

/**
 * The gating switch fails closed and can only be off on the dev sandbox.
 */
#[Group('gs_auth')]
final class GatingGuardTest extends UnitTestCase {

  /**
   * Cases: value, Fly app name, DRUPAL_ENV, expected "enforced".
   */
  public static function cases(): array {
    return [
      // Missing or empty keeps gating on everywhere, dev included.
      'missing on dev' => [NULL, 'globalstatus-cms-dev', 'dev', TRUE],
      'empty on dev' => ['', 'globalstatus-cms-dev', 'dev', TRUE],
      'blank on dev' => ['   ', 'globalstatus-cms-dev', 'dev', TRUE],
      'missing on multidev' => [NULL, 'globalstatus-cms-multidev-934', 'dev', TRUE],
      'missing locally' => [NULL, '', 'local', TRUE],
      'missing on stage' => [NULL, 'globalstatus-cms-stage', 'stage', TRUE],
      'missing on prod' => [NULL, 'globalstatus-cms-prod', 'prod', TRUE],
      // Unknown values keep gating on.
      'unknown value on dev' => ['maybe', 'globalstatus-cms-dev', 'dev', TRUE],
      // Explicit on.
      'on on dev' => ['1', 'globalstatus-cms-dev', 'dev', TRUE],
      'on word on dev' => ['true', 'globalstatus-cms-dev', 'dev', TRUE],
      // Explicit off works only on the dev sandbox or locally.
      'off on dev' => ['0', 'globalstatus-cms-dev', 'dev', FALSE],
      'off word on dev' => [' Off ', 'globalstatus-cms-dev', 'dev', FALSE],
      'off on multidev preview' => ['0', 'globalstatus-cms-multidev-934', 'dev', FALSE],
      'off locally' => ['0', '', 'local', FALSE],
      'off on local dev env' => ['false', '', 'dev', FALSE],
      'off with no env locally' => ['0', '', '', FALSE],
      // Explicit off is ignored on stage and production.
      'off on stage' => ['0', 'globalstatus-cms-stage', 'stage', TRUE],
      'off on prod' => ['0', 'globalstatus-cms-prod', 'prod', TRUE],
      'off on stage with copied dev env' => ['0', 'globalstatus-cms-stage', 'dev', TRUE],
      'off on prod with copied dev env' => ['0', 'globalstatus-cms-prod', 'dev', TRUE],
      'off on unknown fly app' => ['0', 'some-other-app', 'dev', TRUE],
      'off on bad multidev name' => ['0', 'globalstatus-cms-multidev-', 'dev', TRUE],
      'off locally with stage env' => ['0', '', 'stage', TRUE],
      'off locally with prod env' => ['0', '', 'prod', TRUE],
    ];
  }

  /**
   * Checks one switch combination.
   */
  #[DataProvider('cases')]
  public function testGuard(?string $value, string $flyApp, string $drupalEnv, bool $enforced): void {
    $this->assertSame($enforced, GatingSwitch::enforcedFor($value, $flyApp, $drupalEnv));
  }

  /**
   * The front authorization check uses the same guard.
   */
  public function testFrontAuthCheckUsesGuard(): void {
    $src = (string) file_get_contents(dirname(__DIR__, 7) . '/docker/front/authz.php');
    $this->assertStringContainsString('GatingSwitch::enforcedFor(', $src);
    $this->assertStringNotContainsString("['1', 'true', 'on', 'yes']", $src);
  }

  /**
   * Runs the front authorization check itself, outside Drupal.
   *
   * The authz.php script is not namespaced, so the guard class must be
   * named in full.
   * Each case runs the real file and checks the status it answers with.
   */
  #[DataProvider('frontCases')]
  public function testFrontAuthCheckRuns(?string $value, string $flyApp, string $drupalEnv, int $status): void {
    $cms = dirname(__DIR__, 7);
    $dir = sys_get_temp_dir() . '/gs-authz-' . bin2hex(random_bytes(6));
    mkdir($dir);
    $src = (string) file_get_contents($cms . '/docker/front/authz.php');
    $src = str_replace(
      [
        "'/app/web/modules/custom/gs_auth/src/Packages.php'",
        "'/app/web/modules/custom/gs_auth/src/GatingSwitch.php'",
      ],
      [
        var_export($cms . '/web/modules/custom/gs_auth/src/Packages.php', TRUE),
        var_export($cms . '/web/modules/custom/gs_auth/src/GatingSwitch.php', TRUE),
      ],
      $src,
    );
    file_put_contents($dir . '/authz.php', $src);
    $env = [
      'FLY_APP_NAME' => $flyApp,
      'DRUPAL_ENV' => $drupalEnv,
      'GS_AUTH_KEY_DIR' => $dir,
    ];
    if ($value !== NULL) {
      $env['GS_GATING_ENFORCED'] = $value;
    }
    $code = 'register_shutdown_function(static fn () => print "\\nSTATUS=" . http_response_code());'
      . ' http_response_code(200); $_SERVER["HTTP_X_FORWARDED_URI"] = "/api/mesh"; require '
      . var_export($dir . '/authz.php', TRUE)
      . ';';
    $cmd = 'env -u GS_GATING_ENFORCED -u FLY_APP_NAME -u DRUPAL_ENV';
    foreach ($env as $k => $v) {
      $cmd .= ' ' . $k . '=' . escapeshellarg($v);
    }
    $cmd .= ' ' . escapeshellarg(PHP_BINARY) . ' -d display_errors=stderr -r ' . escapeshellarg($code) . ' 2>&1';
    exec($cmd, $out, $exit);
    @unlink($dir . '/authz.php');
    @rmdir($dir);
    $text = implode("\n", $out);
    $this->assertSame(0, $exit, $text);
    $this->assertStringNotContainsString('Fatal error', $text);
    $this->assertStringContainsString('STATUS=' . $status, $text, $text);
  }

  /**
   * Cases for the front authorization check.
   *
   * Each case: value, Fly app name, DRUPAL_ENV, expected status for an
   * anonymous /api/mesh. 204 lets the request through; 401 refuses an
   * anonymous visitor.
   */
  public static function frontCases(): array {
    return [
      'off on dev opens' => ['0', 'globalstatus-cms-dev', 'dev', 204],
      'off on multidev preview opens' => ['0', 'globalstatus-cms-multidev-934', 'dev', 204],
      'missing on dev refuses' => [NULL, 'globalstatus-cms-dev', 'dev', 401],
      'empty on dev refuses' => ['', 'globalstatus-cms-multidev-934', 'dev', 401],
      'off on stage refuses' => ['0', 'globalstatus-cms-stage', 'stage', 401],
      'off on prod refuses' => ['0', 'globalstatus-cms-prod', 'prod', 401],
      'missing on prod refuses' => [NULL, 'globalstatus-cms-prod', 'prod', 401],
    ];
  }

  /**
   * The dev deploy script refuses extra options.
   */
  public function testDevDeployRejectsExtraOptions(): void {
    $script = dirname(__DIR__, 7) . '/dev/build.sh';
    if (!is_file($script)) {
      $this->markTestSkipped('cms/dev/build.sh is not present.');
    }
    foreach (['--app globalstatus-cms-prod', '--config fly.prod.toml', '-c fly.toml'] as $extra) {
      exec('bash ' . escapeshellarg($script) . ' deploy ' . $extra . ' 2>&1', $out, $code);
      $this->assertSame(2, $code, $extra . ': ' . implode("\n", $out));
      $this->assertStringContainsString('takes no extra options', implode("\n", $out));
      $out = [];
    }
  }

}
