<?php
// CRIME > CITY CRIME INCIDENTS.
// Recent reported incidents from official city open-data portals (Socrata, ArcGIS,
// CARTO, CKAN and the San Diego CSV download). Visitors call /api/city-crime only.
// The browser never calls the city portals. Each city's answer is kept in
// data/city-crime-<id>.json (gitignored) and refreshed at most every 6 hours.
// Only included by router.php; direct web access is blocked in .htaccess.

function gsa_cc_cities()
{
    return array(
        'nyc' => array('name' => 'New York City', 'kind' => 'socrata', 'host' => 'data.cityofnewyork.us', 'ds' => '5uac-w243', 'date' => 'cmplnt_fr_dt', 'type' => 'ofns_desc', 'place' => 'prem_typ_desc', 'lat' => 'latitude', 'lon' => 'longitude', 'credit' => 'New York City Police Department, NYPD Complaint Data, NYC Open Data'),
        'la' => array('name' => 'Los Angeles', 'kind' => 'socrata', 'host' => 'data.lacity.org', 'ds' => 'k7nn-b2ep', 'date' => 'date_occ', 'type' => 'nibr_description', 'place' => 'premis_desc', 'lat' => 'hndrdth_lat', 'lon' => 'hndrdth_lon', 'credit' => 'Los Angeles Police Department, LAPD NIBRS Offenses, Los Angeles Open Data'),
        'chicago' => array('name' => 'Chicago', 'kind' => 'socrata', 'host' => 'data.cityofchicago.org', 'ds' => 'ijzp-q8t2', 'date' => 'date', 'type' => 'primary_type', 'detail' => 'description', 'place' => 'block', 'lat' => 'latitude', 'lon' => 'longitude', 'credit' => 'Chicago Police Department, Crimes 2001 to Present, Chicago Data Portal'),
        'philadelphia' => array('name' => 'Philadelphia', 'kind' => 'carto', 'date' => 'dispatch_date_time', 'type' => 'text_general_code', 'place' => 'location_block', 'lat' => 'point_y', 'lon' => 'point_x', 'credit' => 'Philadelphia Police Department, Crime Incidents, OpenDataPhilly'),
        'sandiego' => array('name' => 'San Diego', 'kind' => 'sdcsv', 'credit' => 'San Diego Police Department, NIBRS crime data, City of San Diego Open Data Portal'),
        'dallas' => array('name' => 'Dallas', 'kind' => 'socrata', 'host' => 'www.dallasopendata.com', 'ds' => 'qv6i-rri7', 'date' => 'date1', 'type' => 'offincident', 'place' => 'incident_address', 'point' => 'geocoded_column', 'credit' => 'Dallas Police Department, Police Incidents, Dallas OpenData'),
        'fortworth' => array('name' => 'Fort Worth', 'kind' => 'arcgis', 'url' => 'https://mapit.fortworthtexas.gov/ags/rest/services/CIVIC/Crime_Data/FeatureServer/0/query', 'date' => 'From_Date', 'type' => 'Offense_Desc', 'place' => 'BLOCK_ADDRESS', 'lat' => 'Latitude', 'lon' => 'Longitude', 'credit' => 'Fort Worth Police Department, Crime Data, City of Fort Worth'),
        'columbus' => array('name' => 'Columbus', 'kind' => 'arcgis', 'url' => 'https://services1.arcgis.com/9yy6msODkIBzkUXU/arcgis/rest/services/Police_Incident_Reports/FeatureServer/0/query', 'date' => 'OccurredOn', 'type' => 'GeneralSubject', 'place' => 'IncidentLocation', 'geom' => true, 'credit' => 'Columbus Division of Police, Police Incident Reports, City of Columbus'),
        'charlotte' => array('name' => 'Charlotte', 'kind' => 'arcgis', 'url' => 'https://gis.charlottenc.gov/arcgis/rest/services/CMPD/CMPDIncidents/MapServer/0/query', 'date' => 'DATE_INCIDENT_BEGAN', 'type' => 'HIGHEST_NIBRS_DESCRIPTION', 'place' => 'LOCATION', 'lat' => 'LATITUDE_PUBLIC', 'lon' => 'LONGITUDE_PUBLIC', 'credit' => 'Charlotte-Mecklenburg Police Department, CMPD Incidents'),
        'sanfrancisco' => array('name' => 'San Francisco', 'kind' => 'socrata', 'host' => 'data.sf.gov', 'ds' => 'wg3w-h783', 'date' => 'incident_datetime', 'type' => 'incident_category', 'detail' => 'incident_description', 'place' => 'intersection', 'lat' => 'latitude', 'lon' => 'longitude', 'credit' => 'San Francisco Police Department, Police Department Incident Reports, DataSF'),
        'seattle' => array('name' => 'Seattle', 'kind' => 'socrata', 'host' => 'data.seattle.gov', 'ds' => 'tazs-3rd5', 'date' => 'offense_date', 'type' => 'nibrs_offense_code_description', 'place' => 'block_address', 'lat' => 'latitude', 'lon' => 'longitude', 'credit' => 'Seattle Police Department, SPD Crime Data, Seattle Open Data'),
        'dc' => array('name' => 'Washington, D.C.', 'kind' => 'arcgis', 'url' => 'https://maps2.dcgis.dc.gov/dcgis/rest/services/FEEDS/MPD/MapServer/39/query', 'date' => 'REPORT_DAT', 'type' => 'OFFENSE', 'detail' => 'METHOD', 'place' => 'BLOCK', 'lat' => 'LATITUDE', 'lon' => 'LONGITUDE', 'credit' => 'Metropolitan Police Department, Crime Incidents in the Last 30 Days, Open Data DC'),
        'detroit' => array('name' => 'Detroit', 'kind' => 'arcgis', 'url' => 'https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/RMS_Crime_Incidents/FeatureServer/0/query', 'date' => 'incident_occurred_at', 'type' => 'offense_category', 'detail' => 'offense_description', 'place' => 'nearest_intersection', 'lat' => 'latitude', 'lon' => 'longitude', 'credit' => 'Detroit Police Department, RMS Crime Incidents, Detroit Open Data Portal'),
        'toronto' => array('name' => 'Toronto', 'kind' => 'ckan', 'url' => 'https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/datastore_search', 'rid' => '11581817-b148-4dd4-99c4-679649515ccc', 'date' => 'OCC_DATE', 'type' => 'CSI_CATEGORY', 'detail' => 'OFFENCE', 'place' => 'NEIGHBOURHOOD_158', 'lat' => 'LAT_WGS84', 'lon' => 'LONG_WGS84', 'credit' => 'Toronto Police Service, Community Safety Indicators, Toronto Open Data'),
        'montreal' => array('name' => 'Montreal', 'kind' => 'ckan', 'url' => 'https://donnees.montreal.ca/api/3/action/datastore_search', 'rid' => 'c6f482bf-bf0f-4960-8b2f-9982c211addd', 'date' => 'DATE', 'type' => 'CATEGORIE', 'place' => 'PDQ', 'lat' => 'LATITUDE', 'lon' => 'LONGITUDE', 'credit' => 'Service de police de la Ville de Montreal, Actes criminels, Montreal open data'),
    );
}

function gsa_cc_dir()
{
    global $dataDir;
    $dir = rtrim((string) $dataDir, '/');
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir;
}

function gsa_cc_fetch($url, $timeout = 25)
{
    if (!function_exists('curl_init')) {
        return null;
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => $timeout,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'GlobalStatusApp/1.0 (+https://globalstatus.app)',
    ));
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($body === false || $code !== 200) {
        return null;
    }
    return (string) $body;
}

function gsa_cc_clean($v, $n = 90)
{
    $v = trim(preg_replace('/\s+/', ' ', strip_tags((string) $v)));
    if (preg_match('#https?://|www\.#i', $v)) {
        $v = trim(preg_replace('#(https?://|www\.)\S*#i', '', $v));
    }
    if (function_exists('mb_substr')) {
        return mb_substr($v, 0, $n);
    }
    return substr($v, 0, $n);
}

// Any date the portals use -> unix time, or null.
function gsa_cc_time($v)
{
    if (is_int($v) || is_float($v) || (is_string($v) && preg_match('/^\d{12,14}$/', $v))) {
        $n = (float) $v;
        return $n > 0 ? (int) round($n / 1000) : null;
    }
    if (!is_string($v) || trim($v) === '') {
        return null;
    }
    $t = strtotime(trim($v));
    return $t === false ? null : $t;
}

function gsa_cc_num($v)
{
    if (is_string($v)) {
        $v = trim($v);
    }
    return is_numeric($v) ? (float) $v : null;
}

function gsa_cc_title($v)
{
    $v = gsa_cc_clean($v);
    if ($v !== '' && $v === strtoupper($v) && preg_match('/[A-Z]{4}/', $v)) {
        $v = ucwords(strtolower($v));
    }
    return $v;
}

// One raw row -> [lat, lon, "Y-m-d H:i", type, place] or null.
function gsa_cc_row($c, $r, $geom = null)
{
    if (!is_array($r)) {
        return null;
    }
    $lat = null;
    $lon = null;
    if (!empty($c['point']) && isset($r[$c['point']]) && is_array($r[$c['point']])) {
        $lat = gsa_cc_num($r[$c['point']]['latitude'] ?? null);
        $lon = gsa_cc_num($r[$c['point']]['longitude'] ?? null);
    } elseif (!empty($c['geom']) && is_array($geom)) {
        $lat = gsa_cc_num($geom['y'] ?? null);
        $lon = gsa_cc_num($geom['x'] ?? null);
    } else {
        $lat = gsa_cc_num($r[$c['lat']] ?? null);
        $lon = gsa_cc_num($r[$c['lon']] ?? null);
    }
    if ($lat === null || $lon === null || abs($lat) < 0.01 || abs($lon) < 0.01 || $lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) {
        return null;
    }
    $t = gsa_cc_time($r[$c['date']] ?? null);
    if ($t === null) {
        return null;
    }
    $type = gsa_cc_title($r[$c['type']] ?? '');
    if (!empty($c['detail'])) {
        $d = gsa_cc_title($r[$c['detail']] ?? '');
        if ($d !== '' && strcasecmp($d, $type) !== 0 && $d !== '-' && strcasecmp($d, 'Others') !== 0 && stripos($d, $type) === false && stripos($type, $d) === false) {
            $type = $type === '' ? $d : $type . ': ' . $d;
        }
    }
    $place = gsa_cc_clean($r[$c['place']] ?? '');
    if (isset($c['place']) && $c['place'] === 'PDQ') {
        $place = $place === '' ? '' : 'Neighbourhood police station ' . $place;
    }
    return array(round($lat, 5), round($lon, 5), gmdate('Y-m-d H:i', $t), $type, $place, $t);
}

function gsa_cc_socrata_rows($c)
{
    $base = 'https://' . $c['host'] . '/resource/' . $c['ds'] . '.json';
    $body = gsa_cc_fetch($base . '?' . http_build_query(array('$select' => 'max(' . $c['date'] . ') as mx')));
    $j = $body === null ? null : json_decode($body, true);
    $mx = is_array($j) && isset($j[0]['mx']) ? gsa_cc_time($j[0]['mx']) : null;
    if ($mx === null) {
        return null;
    }
    $since = gmdate('Y-m-d\TH:i:s', $mx - 14 * 86400);
    $q = array('$where' => $c['date'] . " >= '" . $since . "'", '$order' => $c['date'] . ' DESC', '$limit' => 3000);
    $body = gsa_cc_fetch($base . '?' . http_build_query($q), 40);
    $rows = $body === null ? null : json_decode($body, true);
    return is_array($rows) ? array($rows, null) : null;
}

function gsa_cc_arcgis_rows($c)
{
    $body = gsa_cc_fetch($c['url'] . '?' . http_build_query(array(
        'where' => '1=1',
        'outStatistics' => json_encode(array(array('statisticType' => 'max', 'onStatisticField' => $c['date'], 'outStatisticFieldName' => 'mx'))),
        'f' => 'json',
    )));
    $j = $body === null ? null : json_decode($body, true);
    $attrs = isset($j['features'][0]['attributes']) && is_array($j['features'][0]['attributes']) ? array_change_key_case($j['features'][0]['attributes'], CASE_LOWER) : array();
    $mx = isset($attrs['mx']) ? gsa_cc_time($attrs['mx']) : null;
    if ($mx === null) {
        return null;
    }
    $since = gmdate('Y-m-d H:i:s', $mx - 14 * 86400);
    $body = gsa_cc_fetch($c['url'] . '?' . http_build_query(array(
        'where' => $c['date'] . " >= timestamp '" . $since . "'",
        'outFields' => '*',
        'orderByFields' => $c['date'] . ' DESC',
        'resultRecordCount' => 3000,
        'outSR' => 4326,
        'f' => 'json',
    )), 40);
    $j = $body === null ? null : json_decode($body, true);
    if (!is_array($j) || !isset($j['features']) || !is_array($j['features'])) {
        return null;
    }
    $rows = array();
    foreach ($j['features'] as $f) {
        if (isset($f['attributes']) && is_array($f['attributes'])) {
            $a = $f['attributes'];
            $a['__geom'] = $f['geometry'] ?? null;
            $rows[] = $a;
        }
    }
    return array($rows, null);
}

function gsa_cc_carto_rows($c)
{
    $sql = "select dispatch_date_time, text_general_code, location_block, point_x, point_y from incidents_part1_part2 where dispatch_date_time >= (select max(dispatch_date_time) - interval '14 days' from incidents_part1_part2) order by dispatch_date_time desc limit 3000";
    $body = gsa_cc_fetch('https://phl.carto.com/api/v2/sql?' . http_build_query(array('q' => $sql)), 40);
    $j = $body === null ? null : json_decode($body, true);
    return is_array($j) && isset($j['rows']) && is_array($j['rows']) ? array($j['rows'], null) : null;
}

function gsa_cc_ckan_rows($c)
{
    $body = gsa_cc_fetch($c['url'] . '?' . http_build_query(array('resource_id' => $c['rid'], 'limit' => 1, 'sort' => $c['date'] . ' desc')));
    $j = $body === null ? null : json_decode($body, true);
    $mx = isset($j['result']['records'][0][$c['date']]) ? gsa_cc_time($j['result']['records'][0][$c['date']]) : null;
    if ($mx === null) {
        return null;
    }
    $since = gmdate('Y-m-d', $mx - 14 * 86400);
    $body = gsa_cc_fetch($c['url'] . '?' . http_build_query(array(
        'resource_id' => $c['rid'],
        'limit' => 8000,
        'sort' => $c['date'] . ' desc',
    )), 60);
    $j = $body === null ? null : json_decode($body, true);
    if (!is_array($j) || !isset($j['result']['records']) || !is_array($j['result']['records'])) {
        return null;
    }
    $rows = array();
    foreach ($j['result']['records'] as $r) {
        if (isset($r[$c['date']]) && substr((string) $r[$c['date']], 0, 10) >= $since) {
            $rows[] = $r;
        }
    }
    return array($rows, null);
}

// Downloads the San Diego CSV straight to a temp file and keeps only the columns
// used, and only rows from the last 30 days of the file, so memory stays small
// (the file is about 29 MB and holding every row broke a 128 MB memory limit).
function gsa_cc_sd_rows($c)
{
    $year = (int) gmdate('Y');
    $keep = array('occured_on', 'pd_offense_category', 'block_addr', 'latitude', 'longitude');
    foreach (array($year, $year - 1) as $y) {
        $tmp = @tempnam(sys_get_temp_dir(), 'gscc');
        if ($tmp === false) {
            return null;
        }
        $ok = false;
        if (function_exists('curl_init')) {
            $fp = @fopen($tmp, 'wb');
            if ($fp) {
                $ch = curl_init('https://seshat.datasd.org/police_nibrs/pd_nibrs_' . $y . '_datasd.csv');
                curl_setopt_array($ch, array(
                    CURLOPT_FILE => $fp,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_MAXREDIRS => 3,
                    CURLOPT_CONNECTTIMEOUT => 6,
                    CURLOPT_TIMEOUT => 90,
                    CURLOPT_USERAGENT => 'GlobalStatusApp/1.0 (+https://globalstatus.app)',
                ));
                $done = curl_exec($ch);
                $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
                curl_close($ch);
                fclose($fp);
                $ok = $done !== false && $code === 200 && filesize($tmp) > 1000;
            }
        }
        if (!$ok) {
            @unlink($tmp);
            continue;
        }
        $fh = fopen($tmp, 'r');
        $head = fgetcsv($fh, 0, ',', '"', '\\');
        if (!is_array($head)) {
            fclose($fh);
            @unlink($tmp);
            continue;
        }
        $head[0] = preg_replace('/^\xEF\xBB\xBF/', '', $head[0]);
        $idx = array();
        foreach ($keep as $k) {
            $i = array_search($k, $head, true);
            if ($i === false) {
                $idx = null;
                break;
            }
            $idx[$k] = $i;
        }
        if ($idx === null) {
            fclose($fh);
            @unlink($tmp);
            continue;
        }
        // Pass 1: newest date. Pass 2: rows within 30 days of it.
        $newest = '';
        while (($line = fgetcsv($fh, 0, ',', '"', '\\')) !== false) {
            $d = substr((string) ($line[$idx['occured_on']] ?? ''), 0, 10);
            if ($d > $newest) {
                $newest = $d;
            }
        }
        $rows = array();
        if ($newest !== '') {
            $since = gmdate('Y-m-d', strtotime($newest . ' UTC') - 30 * 86400);
            rewind($fh);
            fgetcsv($fh, 0, ',', '"', '\\');
            while (($line = fgetcsv($fh, 0, ',', '"', '\\')) !== false) {
                if (count($line) !== count($head)) {
                    continue;
                }
                if (substr((string) $line[$idx['occured_on']], 0, 10) < $since) {
                    continue;
                }
                $r = array();
                foreach ($idx as $k => $i) {
                    $r[$k] = $line[$i];
                }
                $rows[] = $r;
            }
        }
        fclose($fh);
        @unlink($tmp);
        if ($rows) {
            $c2 = $c;
            $c2['date'] = 'occured_on';
            $c2['type'] = 'pd_offense_category';
            $c2['place'] = 'block_addr';
            $c2['lat'] = 'latitude';
            $c2['lon'] = 'longitude';
            return array($rows, $c2);
        }
    }
    return null;
}

// Leaves out rows the portal lists that are not reported crimes (service calls,
// missing or found people, non-criminal reports).
function gsa_cc_keep($id, $r)
{
    if (!is_array($r)) {
        return false;
    }
    if ($id === 'columbus') {
        $skip = array('Accident Report', 'Accidental Overdose', 'Aid and Transport', 'DOA', 'Domestic Dispute', 'Lost License Plate', 'Lost Property', 'Miscellaneous Incident', 'Missing Person', 'Recovered Firearm', 'Shot Spotter', 'Suicide', 'Traffic Arrest', 'Wanted Person Other Agency', 'Impounded Suspected Stolen Vehicle');
        return !in_array(trim((string) ($r['GeneralSubject'] ?? '')), $skip, true);
    }
    if ($id === 'sanfrancisco') {
        $cat = trim((string) ($r['incident_category'] ?? ''));
        return !in_array($cat, array('Non-Criminal', 'Lost Property', 'Missing Person', 'Recovered Vehicle', 'Miscellaneous Investigation', 'Suspicious Occ', 'Case Closure'), true);
    }
    if ($id === 'charlotte') {
        return stripos((string) ($r['HIGHEST_NIBRS_DESCRIPTION'] ?? ''), 'Non-Criminal') === false;
    }
    if ($id === 'seattle') {
        return trim((string) ($r['nibrs_offense_code'] ?? '')) !== '999';
    }
    return true;
}

// Tidies the offense text some portals publish with statute codes attached.
function gsa_cc_label($id, $type)
{
    if ($id === 'montreal') {
        $map = array(
            'Vol dans / sur véhicule à moteur' => 'Theft from or in a motor vehicle',
            'Introduction' => 'Breaking and entering',
            'Méfait' => 'Mischief',
            'Vol de véhicule à moteur' => 'Motor vehicle theft',
            'Vols qualifiés' => 'Robbery',
            'Vol qualifié' => 'Robbery',
        );
        return $map[$type] ?? $type;
    }
    if ($id === 'la') {
        // "530.5(A) - PC - F - Identity Theft - 26F" -> "Identity Theft"
        $parts = array_map('trim', explode(' - ', $type));
        if (count($parts) >= 5) {
            array_pop($parts);
            $parts = array_slice($parts, 3);
            $type = implode(' - ', $parts);
        }
        return $type;
    }
    if ($id === 'fortworth') {
        // Drop leading statute codes such as "PC 31.03(E)(2)(A)" and a repeated copy of them.
        $t = $type;
        for ($i = 0; $i < 3; $i++) {
            $t = preg_replace('/^(PC|GC|HSC|TRC|LOCAL|OT|TC|ABC)\s+[0-9A-Z().\-]*\s*/i', '', $t, 1, $n);
            if (!$n) {
                break;
            }
        }
        $t = preg_replace('/^(OT|LOCAL)\s+(?=Warrant|Class)/i', '', $t);
        $t = preg_replace('/\bAUTO\d{4}\b/i', '', $t);
        $t = trim(preg_replace('/\s+/', ' ', $t));
        return $t === '' ? $type : ucfirst(strtolower($t));
    }
    return $type;
}

// Build one city's payload. Returns null when the portal could not be read.
function gsa_cc_build($id, $now)
{
    $cities = gsa_cc_cities();
    if (!isset($cities[$id])) {
        return null;
    }
    $c = $cities[$id];
    switch ($c['kind']) {
        case 'socrata': $got = gsa_cc_socrata_rows($c); break;
        case 'arcgis': $got = gsa_cc_arcgis_rows($c); break;
        case 'carto': $got = gsa_cc_carto_rows($c); break;
        case 'ckan': $got = gsa_cc_ckan_rows($c); break;
        case 'sdcsv': $got = gsa_cc_sd_rows($c); break;
        default: $got = null;
    }
    if ($got === null) {
        return null;
    }
    list($rows, $alt) = $got;
    $use = $alt === null ? $c : $alt;
    $items = array();
    foreach ($rows as $r) {
        if (!gsa_cc_keep($id, $r)) {
            continue;
        }
        $row = gsa_cc_row($use, $r, is_array($r) ? ($r['__geom'] ?? null) : null);
        if ($row !== null) {
            $row[3] = gsa_cc_label($id, $row[3]);
            $items[] = $row;
        }
    }
    if (!$items) {
        return null;
    }
    usort($items, function ($a, $b) {
        return $b[5] <=> $a[5];
    });
    $newest = $items[0][5];
    $cut = $newest - 14 * 86400;
    $items = array_values(array_filter($items, function ($r) use ($cut) {
        return $r[5] >= $cut;
    }));
    $total = count($items);
    $items = array_slice($items, 0, 3000);
    $out = array();
    foreach ($items as $r) {
        $out[] = array($r[0], $r[1], $r[2], $r[3], $r[4]);
    }
    return array(
        'ok' => true,
        'city' => $id,
        'name' => $c['name'],
        'credit' => $c['credit'],
        'fetchedAt' => $now,
        'newest' => gmdate('Y-m-d', $newest),
        'oldest' => gmdate('Y-m-d', $items[count($items) - 1][5]),
        'total' => $total,
        'count' => count($out),
        'items' => $out,
    );
}

function gsa_cc_read($file)
{
    if (!is_file($file)) {
        return null;
    }
    $d = json_decode((string) @file_get_contents($file), true);
    return is_array($d) ? $d : null;
}

// GET /api/city-crime            -> the city list
// GET /api/city-crime?city=<id>  -> that city's recent incidents
function gsa_city_crime($query)
{
    $cities = gsa_cc_cities();
    $id = isset($query['city']) ? (string) $query['city'] : '';
    if ($id === '') {
        $list = array();
        foreach ($cities as $k => $c) {
            $list[] = array('id' => $k, 'name' => $c['name']);
        }
        return array('ok' => true, 'cities' => $list);
    }
    if (!isset($cities[$id])) {
        return array('ok' => false, 'error' => 'unknown city');
    }
    $now = time();
    $ttl = 6 * 3600;
    $file = gsa_cc_dir() . '/city-crime-' . $id . '.json';
    $cache = gsa_cc_read($file);
    $has = is_array($cache) && isset($cache['items']) && is_array($cache['items']);
    if ($has && $now - (int) ($cache['fetchedAt'] ?? 0) < $ttl) {
        $cache['stale'] = false;
        return $cache;
    }
    // After a failed refresh, wait 20 minutes before trying the portal again.
    if ($has && $now - (int) ($cache['failedAt'] ?? 0) < 1200) {
        $cache['stale'] = true;
        return $cache;
    }
    $lock = @fopen(gsa_cc_dir() . '/city-crime-' . $id . '.lock', 'c');
    if ($lock) {
        @flock($lock, LOCK_EX);
    }
    $built = gsa_cc_build($id, $now);
    if ($built !== null) {
        $tmp = $file . '.' . getmypid() . '.tmp';
        if (@file_put_contents($tmp, json_encode($built)) !== false) {
            @rename($tmp, $file);
        }
        if ($lock) {
            @flock($lock, LOCK_UN);
            fclose($lock);
        }
        $built['stale'] = false;
        return $built;
    }
    if ($lock) {
        @flock($lock, LOCK_UN);
        fclose($lock);
    }
    if ($has) {
        $cache['failedAt'] = $now;
        @file_put_contents($file, json_encode($cache));
        $cache['stale'] = true;
        return $cache;
    }
    return array('ok' => false, 'city' => $id, 'name' => $cities[$id]['name'], 'error' => 'unavailable', 'items' => array());
}
