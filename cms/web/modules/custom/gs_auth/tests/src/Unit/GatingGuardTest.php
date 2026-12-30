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
