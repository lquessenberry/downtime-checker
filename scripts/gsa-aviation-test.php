<?php
// NTSB aviation refresh: at most once a day, 6 h after a failure, never faster.
// Run: php scripts/gsa-aviation-test.php   (no network: a stub converter is used)

$root = dirname(__DIR__) . '/globalstatus';
$dataDir = sys_get_temp_dir() . '/gsa-aviation-test-' . getmypid();
@mkdir($dataDir, 0755, true);
putenv('GS_CMS_RUNTIME');
require $root . '/poll-lib.php';
require $root . '/aviation-lib.php';

$fail = 0;
function check($ok, $msg)
{
    global $fail;
    if ($ok) {
        echo "ok  $msg\n";
        return;
    }
    $fail++;
    echo "FAIL  $msg\n";
}

$now = 1796500000;
check(GSA_AVIATION_TTL === 86400, 'success gate is one day');
check(GSA_AVIATION_RETRY >= 300 && GSA_AVIATION_RETRY < 86400, 'failure retry is between 5 minutes and a day');
check(gsa_aviation_wait(null, $now) === 0, 'first run goes out');
check(gsa_aviation_wait(array('at' => $now - 3600, 'ok' => true), $now) === 86400 - 3600, 'an hour after success waits 23 h');
check(gsa_aviation_wait(array('at' => $now - 86400, 'ok' => true), $now) === 0, 'a day after success runs again');
check(gsa_aviation_wait(array('at' => $now - 3600, 'ok' => false), $now) === 21600 - 3600, 'after a failure, retry in 6 h');
check(preg_match('/^\d{4}-\d{2}-\d{2}T/', gsa_aviation_as_of()) === 1, 'as_of comes from the baked index');

// Stub converter: writes a cache and prints a summary line, like ntsb_recent.py.
$stub = $dataDir . '/stub.py';
file_put_contents($stub, "import json,sys\nopen(sys.argv[1],'w').write(json.dumps({'v':1,'count':1,'r':[['X1','2026-12-02',1,2,'N','A','','','','',0,0,0,1,'91']]}))\nprint(json.dumps({'ok':True,'applied':['up08DEC.zip'],'count':1}))\n");
putenv('GS_AVIATION_SCRIPT=' . $stub);
$a = gsa_aviation_refresh();
check(!empty($a['ok']) && ($a['count'] ?? 0) === 1, 'refresh runs the converter and reads its summary');
check(is_file(gsa_aviation_cache_file()), 'cache written on the volume');
$b = gsa_aviation_refresh();
check(!empty($b['skipped']), 'second call the same day is skipped');
$att = json_decode((string) file_get_contents(gsa_aviation_attempt_file()), true);
check(!empty($att['ok']) && $att['at'] > 0, 'attempt recorded');

// A failing converter keeps the old cache and backs off 6 h.
file_put_contents($stub, "import json\nprint(json.dumps({'ok':False,'error':'boom'}))\nraise SystemExit(1)\n");
$c = gsa_aviation_refresh(array('force' => true));
check(empty($c['ok']), 'failure reported');
check(json_decode((string) file_get_contents(gsa_aviation_cache_file()), true)['count'] === 1, 'old cache kept after a failure');
$att = json_decode((string) file_get_contents(gsa_aviation_attempt_file()), true);
check(gsa_aviation_wait($att) > 21000, 'next try waits about 6 h');

foreach (glob($dataDir . '/*') as $f) {
    @unlink($f);
}
@rmdir($dataDir);
echo $fail ? "$fail FAILED\n" : "all passed\n";
exit($fail ? 1 : 0);
