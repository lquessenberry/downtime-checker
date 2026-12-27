<?php
// Parser checks for GLOBAL AIRPORT WEATHER. No network.
require dirname(__DIR__) . '/globalstatus/airport-wx.php';

function awx_eq($label, $got, $want)
{
    if ($got !== $want) {
        fwrite(STDERR, "FAIL $label\n got " . var_export($got, true) . "\n want " . var_export($want, true) . "\n");
        exit(1);
    }
    echo "OK $label\n";
}

$metar = array(
    'icaoId' => 'kjbr',
    'lat' => 35.831,
    'lon' => -90.646,
    'name' => 'Jonesboro Muni, AR, US',
    'reportTime' => '2026-12-10T19:53:00.000Z',
    'obsTime' => 100,
    'temp' => 8.9,
    'dewp' => -1.1,
    'wdir' => 310,
    'wspd' => 9,
    'wgst' => 15,
    'visib' => '10+',
    'altim' => 1018.4,
    'fltCat' => 'VFR',
    'rawOb' => 'METAR KJBR 101953Z 31009G15KT 10SM BKN049 09/M01 A3007',
    'clouds' => array(array('cover' => 'FEW', 'base' => 2500), array('cover' => 'BKN', 'base' => 4900)),
);
$older = $metar;
$older['obsTime'] = 50;
$older['wspd'] = 1;
$taf = array(
    'icaoId' => 'KJBR',
    'mostRecent' => 1,
    'issueTime' => 200,
    'validTimeFrom' => 1796929200,
    'validTimeTo' => 1796943600,
    'rawTAF' => 'TAF KJBR 101800Z 1018/1118 31012KT P6SM BKN050',
    'fcsts' => array(array(
        'timeFrom' => 1796929200,
        'wdir' => 310,
        'wspd' => 12,
        'visib' => '6+',
        'clouds' => array(array('cover' => 'BKN', 'base' => 5000)),
    )),
);

awx_eq('ceiling', gsa_awx_ceiling($metar['clouds']), 'Broken at 4,900 ft');
awx_eq('no ceiling', gsa_awx_ceiling(array(array('cover' => 'FEW', 'base' => 2000))), 'No ceiling');
awx_eq('lifr from numbers', gsa_awx_category(array('visib' => '1/2', 'clouds' => array())), 'LIFR');
awx_eq('trust fltCat', gsa_awx_category($metar), 'VFR');
awx_eq('wind', gsa_awx_wind_text(310, 9, 15), '310° at 9 kt, gusting 15 kt');
awx_eq('calm', gsa_awx_wind_text(0, 0, null), 'Calm');
awx_eq('vis', gsa_awx_vis_text('10+'), '10+ miles');
awx_eq('half mile', gsa_awx_vis_text('1/2'), '1/2 mile');

$built = gsa_awx_build(array($older, $metar), array($taf));
awx_eq('one station', count($built), 1);
awx_eq('newest wind', $built[0]['wind'], '310° at 9 kt, gusting 15 kt');
awx_eq('rules', $built[0]['rules'], 'Clear (VFR)');
awx_eq('id upper', $built[0]['id'], 'KJBR');
awx_eq('has taf', strpos($built[0]['taf'], 'TAF KJBR') === 0, true);
awx_eq('no link in metar', strpos($built[0]['metar'], 'http') === false, true);
awx_eq('drops a url', gsa_awx_plain('see https://example.com'), '');

list($s, $w, $n, $e, $clipped) = gsa_awx_clip(10, -100, 50, -40);
awx_eq('clips a continent', $clipped, true);
awx_eq('clipped lat span', round($n - $s, 2) <= 10.0, true);
list($s, $w, $n, $e, $clipped) = gsa_awx_clip(35, -91, 37, -89);
awx_eq('keeps a local box', $clipped, false);
$cells = gsa_awx_cells(35, -91, 37, -89);
awx_eq('two cells', count($cells), 2);
awx_eq('inside', gsa_awx_inside(35.8, -90.6, 35, -91, 37, -89), true);
awx_eq('outside', gsa_awx_inside(40, -90.6, 35, -91, 37, -89), false);

echo "airport weather parser ok\n";
