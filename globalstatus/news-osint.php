<?php
// NEWS & OSINT category (news-osint.js).
// Official keyless RSS/Atom, plus GDELT Events 2.0 pins.
// A headline is also a pin when the feed gives a point, or when the
// text names a city or country that resolves to one place.
//
// GET /api/news-osint/<layer>
//   headlines, americas, europe, meafrica, asiapacific,
//   conflict, disasters, cyber, gdelt
// The layer key is the only client input. Query parameters are ignored.
// Nothing in the JSON is an article address, a feed address, or raw XML.
//
// Caches live in data/news-osint-*.json. data/ is denied by .htaccess
// and is never committed. A failed refresh keeps the last good copy.
// poll-runner.php news, also called from the */5 aircraft job, checks
// every catalog feed when its cache is older than the TTL. A request
// still refreshes a layer the job has not updated.
// Original code for Global Status App.

defined('GSA_NO_LIST_PER_MIN') || define('GSA_NO_LIST_PER_MIN', 40);
defined('GSA_NO_TTL') || define('GSA_NO_TTL', 900);
defined('GSA_NO_FAIL_BACKOFF') || define('GSA_NO_FAIL_BACKOFF', 300);
defined('GSA_NO_FEED_CAP') || define('GSA_NO_FEED_CAP', 25);
defined('GSA_NO_LAYER_CAP') || define('GSA_NO_LAYER_CAP', 80);
defined('GSA_NO_GDELT_BATCH') || define('GSA_NO_GDELT_BATCH', 4);
defined('GSA_NO_GDELT_CAP') || define('GSA_NO_GDELT_CAP', 1500);
defined('GSA_NO_GDELT_MENTIONS') || define('GSA_NO_GDELT_MENTIONS', 10);
defined('GSA_NO_CHECK_WAVE') || define('GSA_NO_CHECK_WAVE', 12);

function gsa_no_layers()
{
    return array(
        'headlines' => 'GLOBAL HEADLINES',
        'americas' => 'AMERICAS',
        'europe' => 'EUROPE',
        'meafrica' => 'MIDDLE EAST & AFRICA',
        'asiapacific' => 'ASIA & PACIFIC',
        'conflict' => 'CONFLICT & SECURITY',
        'disasters' => 'DISASTERS & HEALTH',
        'cyber' => 'CYBER',
        'gdelt' => 'GDELT EVENTS',
    );
}

// Verified keyless feeds. A feed may sit in more than one layer.
// The outlet name is plain text and does not say "World".
// Not repeated, because the live check showed they are the same document:
// DW rdf/rss-en-all (same edition as the xml feed already listed),
// BBC Chinese simplified (redirects to traditional), RTÉ /news/rss/
// (redirects to the RTÉ feeds URL), RFI Europe / Americas / Middle East
// (each redirects to the one RFI international feed).
function gsa_no_feeds()
{
    return array(
        'bbc-top' => array('name' => 'BBC News', 'layers' => array('headlines'), 'url' => 'https://feeds.bbci.co.uk/news/rss.xml'),
        'bbc-global' => array('name' => 'BBC News', 'layers' => array('headlines', 'conflict'), 'url' => 'https://feeds.bbci.co.uk/news/world/rss.xml'),
        'aljazeera' => array('name' => 'Al Jazeera', 'layers' => array('headlines', 'meafrica', 'conflict'), 'url' => 'https://www.aljazeera.com/xml/rss/all.xml'),
        'guardian' => array('name' => 'The Guardian', 'layers' => array('headlines', 'conflict'), 'url' => 'https://www.theguardian.com/world/rss'),
        'france24' => array('name' => 'France 24', 'layers' => array('headlines', 'conflict'), 'url' => 'https://www.france24.com/en/rss'),
        'sky-global' => array('name' => 'Sky News', 'layers' => array('headlines'), 'url' => 'https://feeds.skynews.com/feeds/rss/world.xml'),
        'sky-home' => array('name' => 'Sky News', 'layers' => array('headlines'), 'url' => 'https://feeds.skynews.com/feeds/rss/home.xml'),
        'dw' => array('name' => 'DW', 'layers' => array('headlines'), 'url' => 'https://rss.dw.com/xml/rss-en-all'),
        'npr' => array('name' => 'NPR', 'layers' => array('headlines', 'americas'), 'url' => 'https://feeds.npr.org/1004/rss.xml'),
        'abc-intl' => array('name' => 'ABC News', 'layers' => array('headlines', 'americas'), 'url' => 'https://feeds.abcnews.com/abcnews/internationalheadlines'),
        'cbc' => array('name' => 'CBC News', 'layers' => array('headlines', 'americas'), 'url' => 'https://www.cbc.ca/webfeed/rss/rss-world'),
        'nbc' => array('name' => 'NBC News', 'layers' => array('headlines'), 'url' => 'https://feeds.nbcnews.com/nbcnews/public/news'),
        'nyt' => array('name' => 'The New York Times', 'layers' => array('headlines'), 'url' => 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml'),
        'euronews' => array('name' => 'Euronews', 'layers' => array('headlines', 'europe'), 'url' => 'https://www.euronews.com/rss'),
        'euronews-news' => array('name' => 'Euronews', 'layers' => array('headlines'), 'url' => 'https://www.euronews.com/rss?level=theme&name=news'),
        'dw-desk' => array('name' => 'DW', 'layers' => array('headlines'), 'url' => 'https://rss.dw.com/rdf/rss-en-world'),
        'dw-top' => array('name' => 'DW', 'layers' => array('headlines'), 'url' => 'https://rss.dw.com/rdf/rss-en-top'),
        'dw-bus' => array('name' => 'DW', 'layers' => array('headlines'), 'url' => 'https://rss.dw.com/rdf/rss-en-bus'),
        'un-news' => array('name' => 'UN News', 'layers' => array('headlines'), 'url' => 'https://news.un.org/feed/subscribe/en/news/all/rss.xml'),
        'cbs' => array('name' => 'CBS News', 'layers' => array('headlines', 'americas'), 'url' => 'https://www.cbsnews.com/latest/rss/main'),
        'fox' => array('name' => 'Fox News', 'layers' => array('headlines', 'americas'), 'url' => 'https://feeds.foxnews.com/foxnews/latest'),
        'rfi' => array('name' => 'RFI', 'layers' => array('headlines'), 'url' => 'https://www.rfi.fr/en/rss'),
        'rfi-fr' => array('name' => 'RFI', 'layers' => array('headlines'), 'url' => 'https://www.rfi.fr/fr/rss'),
        'rfi-intl' => array('name' => 'RFI', 'layers' => array('headlines'), 'url' => 'https://www.rfi.fr/en/international/rss'),
        'france24-fr' => array('name' => 'France 24', 'layers' => array('headlines'), 'url' => 'https://www.france24.com/fr/rss'),
        'france24-es' => array('name' => 'France 24', 'layers' => array('headlines', 'americas'), 'url' => 'https://www.france24.com/es/rss'),
        'france24-ar' => array('name' => 'France 24', 'layers' => array('headlines', 'meafrica'), 'url' => 'https://www.france24.com/ar/rss'),
        'cgtn' => array('name' => 'CGTN', 'layers' => array('headlines'), 'url' => 'https://www.cgtn.com/subscribe/rss/section/world.xml'),
        'bbc-business' => array('name' => 'BBC News', 'layers' => array('headlines', 'europe'), 'url' => 'https://feeds.bbci.co.uk/news/business/rss.xml'),
        'bbc-arts' => array('name' => 'BBC News', 'layers' => array('headlines'), 'url' => 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml'),
        'bbc-education' => array('name' => 'BBC News', 'layers' => array('headlines'), 'url' => 'https://feeds.bbci.co.uk/news/education/rss.xml'),
        'pbs' => array('name' => 'PBS NewsHour', 'layers' => array('headlines', 'americas'), 'url' => 'https://www.pbs.org/newshour/feeds/rss/headlines'),
        'sky-business' => array('name' => 'Sky News', 'layers' => array('headlines', 'europe'), 'url' => 'https://feeds.skynews.com/feeds/rss/business.xml'),
        'bbc-uscanada' => array('name' => 'BBC News', 'layers' => array('americas'), 'url' => 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml'),
        'bbc-latam' => array('name' => 'BBC News', 'layers' => array('americas'), 'url' => 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml'),
        'france24-americas' => array('name' => 'France 24', 'layers' => array('americas'), 'url' => 'https://www.france24.com/en/americas/rss'),
        'bbc-mundo' => array('name' => 'BBC News', 'layers' => array('americas'), 'url' => 'https://feeds.bbci.co.uk/mundo/rss.xml'),
        'bbc-portuguese' => array('name' => 'BBC News', 'layers' => array('americas'), 'url' => 'https://feeds.bbci.co.uk/portuguese/rss.xml'),
        'cbc-top' => array('name' => 'CBC News', 'layers' => array('americas'), 'url' => 'https://www.cbc.ca/webfeed/rss/rss-topstories'),
        'cbc-canada' => array('name' => 'CBC News', 'layers' => array('americas'), 'url' => 'https://www.cbc.ca/webfeed/rss/rss-canada'),
        'cbc-politics' => array('name' => 'CBC News', 'layers' => array('americas'), 'url' => 'https://www.cbc.ca/webfeed/rss/rss-politics'),
        'bbc-europe' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/world/europe/rss.xml'),
        'france24-europe' => array('name' => 'France 24', 'layers' => array('europe'), 'url' => 'https://www.france24.com/en/europe/rss'),
        'france24-france' => array('name' => 'France 24', 'layers' => array('europe'), 'url' => 'https://www.france24.com/en/france/rss'),
        'sky-uk' => array('name' => 'Sky News', 'layers' => array('europe'), 'url' => 'https://feeds.skynews.com/feeds/rss/uk.xml'),
        'sky-politics' => array('name' => 'Sky News', 'layers' => array('europe'), 'url' => 'https://feeds.skynews.com/feeds/rss/politics.xml'),
        'dw-eu' => array('name' => 'DW', 'layers' => array('europe'), 'url' => 'https://rss.dw.com/rdf/rss-en-eu'),
        'dw-ger' => array('name' => 'DW', 'layers' => array('europe'), 'url' => 'https://rss.dw.com/rdf/rss-en-ger'),
        'dw-de' => array('name' => 'DW', 'layers' => array('europe'), 'url' => 'https://rss.dw.com/xml/rss-de-all'),
        'bbc-uk' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/uk/rss.xml'),
        'bbc-england' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/england/rss.xml'),
        'bbc-scotland' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/scotland/rss.xml'),
        'bbc-wales' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/wales/rss.xml'),
        'bbc-ni' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/northern_ireland/rss.xml'),
        'bbc-politics' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/news/politics/rss.xml'),
        'rte' => array('name' => 'RTÉ', 'layers' => array('europe'), 'url' => 'https://www.rte.ie/feeds/rss/?index=/news/'),
        'bbc-russian' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/russian/rss.xml'),
        'bbc-ukrainian' => array('name' => 'BBC News', 'layers' => array('europe'), 'url' => 'https://feeds.bbci.co.uk/ukrainian/rss.xml'),
        'bbc-turkish' => array('name' => 'BBC News', 'layers' => array('europe', 'meafrica'), 'url' => 'https://feeds.bbci.co.uk/turkce/rss.xml'),
        'bbc-mideast' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml'),
        'bbc-africa' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/news/world/africa/rss.xml'),
        'france24-mideast' => array('name' => 'France 24', 'layers' => array('meafrica'), 'url' => 'https://www.france24.com/en/middle-east/rss'),
        'france24-africa' => array('name' => 'France 24', 'layers' => array('meafrica'), 'url' => 'https://www.france24.com/en/africa/rss'),
        'rfi-africa' => array('name' => 'RFI', 'layers' => array('meafrica'), 'url' => 'https://www.rfi.fr/en/africa/rss'),
        'bbc-afrique' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/afrique/rss.xml'),
        'bbc-arabic' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/arabic/rss.xml'),
        'bbc-persian' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/persian/rss.xml'),
        'bbc-swahili' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/swahili/rss.xml'),
        'bbc-hausa' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/hausa/rss.xml'),
        'bbc-somali' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/somali/rss.xml'),
        'bbc-yoruba' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/yoruba/rss.xml'),
        'bbc-pidgin' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/pidgin/rss.xml'),
        'bbc-amharic' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/amharic/rss.xml'),
        'bbc-tigrinya' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/tigrinya/rss.xml'),
        'bbc-igbo' => array('name' => 'BBC News', 'layers' => array('meafrica'), 'url' => 'https://feeds.bbci.co.uk/igbo/rss.xml'),
        'bbc-asia' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/news/world/asia/rss.xml'),
        'bbc-china' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/news/world/asia/china/rss.xml'),
        'bbc-india' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml'),
        'bbc-australia' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/news/world/australia/rss.xml'),
        'france24-apac' => array('name' => 'France 24', 'layers' => array('asiapacific'), 'url' => 'https://www.france24.com/en/asia-pacific/rss'),
        'dw-asia' => array('name' => 'DW', 'layers' => array('asiapacific'), 'url' => 'https://rss.dw.com/rdf/rss-en-asia'),
        'abc-au' => array('name' => 'ABC News Australia', 'layers' => array('asiapacific'), 'url' => 'https://www.abc.net.au/news/feed/51120/rss.xml'),
        'abc-au-desk' => array('name' => 'ABC News Australia', 'layers' => array('asiapacific'), 'url' => 'https://www.abc.net.au/news/feed/104217382/rss.xml'),
        'abc-au-politics' => array('name' => 'ABC News Australia', 'layers' => array('asiapacific'), 'url' => 'https://www.abc.net.au/news/feed/104217372/rss.xml'),
        'abc-au-top' => array('name' => 'ABC News Australia', 'layers' => array('asiapacific'), 'url' => 'https://www.abc.net.au/news/feed/45910/rss.xml'),
        'sbs' => array('name' => 'SBS News', 'layers' => array('asiapacific'), 'url' => 'https://www.sbs.com.au/news/feed'),
        'nhk-top' => array('name' => 'NHK', 'layers' => array('asiapacific'), 'url' => 'https://www.nhk.or.jp/rss/news/cat0.xml'),
        'nhk-intl' => array('name' => 'NHK', 'layers' => array('asiapacific'), 'url' => 'https://www.nhk.or.jp/rss/news/cat6.xml'),
        'nhk-politics' => array('name' => 'NHK', 'layers' => array('asiapacific'), 'url' => 'https://www.nhk.or.jp/rss/news/cat4.xml'),
        'nhk-economy' => array('name' => 'NHK', 'layers' => array('asiapacific'), 'url' => 'https://www.nhk.or.jp/rss/news/cat5.xml'),
        'rfa' => array('name' => 'Radio Free Asia', 'layers' => array('asiapacific'), 'url' => 'https://www.rfa.org/english/rss2.xml'),
        'scmp' => array('name' => 'South China Morning Post', 'layers' => array('asiapacific'), 'url' => 'https://www.scmp.com/rss/91/feed'),
        'japantimes' => array('name' => 'The Japan Times', 'layers' => array('asiapacific'), 'url' => 'https://www.japantimes.co.jp/feed/'),
        'cna' => array('name' => 'CNA', 'layers' => array('asiapacific'), 'url' => 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml'),
        'straits' => array('name' => 'The Straits Times', 'layers' => array('asiapacific'), 'url' => 'https://www.straitstimes.com/news/world/rss.xml'),
        'hindu-intl' => array('name' => 'The Hindu', 'layers' => array('asiapacific'), 'url' => 'https://www.thehindu.com/news/international/feeder/default.rss'),
        'hindu-national' => array('name' => 'The Hindu', 'layers' => array('asiapacific'), 'url' => 'https://www.thehindu.com/news/national/feeder/default.rss'),
        'toi' => array('name' => 'The Times of India', 'layers' => array('asiapacific'), 'url' => 'https://timesofindia.indiatimes.com/rssfeeds/296589292.cms'),
        'toi-top' => array('name' => 'The Times of India', 'layers' => array('asiapacific'), 'url' => 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms'),
        'bbc-hindi' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/hindi/rss.xml'),
        'bbc-bengali' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/bengali/rss.xml'),
        'bbc-urdu' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/urdu/rss.xml'),
        'bbc-tamil' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/tamil/rss.xml'),
        'bbc-telugu' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/telugu/rss.xml'),
        'bbc-gujarati' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/gujarati/rss.xml'),
        'bbc-marathi' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/marathi/rss.xml'),
        'bbc-punjabi' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/punjabi/rss.xml'),
        'bbc-nepali' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/nepali/rss.xml'),
        'bbc-burmese' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/burmese/rss.xml'),
        'bbc-pashto' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/pashto/rss.xml'),
        'bbc-sinhala' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/sinhala/rss.xml'),
        'bbc-japanese' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/japanese/rss.xml'),
        'bbc-korean' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/korean/rss.xml'),
        'bbc-thai' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/thai/rss.xml'),
        'bbc-vietnamese' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/vietnamese/rss.xml'),
        'bbc-indonesia' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/indonesia/rss.xml'),
        'bbc-zhongwen' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/zhongwen/trad/rss.xml'),
        'bbc-kyrgyz' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/kyrgyz/rss.xml'),
        'bbc-uzbek' => array('name' => 'BBC News', 'layers' => array('asiapacific'), 'url' => 'https://feeds.bbci.co.uk/uzbek/rss.xml'),
        'usgs-45' => array('name' => 'USGS', 'layers' => array('disasters'), 'url' => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.atom'),
        'usgs-45-hour' => array('name' => 'USGS', 'layers' => array('disasters'), 'url' => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_hour.atom'),
        'usgs-sig' => array('name' => 'USGS', 'layers' => array('disasters'), 'url' => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.atom'),
        'usgs-sig-day' => array('name' => 'USGS', 'layers' => array('disasters'), 'url' => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_day.atom'),
        'usgs-all' => array('name' => 'USGS', 'layers' => array('disasters'), 'url' => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.atom'),
        'bbc-science' => array('name' => 'BBC News', 'layers' => array('disasters'), 'url' => 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml'),
        'bbc-health' => array('name' => 'BBC News', 'layers' => array('disasters'), 'url' => 'https://feeds.bbci.co.uk/news/health/rss.xml'),
        'rw-updates' => array('name' => 'ReliefWeb', 'layers' => array('disasters'), 'url' => 'https://reliefweb.int/updates/rss.xml'),
        'rw-disasters' => array('name' => 'ReliefWeb', 'layers' => array('disasters'), 'url' => 'https://reliefweb.int/disasters/rss.xml'),
        'krebs' => array('name' => 'Krebs on Security', 'layers' => array('cyber'), 'url' => 'https://krebsonsecurity.com/feed/'),
        'bleeping' => array('name' => 'BleepingComputer', 'layers' => array('cyber'), 'url' => 'https://www.bleepingcomputer.com/feed/'),
        'bbc-tech' => array('name' => 'BBC News', 'layers' => array('cyber'), 'url' => 'https://feeds.bbci.co.uk/news/technology/rss.xml'),
        'sky-tech' => array('name' => 'Sky News', 'layers' => array('cyber'), 'url' => 'https://feeds.skynews.com/feeds/rss/technology.xml'),
        'cisa' => array('name' => 'CISA', 'layers' => array('cyber'), 'url' => 'https://www.cisa.gov/cybersecurity-advisories/all.xml'),
    );
}

// HTTPS hosts only. data.gdeltproject.org is the documented HTTP exception.
function gsa_no_allow()
{
    return array(
        'feeds.bbci.co.uk' => array('https'),
        'www.aljazeera.com' => array('https'),
        'www.theguardian.com' => array('https'),
        'www.france24.com' => array('https'),
        'feeds.skynews.com' => array('https'),
        'rss.dw.com' => array('https'),
        'feeds.npr.org' => array('https'),
        'feeds.abcnews.com' => array('https'),
        'abcnews.go.com' => array('https'),
        'abcnews.com' => array('https'),
        'www.cbc.ca' => array('https'),
        'feeds.nbcnews.com' => array('https'),
        'rss.nytimes.com' => array('https'),
        'www.abc.net.au' => array('https'),
        'earthquake.usgs.gov' => array('https'),
        'reliefweb.int' => array('https'),
        'krebsonsecurity.com' => array('https'),
        'www.bleepingcomputer.com' => array('https'),
        'www.cisa.gov' => array('https'),
        'www.euronews.com' => array('https'),
        'news.un.org' => array('https'),
        'www.cbsnews.com' => array('https'),
        'feeds.foxnews.com' => array('https'),
        // Fox's own host. feeds.foxnews.com redirects here. Not a Google News wrapper.
        'moxie.foxnews.com' => array('https'),
        'www.rfi.fr' => array('https'),
        'www.cgtn.com' => array('https'),
        'www.rte.ie' => array('https'),
        'www.pbs.org' => array('https'),
        'www.nhk.or.jp' => array('https'),
        // NHK's own host. www.nhk.or.jp/rss redirects here.
        'news.web.nhk' => array('https'),
        'www.rfa.org' => array('https'),
        'www.scmp.com' => array('https'),
        'www.japantimes.co.jp' => array('https'),
        'www.channelnewsasia.com' => array('https'),
        'www.straitstimes.com' => array('https'),
        'www.thehindu.com' => array('https'),
        'timesofindia.indiatimes.com' => array('https'),
        'www.sbs.com.au' => array('https'),
        'data.gdeltproject.org' => array('http', 'https'),
    );
}

function gsa_no_url_ok($url)
{
    $p = parse_url((string) $url);
    if (!$p) {
        return false;
    }
    $host = strtolower($p['host'] ?? '');
    $scheme = strtolower($p['scheme'] ?? '');
    $allow = gsa_no_allow();
    return isset($allow[$host]) && in_array($scheme, $allow[$host], true);
}

function gsa_no_file($name)
{
    global $dataDir;
    return $dataDir . '/news-osint-' . $name . '.json';
}

function gsa_no_read($name)
{
    $file = gsa_no_file($name);
    if (!is_file($file)) {
        return null;
    }
    $j = json_decode((string) @file_get_contents($file), true);
    return is_array($j) ? $j : null;
}

function gsa_no_txt($v, $max = 180)
{
    if (!is_string($v) && !is_numeric($v)) {
        return '';
    }
    $s = html_entity_decode((string) $v, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $s = strip_tags($s);
    $s = preg_replace('#(https?://|www\.|tel:|mailto:)\S*#iu', '', $s);
    $s = preg_replace('#\b[a-z0-9.-]+\.(com|org|net|gov|int|edu|uk|ca|au|de|fr|news|io|tv)\b\S*#iu', '', $s);
    $s = preg_replace('/[\x00-\x1F\x7F<>"`\\\\{}]/u', ' ', $s);
    $s = trim(preg_replace('/\s+/u', ' ', $s));
    $len = function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
    if ($len > $max) {
        $cut = function_exists('mb_substr') ? mb_substr($s, 0, $max - 1, 'UTF-8') : substr($s, 0, $max - 1);
        $s = rtrim($cut) . '…';
    }
    return $s;
}

function gsa_no_time($raw)
{
    $raw = trim((string) $raw);
    if ($raw === '') {
        return '';
    }
    $ts = strtotime($raw);
    if ($ts === false || $ts < 946684800) {
        return '';
    }
    return gmdate('Y-m-d\TH:i:s\Z', $ts);
}

function gsa_no_fold($s)
{
    $s = (string) $s;
    if (class_exists('Transliterator')) {
        static $tr = null;
        if ($tr === null) {
            $tr = Transliterator::create('Any-Latin; Latin-ASCII; Lower');
        }
        if ($tr) {
            $out = $tr->transliterate($s);
            if (is_string($out) && $out !== '') {
                $s = $out;
            }
        }
    } else {
        $s = strtolower($s);
    }
    $s = strtolower($s);
    $s = preg_replace('/[^a-z0-9]+/', ' ', $s);
    return trim(preg_replace('/\s+/', ' ', $s));
}

function gsa_no_prefer_place($phrase)
{
    // Used only when the same city name exists in more than one country
    // and the headline does not say which. The region is the gazetteer
    // region code or name, empty when the country is enough.
    static $map = array(
        'london' => array('GB', 'England'),
        'paris' => array('FR', ''),
        'rome' => array('IT', ''),
        'washington' => array('US', 'DC'),
        'austin' => array('US', 'TX'),
        'berlin' => array('DE', ''),
        'madrid' => array('ES', ''),
        'moscow' => array('RU', ''),
        'sydney' => array('AU', ''),
        'melbourne' => array('AU', ''),
        'toronto' => array('CA', ''),
        'vancouver' => array('CA', ''),
        'santiago' => array('CL', ''),
        'birmingham' => array('GB', ''),
        'manchester' => array('GB', ''),
        'portland' => array('US', 'OR'),
        'new york' => array('US', 'NY'),
        'new york city' => array('US', 'NY'),
        'gaza' => array('PS', ''),
        'rafah' => array('PS', ''),
        'kyiv' => array('UA', ''),
        'kharkiv' => array('UA', ''),
        'odesa' => array('UA', ''),
        'beirut' => array('LB', ''),
        'damascus' => array('SY', ''),
        'baghdad' => array('IQ', ''),
        'aleppo' => array('SY', ''),
        'kabul' => array('AF', ''),
        'khartoum' => array('SD', ''),
        'taipei' => array('TW', ''),
        'los angeles' => array('US', 'CA'),
        'amsterdam' => array('NL', ''),
        'ibiza' => array('ES', 'Balearic Islands'),
        'leamington' => array('GB', 'England'),
        'lagos' => array('NG', ''),
        'glasgow' => array('GB', ''),
    );
    return $map[$phrase] ?? null;
}

function gsa_no_city_block($phrase)
{
    // Common English words that are also town names. They pin only when
    // the headline also names the country or the region.
    static $block = array(
        'nice' => 1, 'mobile' => 1, 'reading' => 1, 'split' => 1, 'bath' => 1,
        'gap' => 1, 'deal' => 1, 'race' => 1, 'young' => 1, 'spring' => 1,
        'orange' => 1, 'victoria' => 1, 'richmond' => 1, 'hamilton' => 1,
        'kingston' => 1, 'georgetown' => 1, 'springfield' => 1, 'normal' => 1,
        'fair' => 1, 'best' => 1, 'long' => 1, 'green' => 1, 'white' => 1,
        'black' => 1, 'golden' => 1, 'man' => 1, 'split' => 1,
        'than' => 1, 'can' => 1, 'holiday' => 1, 'police' => 1,
        'asia' => 1, 'airport' => 1, 'federal' => 1, 'gary' => 1,
        'wedding' => 1,
    );
    static $part = array(
        'south' => 1, 'north' => 1, 'west' => 1, 'east' => 1, 'new' => 1,
        'san' => 1, 'los' => 1, 'las' => 1, 'port' => 1, 'fort' => 1,
        'lake' => 1, 'mount' => 1, 'saint' => 1, 'upper' => 1, 'lower' => 1,
        'great' => 1, 'central' => 1, 'city' => 1, 'el' => 1, 'la' => 1, 'de' => 1,
    );
    if (isset($block[$phrase])) {
        return true;
    }
    return strpos($phrase, ' ') === false && isset($part[$phrase]);
}

function gsa_no_always_place($phrase)
{
    // Named in passing often enough that a bare mention is the place.
    // Capitals used as stand-ins for a government are not in this list.
    static $map = array(
        'gaza' => 1, 'rafah' => 1, 'kyiv' => 1, 'kharkiv' => 1, 'odesa' => 1,
        'beirut' => 1, 'damascus' => 1, 'baghdad' => 1, 'aleppo' => 1,
        'kabul' => 1, 'khartoum' => 1, 'taipei' => 1,
    );
    return isset($map[$phrase]);
}

function gsa_no_alias_put(&$map, $fold, $cc, $allowShort = false)
{
    $len = strlen(str_replace(' ', '', $fold));
    if ($fold === '' || ($len < 4 && !$allowShort) || $len < 2) {
        return;
    }
    if (!isset($map[$fold])) {
        $map[$fold] = $cc;
        return;
    }
    if ($map[$fold] !== $cc) {
        $map[$fold] = '*';
    }
}

function gsa_no_gazetteer()
{
    static $gaz = null;
    if ($gaz !== null) {
        return $gaz;
    }
    $gaz = array('cities' => array(), 'countries' => array(), 'states' => array(), 'ccName' => array(), 'regionCue' => array());
    $centPath = __DIR__ . '/api/internet-centroids.json';
    $cityPath = __DIR__ . '/geo/world-cities.json';
    $cent = is_file($centPath) ? json_decode((string) file_get_contents($centPath), true) : null;
    $pack = is_file($cityPath) ? json_decode((string) file_get_contents($cityPath), true) : null;
    $aliases = array();
    $countries = is_array($cent['countries'] ?? null) ? $cent['countries'] : array();
    foreach ($countries as $cc => $row) {
        if (!is_array($row) || count($row) < 3) {
            continue;
        }
        $cc = strtoupper((string) $cc);
        $raw = (string) $row[2];
        $main = trim(preg_replace('/\s*\[.*\]\s*$/', '', $raw));
        $gaz['ccName'][$cc] = $main !== '' ? $main : $raw;
        $gaz['countries'][gsa_no_fold($main !== '' ? $main : $raw)] = array(
            'lat' => round((float) $row[0], 4),
            'lon' => round((float) $row[1], 4),
            'name' => $gaz['ccName'][$cc],
            'cc' => $cc,
        );
        gsa_no_alias_put($aliases, gsa_no_fold($main), $cc);
        if (preg_match('/\[(.*)\]/', $raw, $m)) {
            gsa_no_alias_put($aliases, gsa_no_fold($m[1]), $cc);
        }
    }
    foreach (array(
        'usa' => 'US', 'uae' => 'AE', 'drc' => 'CD', 'burma' => 'MM',
        'czechia' => 'CZ', 'ivory coast' => 'CI',
        'great britain' => 'GB', 'britain' => 'GB', 'russia' => 'RU',
        'south korea' => 'KR', 'north korea' => 'KP', 'falklands' => 'FK',
        'belgian' => 'BE', 'greek' => 'GR', 'french' => 'FR', 'german' => 'DE',
        'italian' => 'IT', 'spanish' => 'ES', 'russian' => 'RU', 'ukrainian' => 'UA',
        'israeli' => 'IL', 'chinese' => 'CN', 'japanese' => 'JP', 'turkish' => 'TR',
        'mexican' => 'MX', 'canadian' => 'CA', 'australian' => 'AU', 'brazilian' => 'BR',
        'egyptian' => 'EG', 'lebanese' => 'LB', 'palestinian' => 'PS', 'syrian' => 'SY',
        'iranian' => 'IR', 'iraqi' => 'IQ', 'afghan' => 'AF', 'somali' => 'SO',
        'sudanese' => 'SD', 'yemeni' => 'YE', 'libyan' => 'LY', 'indian' => 'IN',
        'pakistani' => 'PK', 'taiwanese' => 'TW', 'georgian' => 'GE', 'dutch' => 'NL',
        'polish' => 'PL', 'swedish' => 'SE', 'norwegian' => 'NO', 'finnish' => 'FI',
        'danish' => 'DK', 'portuguese' => 'PT', 'argentine' => 'AR', 'nigerian' => 'NG',
        'kenyan' => 'KE', 'ethiopian' => 'ET', 'moroccan' => 'MA', 'algerian' => 'DZ',
        'jordanian' => 'JO', 'emirati' => 'AE',
    ) as $fold => $cc) {
        if (isset($gaz['ccName'][$cc])) {
            gsa_no_alias_put($aliases, $fold, $cc, true);
        }
    }
    if (class_exists('Locale')) {
        $langs = array('es', 'pt', 'fr', 'ar', 'fa', 'tr', 'ru', 'uk', 'hi', 'bn', 'ur', 'ta', 'te', 'gu', 'mr', 'pa', 'ne', 'my', 'ps', 'si', 'ja', 'ko', 'th', 'vi', 'id', 'zh', 'sw', 'de');
        foreach (array_keys($gaz['ccName']) as $cc) {
            foreach ($langs as $lang) {
                $label = Locale::getDisplayRegion('-' . $cc, $lang);
                if (!is_string($label) || $label === '' || $label === $cc) {
                    continue;
                }
                gsa_no_alias_put($aliases, gsa_no_fold($label), $cc);
            }
        }
    }
    foreach ($aliases as $fold => $cc) {
        if ($cc === '*' || $fold === '' || isset($gaz['countries'][$fold])) {
            continue;
        }
        if (!isset($countries[$cc])) {
            continue;
        }
        $gaz['countries'][$fold] = array(
            'lat' => round((float) $countries[$cc][0], 4),
            'lon' => round((float) $countries[$cc][1], 4),
            'name' => $gaz['ccName'][$cc],
            'cc' => $cc,
        );
    }
    foreach ($aliases as $fold => $cc) {
        if ($cc === '*') {
            unset($gaz['countries'][$fold]);
        }
    }
    $states = is_array($cent['states'] ?? null) ? $cent['states'] : array();
    foreach ($states as $name => $row) {
        if (!is_array($row) || count($row) < 3) {
            continue;
        }
        $fold = gsa_no_fold($name);
        if ($fold === '' || isset($gaz['countries'][$fold])) {
            // "Georgia" is both a country and a US state. Neither bare name is pinned.
            unset($gaz['countries'][$fold]);
            continue;
        }
        $code = strtoupper((string) $row[2]);
        $gaz['states'][$fold] = array(
            'lat' => round((float) $row[0], 4),
            'lon' => round((float) $row[1], 4),
            'name' => (string) $name,
            'cc' => 'US',
            'region' => $code,
        );
        $gaz['regionCue'][$fold] = $code;
        $gaz['regionCue'][strtolower($code)] = $code;
    }
    $rows = is_array($pack['rows'] ?? null) ? $pack['rows'] : array();
    foreach ($rows as $row) {
        if (!is_array($row) || count($row) < 4) {
            continue;
        }
        $name = (string) $row[2];
        $fold = gsa_no_fold($name);
        if ($fold === '' || strlen(str_replace(' ', '', $fold)) < 3) {
            continue;
        }
        $region = (string) ($row[4] ?? '');
        $gaz['cities'][$fold][] = array(
            'lat' => round((float) $row[0], 4),
            'lon' => round((float) $row[1], 4),
            'name' => $name,
            'cc' => strtoupper((string) $row[3]),
            'region' => $region,
        );
        $regionFold = gsa_no_fold($region);
        if ($regionFold !== '' && !isset($gaz['regionCue'][$regionFold])) {
            $gaz['regionCue'][$regionFold] = $region;
        }
    }
    // Names the gazetteer does not spell the way headlines do.
    foreach (array('new york' => 'new york city', 'nyc' => 'new york city', 'kiev' => 'kyiv') as $from => $to) {
        if (isset($gaz['cities'][$to]) && !isset($gaz['cities'][$from])) {
            $gaz['cities'][$from] = $gaz['cities'][$to];
        }
    }
    // The gazetteer's only "Leamington" is in Ontario. The English town is stored
    // under its full name. Headlines say Leamington.
    if (isset($gaz['cities']['royal leamington spa'][0])) {
        $row = $gaz['cities']['royal leamington spa'][0];
        $row['name'] = 'Leamington';
        $gaz['cities']['leamington'][] = $row;
    }
    if (!empty($gaz['cities']['stafford'])) {
        foreach ($gaz['cities']['stafford'] as $row) {
            if ($row['cc'] === 'GB') {
                $row['name'] = 'Staffordshire';
                $gaz['cities']['staffordshire'] = array($row);
                break;
            }
        }
    }
    // Headlines in other scripts. The key is folded the same way as the text.
    foreach (array(
        '基辅' => 'kyiv', '基輔' => 'kyiv', 'киев' => 'kyiv', 'київ' => 'kyiv', 'كييف' => 'kyiv',
        '巴黎' => 'paris', 'باريس' => 'paris', '伦敦' => 'london', '倫敦' => 'london', 'لندن' => 'london',
        '莫斯科' => 'moscow', 'موسكو' => 'moscow', '北京' => 'beijing', 'بكين' => 'beijing',
        '东京' => 'tokyo', '東京' => 'tokyo', 'طوكيو' => 'tokyo',
        '华盛顿' => 'washington', '華盛頓' => 'washington', 'واشنطن' => 'washington',
        '加沙' => 'gaza', 'غزة' => 'gaza', 'رفح' => 'rafah',
        '纽约' => 'new york city', 'نيويورك' => 'new york city',
        '贝鲁特' => 'beirut', 'بيروت' => 'beirut', '大马士革' => 'damascus', 'دمشق' => 'damascus',
        '巴格达' => 'baghdad', 'بغداد' => 'baghdad', '德黑兰' => 'tehran', 'طهران' => 'tehran',
        '开罗' => 'cairo', 'القاهرة' => 'cairo', '喀布尔' => 'kabul', 'كابل' => 'kabul',
        '哈尔科夫' => 'kharkiv', 'харків' => 'kharkiv', '敖德萨' => 'odesa',
    ) as $script => $to) {
        $key = gsa_no_fold($script);
        if ($key !== '' && isset($gaz['cities'][$to]) && !isset($gaz['cities'][$key])) {
            $gaz['cities'][$key] = $gaz['cities'][$to];
        }
    }
    return $gaz;
}

function gsa_no_span_km($cands)
{
    $max = 0.0;
    $n = count($cands);
    for ($i = 0; $i < $n; $i++) {
        for ($j = $i + 1; $j < $n; $j++) {
            $cos = cos(deg2rad(($cands[$i]['lat'] + $cands[$j]['lat']) / 2));
            $dlat = $cands[$i]['lat'] - $cands[$j]['lat'];
            $dlon = ($cands[$i]['lon'] - $cands[$j]['lon']) * $cos;
            $km = sqrt($dlat * $dlat + $dlon * $dlon) * 111.2;
            if ($km > $max) {
                $max = $km;
            }
        }
    }
    return $max;
}

function gsa_no_merge_places($cands, $ccName)
{
    $n = count($cands);
    if ($n === 0) {
        return null;
    }
    $lat = 0.0;
    $lon = 0.0;
    foreach ($cands as $c) {
        $lat += $c['lat'];
        $lon += $c['lon'];
    }
    $lat = round($lat / $n, 4);
    $lon = round($lon / $n, 4);
    $ccs = array();
    foreach ($cands as $c) {
        $ccs[$c['cc']] = true;
    }
    $name = $cands[0]['name'];
    $cc = count($ccs) === 1 ? $cands[0]['cc'] : '';
    $region = count($ccs) === 1 ? $cands[0]['region'] : '';
    if (count($ccs) === 1) {
        $cc = $cands[0]['cc'];
        $country = $ccName[$cc] ?? '';
        if ($cands[0]['cc'] === 'US' && !empty($cands[0]['region'])) {
            $where = $name;
            if (strlen($cands[0]['region']) === 2) {
                $where = $name . ', ' . $cands[0]['region'];
            }
        } else {
            $where = $country !== '' && gsa_no_fold($country) !== gsa_no_fold($name) ? $name . ', ' . $country : $name;
        }
    } else {
        $where = $name;
    }
    return array('lat' => $lat, 'lon' => $lon, 'where' => $where, 'cc' => $cc, 'region' => $region);
}

function gsa_no_narrow_cities($phrase, $cands, $countryCues, $regionCues, $ccName)
{
    if (isset($countryCues) && is_array($cands)) {
        $sameCountry = array();
        foreach ($cands as $c) {
            if (isset($countryCues[$c['cc']])) {
                $sameCountry[] = $c;
            }
        }
        if ($sameCountry) {
            $cands = $sameCountry;
        } else {
            $sameRegion = array();
            foreach ($cands as $c) {
                if ($c['region'] !== '' && isset($regionCues[$c['region']])) {
                    $sameRegion[] = $c;
                }
            }
            if ($sameRegion) {
                $cands = $sameRegion;
            } elseif (gsa_no_city_block($phrase)) {
                return null;
            } else {
                $pref = gsa_no_prefer_place($phrase);
                if ($pref) {
                    $picked = array();
                    foreach ($cands as $c) {
                        if ($c['cc'] === $pref[0] && ($pref[1] === '' || $c['region'] === $pref[1])) {
                            $picked[] = $c;
                        }
                    }
                    if (count($picked) === 1) {
                        $cands = $picked;
                    } elseif (count($cands) > 1 && gsa_no_span_km($cands) > 40) {
                        return null;
                    }
                } elseif (count($cands) > 1 && gsa_no_span_km($cands) > 40) {
                    return null;
                }
            }
        }
    }
    if (count($cands) > 1) {
        $pref = gsa_no_prefer_place($phrase);
        if ($pref) {
            $picked = array();
            foreach ($cands as $c) {
                if ($c['cc'] === $pref[0] && ($pref[1] === '' || $c['region'] === $pref[1])) {
                    $picked[] = $c;
                }
            }
            if (count($picked) === 1) {
                $cands = $picked;
            }
        }
    }
    if (count($cands) > 1 && gsa_no_span_km($cands) > 40) {
        return null;
    }
    return gsa_no_merge_places($cands, $ccName);
}

// "Reform UK" stays a name. "across the US" and a leading "US" are the country.
function gsa_no_iso_bare($raw, $which)
{
    if (!preg_match_all('/\b(US|UK)\b(?!-)/', (string) $raw, $all, PREG_OFFSET_CAPTURE)) {
        return false;
    }
    foreach ($all[1] as $hit) {
        if ($hit[0] !== $which) {
            continue;
        }
        $before = substr((string) $raw, 0, $hit[1]);
        if (preg_match('/[A-Z][A-Za-z]+\s+$/', $before)) {
            continue;
        }
        return true;
    }
    return false;
}

function gsa_no_expand_iso($raw)
{
    $raw = (string) $raw;
    $out = preg_replace_callback(
        '/\b(US|UK)\b(?!-)/',
        function ($m) use ($raw) {
            $off = $m[0][1];
            $before = substr($raw, 0, $off);
            if (preg_match('/[A-Z][A-Za-z]+\s+$/', $before)) {
                return $m[0][0];
            }
            return $m[1][0] === 'US' ? 'United States' : 'United Kingdom';
        },
        $raw,
        -1,
        $count,
        PREG_OFFSET_CAPTURE
    );
    return is_string($out) ? $out : $raw;
}

// A blocked town counts only when its country or region sits next to the name.
function gsa_no_place_near($tokens, $n, $start, $end, $hit, $gaz)
{
    $cc = isset($hit['cc']) ? (string) $hit['cc'] : '';
    $region = isset($hit['region']) ? (string) $hit['region'] : '';
    $from = max(0, $start - 3);
    $to = min($n - 1, $end + 3);
    for ($idx = $from; $idx <= $to; $idx++) {
        if ($idx >= $start && $idx <= $end) {
            continue;
        }
        $tok = $tokens[$idx];
        if ($cc !== '' && isset($gaz['countries'][$tok]) && $gaz['countries'][$tok]['cc'] === $cc) {
            return true;
        }
        if ($region !== '' && isset($gaz['regionCue'][$tok]) && (string) $gaz['regionCue'][$tok] === $region) {
            return true;
        }
        if ($idx + 1 < $n && ($idx + 1 < $start || $idx > $end)) {
            $two = $tok . ' ' . $tokens[$idx + 1];
            if ($cc !== '' && isset($gaz['countries'][$two]) && $gaz['countries'][$two]['cc'] === $cc) {
                return true;
            }
        }
    }
    return false;
}

// Place named in the headline, else the snippet. Null when nothing resolves
// to one location. No pin is invented from the desk that carried the story.
function gsa_no_locate($headline, $snippet)
{
    $gaz = gsa_no_gazetteer();
    if (!$gaz['countries'] && !$gaz['cities']) {
        return null;
    }
    $best = null;
    $bestScore = -1;
    $texts = array(array($headline, true), array($snippet, false));
    $preps = array('in' => 1, 'at' => 1, 'near' => 1, 'off' => 1, 'outside' => 1, 'across' => 1, 'from' => 1, 'over' => 1, 'into' => 1, 'around' => 1, 'of' => 1);
    foreach ($texts as $pair) {
        $raw = (string) $pair[0];
        if ($raw === '') {
            continue;
        }
        $raw = preg_replace('/\bU\.S\.A\.?\b/i', 'United States', $raw);
        $raw = preg_replace('/\bU\.S\.?\b/i', 'United States', $raw);
        $raw = preg_replace('/\bU\.K\.?\b/i', 'United Kingdom', $raw);
        $raw = preg_replace('/\bU\.A\.E\.?\b/i', 'United Arab Emirates', $raw);
        // "UK-held" stays a modifier. "Reform UK" is a party, not the country.
        $raw = gsa_no_expand_iso($raw);
        $tokens = explode(' ', gsa_no_fold($raw));
        $tokens = array_values(array_filter($tokens, function ($t) {
            return $t !== '';
        }));
        $n = count($tokens);
        if ($n === 0) {
            continue;
        }
        $countryCues = array();
        $regionCues = array();
        $grams = array();
        for ($i = 0; $i < $n; $i++) {
            $phrase = '';
            $limit = min(6, $n - $i);
            for ($len = 1; $len <= $limit; $len++) {
                $phrase = $len === 1 ? $tokens[$i] : $phrase . ' ' . $tokens[$i + $len - 1];
                $grams[] = array($i, $i + $len - 1, $phrase, $len);
                if (isset($gaz['countries'][$phrase])) {
                    $countryCues[$gaz['countries'][$phrase]['cc']] = true;
                }
                if (isset($gaz['regionCue'][$phrase])) {
                    $regionCues[$gaz['regionCue'][$phrase]] = true;
                }
            }
        }
        // Uppercase US / UK in the original wording. The pronoun "us" does not count.
        if (gsa_no_iso_bare($pair[0], 'US') || preg_match('/\bU\.S\.A?\.?\b/', (string) $pair[0])) {
            $countryCues['US'] = true;
        }
        if (gsa_no_iso_bare($pair[0], 'UK') || preg_match('/\bU\.K\.?\b/', (string) $pair[0])) {
            $countryCues['GB'] = true;
        }
        $seenSpan = array();
        foreach ($grams as $g) {
            $phrase = $g[2];
            $key = $g[0] . ':' . $g[1];
            $hit = null;
            $kind = '';
            $next = $tokens[$g[1] + 1] ?? '';
            $prev = $g[0] > 0 ? $tokens[$g[0] - 1] : '';
            $forceState = isset($gaz['states'][$phrase]) && ($next === 'state' || $prev === 'upstate' || $prev === 'statewide');
            if (!$forceState && isset($gaz['cities'][$phrase])) {
                $cands = $gaz['cities'][$phrase];
                if (isset($gaz['countries'][$phrase])) {
                    $cc = $gaz['countries'][$phrase]['cc'];
                    $cands = array_values(array_filter($cands, function ($c) use ($cc) {
                        return $c['cc'] === $cc;
                    }));
                }
                if ($cands) {
                    $hit = gsa_no_narrow_cities($phrase, $cands, $countryCues, $regionCues, $gaz['ccName']);
                    $kind = 'city';
                }
                // "in Oregon" is the state. Oregon, Ohio is the town only when Ohio is named.
                // "Washington" stays the city. Callers say "Washington state" for the state.
                if ($hit && $phrase !== 'washington' && isset($gaz['states'][$phrase])) {
                    $code = (string) $gaz['states'][$phrase]['region'];
                    $home = false;
                    $cued = false;
                    foreach ($gaz['cities'][$phrase] as $c) {
                        if ((string) $c['region'] === $code) {
                            $home = true;
                        }
                        if ($c['region'] !== '' && isset($regionCues[$c['region']])) {
                            $cued = true;
                        }
                    }
                    if (!$home && !$cued) {
                        $hit = null;
                        $kind = '';
                    }
                }
            }
            if (!$hit && isset($gaz['states'][$phrase]) && !isset($gaz['countries'][$phrase])) {
                $hit = $gaz['states'][$phrase];
                $kind = 'state';
            }
            if (!$hit && isset($gaz['countries'][$phrase]) && !$forceState) {
                $hit = $gaz['countries'][$phrase];
                $kind = 'country';
            }
            if ($forceState && isset($gaz['states'][$phrase])) {
                $hit = $gaz['states'][$phrase];
                $hit['where'] = isset($gaz['cities'][$phrase]) ? $hit['name'] . ' state' : $hit['name'];
                $kind = 'state';
            }
            if (!$hit || isset($seenSpan[$key])) {
                continue;
            }
            // A preposition counts only when it sits on the place, or on
            // "the" / a compass word in front of it. "in more than" does not.
            $prep = false;
            $skipWord = array(
                'the' => 1, 'a' => 1, 'an' => 1, 'east' => 1, 'west' => 1,
                'north' => 1, 'south' => 1, 'central' => 1, 'downtown' => 1,
                'greater' => 1, 'upper' => 1, 'lower' => 1, 'southern' => 1,
                'northern' => 1, 'eastern' => 1, 'western' => 1,
            );
            if ($g[0] > 0) {
                $pidx = $g[0] - 1;
                if (isset($skipWord[$tokens[$pidx]]) && $pidx > 0) {
                    $pidx--;
                }
                if (isset($preps[$tokens[$pidx]])) {
                    $prep = true;
                }
            }
            if ($kind === 'city') {
                // "east London" is London unless the other East London's country is named.
                if (preg_match('/^(north|south|east|west|central) (.+)$/', $phrase, $mm)
                    && isset($gaz['cities'][$mm[2]])
                    && (empty($hit['cc']) || !isset($countryCues[$hit['cc']]))
                ) {
                    continue;
                }
                // "Asia Cup" and "Peak District" are not the town that shares the first word.
                $stopNext = array(
                    'cup' => 1, 'district' => 1, 'hills' => 1, 'hill' => 1,
                    'county' => 1, 'province' => 1, 'season' => 1,
                    'university' => 1, 'college' => 1,
                );
                if ($next !== '' && isset($stopNext[$next]) && !isset($gaz['cities'][$phrase . ' ' . $next])) {
                    continue;
                }
                $selfRegion = isset($hit['region']) && gsa_no_fold((string) $hit['region']) === $phrase;
                $cued = (isset($hit['cc']) && $hit['cc'] !== '' && isset($countryCues[$hit['cc']]))
                    || (!$selfRegion && isset($hit['region']) && $hit['region'] !== '' && isset($regionCues[$hit['region']]))
                    || ($selfRegion && count($gaz['cities'][$phrase]) > 1);
                if (gsa_no_city_block($phrase)) {
                    if (!gsa_no_place_near($tokens, $n, $g[0], $g[1], $hit, $gaz)) {
                        continue;
                    }
                } else {
                    $dateline = $pair[1] && $g[0] === 0;
                    $multi = strpos($phrase, ' ') !== false;
                    $bare = $pair[1] && !$multi && strlen($phrase) >= 6 && count($gaz['cities'][$phrase]) === 1;
                    $always = gsa_no_always_place($phrase);
                    if (!$always && isset($gaz['cities'][$phrase][0]['name'])) {
                        $always = gsa_no_always_place(gsa_no_fold($gaz['cities'][$phrase][0]['name']));
                    }
                    if (!$cued && !$prep && !$dateline && !$multi && !$always && !$bare) {
                        continue;
                    }
                }
            }
            $seenSpan[$key] = true;
            $score = $g[3] * 10;
            if ($kind === 'city') {
                $score += 100;
            } elseif ($kind === 'state') {
                $score += 70;
            } else {
                $score += 10;
            }
            if ($prep) {
                $score += 12;
            }
            if ($pair[1]) {
                $score += 15;
            }
            // "Argentina's bid" names the actor. A later place can outrank it.
            if ($next === 's') {
                $score -= 20;
            }
            $score -= $g[0] * 0.01;
            if ($score > $bestScore) {
                $bestScore = $score;
                $where = (string) ($hit['where'] ?? $hit['name'] ?? '');
                $best = array(
                    'lat' => (float) $hit['lat'],
                    'lon' => (float) $hit['lon'],
                    'where' => gsa_no_txt($where, 90),
                );
            }
        }
    }
    if (!$best || $best['where'] === '' || ($best['lat'] == 0.0 && $best['lon'] == 0.0)) {
        return null;
    }
    return $best;
}

function gsa_no_feed_point($node)
{
    $lat = null;
    $lon = null;
    foreach ($node->childNodes as $child) {
        if ($child->nodeType !== XML_ELEMENT_NODE) {
            continue;
        }
        $local = strtolower($child->localName);
        $text = trim($child->textContent);
        if ($local === 'point' && preg_match('/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/', $text, $m)) {
            $lat = (float) $m[1];
            $lon = (float) $m[2];
        } elseif ($local === 'lat' || $local === 'latitude') {
            if (is_numeric($text)) {
                $lat = (float) $text;
            }
        } elseif ($local === 'long' || $local === 'lng' || $local === 'lon' || $local === 'longitude') {
            if (is_numeric($text)) {
                $lon = (float) $text;
            }
        }
    }
    if ($lat === null || $lon === null || abs($lat) > 90 || abs($lon) > 180 || ($lat == 0.0 && $lon == 0.0)) {
        return null;
    }
    return array(round($lat, 4), round($lon, 4));
}

function gsa_no_quake_where($title)
{
    $title = trim((string) $title);
    if (preg_match('/^M\s*[0-9]+(?:\.[0-9]+)?\s*[\x{2013}\x{2014}-]\s*(.+)$/u', $title, $m)) {
        return gsa_no_txt($m[1], 90);
    }
    return '';
}

function gsa_no_field($node, $names)
{
    $found = array();
    foreach ($node->childNodes as $child) {
        if ($child->nodeType !== XML_ELEMENT_NODE) {
            continue;
        }
        $local = strtolower($child->localName);
        if (!isset($found[$local]) && trim($child->textContent) !== '') {
            $found[$local] = $child->textContent;
        }
    }
    foreach ($names as $name) {
        if (isset($found[$name])) {
            return $found[$name];
        }
    }
    return '';
}

function gsa_no_is_feed($body)
{
    $head = strtolower(ltrim(substr((string) $body, 0, 800)));
    return strpos($head, '<rss') !== false
        || strpos($head, '<feed') !== false
        || strpos($head, '<rdf') !== false;
}

function gsa_no_clean_item($feedKey, $sourceName, $title, $desc, $when)
{
    $headline = gsa_no_txt($title, 180);
    if ($headline === '') {
        return null;
    }
    $snippet = gsa_no_txt($desc, 320);
    if ($snippet === $headline) {
        $snippet = '';
    }
    $published = gsa_no_time($when);
    return array(
        'id' => substr(hash('sha1', $feedKey . "\n" . $headline . "\n" . $published), 0, 16),
        'headline' => $headline,
        'snippet' => $snippet,
        'source' => gsa_no_txt($sourceName, 60),
        'published' => $published,
        'feed' => $feedKey,
    );
}

function gsa_no_parse_feed($xml, $feedKey, $sourceName)
{
    $dom = new DOMDocument();
    $prev = libxml_use_internal_errors(true);
    $loaded = $dom->loadXML($xml, LIBXML_NONET | LIBXML_COMPACT | LIBXML_NOERROR | LIBXML_NOWARNING);
    libxml_clear_errors();
    libxml_use_internal_errors($prev);
    if (!$loaded) {
        return null;
    }
    $nodes = array();
    foreach (array('item', 'entry') as $tag) {
        foreach ($dom->getElementsByTagName($tag) as $node) {
            $nodes[] = $node;
        }
        if ($nodes) {
            break;
        }
    }
    $items = array();
    foreach ($nodes as $node) {
        $item = gsa_no_clean_item(
            $feedKey,
            $sourceName,
            gsa_no_field($node, array('title')),
            gsa_no_field($node, array('description', 'summary', 'content', 'encoded')),
            gsa_no_field($node, array('pubdate', 'published', 'updated', 'date'))
        );
        if ($item) {
            $point = gsa_no_feed_point($node);
            if ($point) {
                $item['lat'] = $point[0];
                $item['lon'] = $point[1];
                $where = gsa_no_quake_where($item['headline']);
                if ($where !== '') {
                    $item['where'] = $where;
                }
            }
            $items[] = $item;
        }
    }
    usort($items, function ($a, $b) {
        return strcmp($b['published'], $a['published']);
    });
    return array_slice($items, 0, GSA_NO_FEED_CAP);
}

function gsa_no_resolve($base, $loc)
{
    $loc = trim((string) $loc);
    if ($loc === '') {
        return '';
    }
    if (preg_match('#^https?://#i', $loc)) {
        return $loc;
    }
    $p = parse_url($base);
    if (!$p || empty($p['host']) || empty($p['scheme'])) {
        return '';
    }
    $port = isset($p['port']) ? ':' . $p['port'] : '';
    $origin = $p['scheme'] . '://' . $p['host'] . $port;
    if (isset($loc[0]) && $loc[0] === '/') {
        return $origin . $loc;
    }
    $path = $p['path'] ?? '/';
    $dir = preg_replace('#/[^/]*$#', '/', $path);
    return $origin . $dir . $loc;
}

function gsa_no_http_wave($jobs, $maxBytes)
{
    $mh = curl_multi_init();
    $handles = array();
    $bufs = array();
    $locs = array();
    foreach ($jobs as $key => $url) {
        $bufs[$key] = '';
        $locs[$key] = '';
        if (!gsa_no_url_ok($url) || !function_exists('curl_init')) {
            $handles[$key] = null;
            continue;
        }
        $ch = curl_init($url);
        $k = $key;
        $httpsOnly = stripos($url, 'https://') === 0;
        curl_setopt_array($ch, array(
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 22,
            CURLOPT_ENCODING => '',
            CURLOPT_PROTOCOLS => $httpsOnly ? CURLPROTO_HTTPS : (CURLPROTO_HTTPS | CURLPROTO_HTTP),
            CURLOPT_HTTPHEADER => array(
                'Accept: application/rss+xml, application/atom+xml, application/xml, text/xml, text/plain;q=0.4',
                'User-Agent: GlobalStatusApp/1.0 (globalstatus.app; news osint cache)',
            ),
        ));
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $data) use (&$bufs, $k, $maxBytes) {
            if (strlen($bufs[$k]) + strlen($data) > $maxBytes) {
                return 0;
            }
            $bufs[$k] .= $data;
            return strlen($data);
        });
        curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $header) use (&$locs, $k) {
            if (stripos($header, 'Location:') === 0) {
                $locs[$k] = trim(substr($header, 9));
            }
            return strlen($header);
        });
        curl_multi_add_handle($mh, $ch);
        $handles[$key] = $ch;
    }
    $running = null;
    do {
        $status = curl_multi_exec($mh, $running);
        if ($running) {
            if (curl_multi_select($mh, 1.0) === -1) {
                usleep(10000);
            }
        }
    } while ($running && $status === CURLM_OK);
    $out = array();
    foreach ($jobs as $key => $url) {
        $ch = $handles[$key];
        if (!$ch) {
            $out[$key] = array('ok' => false, 'code' => 0, 'body' => '', 'url' => $url, 'location' => '', 'error' => 'Host not allowed');
            continue;
        }
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        $body = $bufs[$key];
        $loc = $locs[$key] !== '' ? $locs[$key] : (string) curl_getinfo($ch, CURLINFO_REDIRECT_URL);
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
        if ($code >= 300 && $code < 400) {
            $out[$key] = array('ok' => false, 'code' => $code, 'body' => '', 'url' => $url, 'location' => $loc, 'error' => 'Redirect');
            continue;
        }
        $tooBig = strlen($body) >= $maxBytes;
        $feedOk = ($code === 200 || $code === 202) && !$tooBig && $err === '' && gsa_no_is_feed($body);
        $error = '';
        if (!$feedOk) {
            if ($tooBig) {
                $error = 'Too large';
            } elseif ($err !== '') {
                $error = 'No answer';
            } elseif ($code === 200 || $code === 202) {
                $error = 'Not a feed document';
            } else {
                $error = 'HTTP ' . $code;
            }
        }
        $out[$key] = array(
            'ok' => $feedOk,
            'code' => $code,
            'body' => $feedOk ? $body : '',
            'url' => $url,
            'location' => $loc,
            'error' => $error,
        );
    }
    curl_multi_close($mh);
    return $out;
}

function gsa_no_http_many($jobs, $maxBytes)
{
    $out = array();
    for ($hop = 0; $hop < 3 && $jobs; $hop++) {
        $wave = gsa_no_http_wave($jobs, $maxBytes);
        $jobs = array();
        foreach ($wave as $key => $r) {
            $code = (int) $r['code'];
            if ($code >= 300 && $code < 400 && $hop < 2) {
                $next = gsa_no_resolve($r['url'], $r['location']);
                if ($next !== '' && $next !== $r['url'] && gsa_no_url_ok($next)) {
                    $jobs[$key] = $next;
                    continue;
                }
                $r['error'] = 'Redirect not allowed';
                $r['body'] = '';
                $out[$key] = $r;
                continue;
            }
            $out[$key] = $r;
        }
    }
    foreach ($jobs as $key => $url) {
        if (!isset($out[$key])) {
            $out[$key] = array('ok' => false, 'code' => 0, 'body' => '', 'url' => $url, 'location' => '', 'error' => 'Too many redirects');
        }
    }
    return $out;
}

function gsa_no_feed_fresh($cached)
{
    if (!is_array($cached)) {
        return false;
    }
    if (!empty($cached['at']) && time() - (int) $cached['at'] < GSA_NO_TTL && empty($cached['error'])) {
        return true;
    }
    // A hard failure waits out the backoff even when the list is empty,
    // so a blocked host is not fetched on every page view.
    if (!empty($cached['failAt']) && time() - (int) $cached['failAt'] < GSA_NO_FAIL_BACKOFF) {
        return true;
    }
    return false;
}

function gsa_no_store_feed($key, $payload)
{
    gsa_atomic_write(gsa_no_file('feed-' . $key), json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

function gsa_no_ensure_feeds($keys, $force = false)
{
    $feeds = gsa_no_feeds();
    $need = array();
    foreach ($keys as $key) {
        if (!isset($feeds[$key])) {
            continue;
        }
        if ($force || !gsa_no_feed_fresh(gsa_no_read('feed-' . $key))) {
            $need[$key] = $feeds[$key]['url'];
        }
    }
    if (!$need) {
        return;
    }
    $lockPath = gsa_no_file('refresh') . '.lock';
    $lock = @fopen($lockPath, 'c');
    if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
        $have = false;
        foreach (array_keys($need) as $key) {
            $cached = gsa_no_read('feed-' . $key);
            if (!empty($cached['items'])) {
                $have = true;
                break;
            }
        }
        if ($have) {
            fclose($lock);
            return;
        }
        flock($lock, LOCK_EX);
    }
    $again = array();
    foreach ($need as $key => $url) {
        if ($force || !gsa_no_feed_fresh(gsa_no_read('feed-' . $key))) {
            $again[$key] = $url;
        }
    }
    if ($again) {
        $got = gsa_no_http_many($again, 2000000);
        foreach ($got as $key => $r) {
            $cached = gsa_no_read('feed-' . $key);
            $items = array();
            $error = '';
            if (!empty($r['ok'])) {
                $items = gsa_no_parse_feed($r['body'], $key, $feeds[$key]['name']);
                // A real feed with no entries is a successful empty list.
                // Null means the body did not parse.
                if ($items === null) {
                    $error = 'Not a feed document';
                }
            } else {
                $error = gsa_no_txt($r['error'] ?? 'No answer', 40);
                if ($error === '') {
                    $error = 'No answer';
                }
            }
            if ($error !== '') {
                $payload = is_array($cached) ? $cached : array('at' => 0, 'items' => array());
                $payload['error'] = $error;
                $payload['failAt'] = time();
                if (!isset($payload['items']) || !is_array($payload['items'])) {
                    $payload['items'] = array();
                }
            } else {
                $payload = array('at' => time(), 'items' => $items);
            }
            gsa_no_store_feed($key, $payload);
        }
    }
    if ($lock) {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

// Periodic check of the catalog. The */5 aircraft job calls this.
// Fresh feeds are left alone. Stale ones are fetched in small waves.
// Returns counts only. Feed addresses stay in the catalog.
function gsa_no_feeds_refresh($force = false)
{
    if (PHP_SAPI === 'cli') {
        @set_time_limit(240);
    }
    $feeds = gsa_no_feeds();
    $need = array();
    foreach ($feeds as $key => $feed) {
        if ($force || !gsa_no_feed_fresh(gsa_no_read('feed-' . $key))) {
            $need[] = $key;
        }
    }
    $total = count($feeds);
    if (!$need) {
        return array(
            'ok' => true,
            'skipped' => true,
            'feeds' => $total,
            'checked' => 0,
            'refreshed' => 0,
            'failed' => 0,
        );
    }
    $started = time();
    $wave = GSA_NO_CHECK_WAVE > 0 ? GSA_NO_CHECK_WAVE : 12;
    foreach (array_chunk($need, $wave) as $chunk) {
        gsa_no_ensure_feeds($chunk, (bool) $force);
    }
    $refreshed = 0;
    $failed = 0;
    foreach ($need as $key) {
        $cached = gsa_no_read('feed-' . $key);
        if (!is_array($cached)) {
            $failed++;
            continue;
        }
        $at = (int) ($cached['at'] ?? 0);
        $failAt = (int) ($cached['failAt'] ?? 0);
        if ($at >= $started && empty($cached['error'])) {
            $refreshed++;
        } elseif ($failAt >= $started) {
            $failed++;
        }
    }
    if ($refreshed === 0 && $failed === 0) {
        $still = 0;
        foreach ($need as $key) {
            if (!gsa_no_feed_fresh(gsa_no_read('feed-' . $key))) {
                $still++;
            }
        }
        if ($still === 0) {
            return array(
                'ok' => true,
                'skipped' => true,
                'feeds' => $total,
                'checked' => 0,
                'refreshed' => 0,
                'failed' => 0,
            );
        }
        return array(
            'ok' => true,
            'busy' => true,
            'feeds' => $total,
            'checked' => count($need),
            'refreshed' => 0,
            'failed' => 0,
        );
    }
    return array(
        'ok' => $refreshed > 0 || $failed < count($need),
        'feeds' => $total,
        'checked' => count($need),
        'refreshed' => $refreshed,
        'failed' => $failed,
    );
}

function gsa_no_layer_items($layer)
{
    $feeds = gsa_no_feeds();
    $keys = array();
    foreach ($feeds as $key => $feed) {
        if (in_array($layer, $feed['layers'], true)) {
            $keys[] = $key;
        }
    }
    gsa_no_ensure_feeds($keys);
    $items = array();
    $sources = array();
    $seen = array();
    foreach ($keys as $key) {
        $cached = gsa_no_read('feed-' . $key);
        $rows = is_array($cached) && isset($cached['items']) && is_array($cached['items']) ? $cached['items'] : array();
        $n = 0;
        foreach ($rows as $row) {
            if (!is_array($row) || empty($row['id']) || isset($seen[$row['id']])) {
                continue;
            }
            $seen[$row['id']] = true;
            $entry = array(
                'id' => $row['id'],
                'headline' => $row['headline'] ?? '',
                'snippet' => $row['snippet'] ?? '',
                'source' => $row['source'] ?? $feeds[$key]['name'],
                'published' => $row['published'] ?? '',
                'layer' => $layer,
                'feed' => $key,
            );
            $placed = null;
            if (isset($row['lat'], $row['lon']) && is_numeric($row['lat']) && is_numeric($row['lon'])) {
                $placed = array(
                    'lat' => round((float) $row['lat'], 4),
                    'lon' => round((float) $row['lon'], 4),
                    'where' => (string) ($row['where'] ?? ''),
                );
            } else {
                $placed = gsa_no_locate($entry['headline'], $entry['snippet']);
            }
            if ($placed && !($placed['lat'] == 0.0 && $placed['lon'] == 0.0)) {
                $entry['lat'] = $placed['lat'];
                $entry['lon'] = $placed['lon'];
                $where = gsa_no_quake_where($entry['headline']);
                if ($where === '') {
                    $where = gsa_no_txt((string) ($placed['where'] ?? ''), 90);
                }
                if ($where !== '') {
                    $entry['where'] = $where;
                }
            }
            $items[] = $entry;
            $n++;
        }
        $sources[] = array(
            'key' => $key,
            'name' => $feeds[$key]['name'],
            'count' => $n,
            'at' => (int) ($cached['at'] ?? 0),
            'error' => !empty($cached['error']) ? 'stale' : null,
        );
    }
    usort($items, function ($a, $b) {
        return strcmp($b['published'], $a['published']);
    });
    $items = array_slice($items, 0, GSA_NO_LAYER_CAP);
    return array('layer' => $layer, 'sources' => $sources, 'items' => $items, 'count' => count($items));
}

// ---------------------------------------------------------------- GDELT
// Events 2.0 export columns (0-based). Each geo block includes an ADM2 field,
// so the table is 61 columns. 28 root, 31 mentions, 52 place, 56 lat, 57 lon,
// 59 date added. The article address in the last column is never stored.

function gsa_no_cameo($root)
{
    $map = array(
        '13' => 'Threat',
        '14' => 'Protest',
        '17' => 'Coercion',
        '18' => 'Assault',
        '19' => 'Fight',
    );
    $root = substr(trim((string) $root), 0, 2);
    return $map[$root] ?? '';
}

function gsa_no_latest_stamp($body)
{
    if (preg_match('#https?://data\.gdeltproject\.org/gdeltv2/(\d{14})\.export\.CSV\.zip#', (string) $body, $m)) {
        return $m[1];
    }
    return '';
}

function gsa_no_slots($latest)
{
    $dt = DateTimeImmutable::createFromFormat('!YmdHis', $latest, new DateTimeZone('UTC'));
    if (!$dt) {
        return array();
    }
    $out = array();
    for ($i = 0; $i < 96; $i++) {
        $out[] = $dt->format('YmdHis');
        $dt = $dt->modify('-15 minutes');
    }
    return $out;
}

function gsa_no_download($url, $dest, $maxBytes)
{
    $current = $url;
    for ($hop = 0; $hop < 3; $hop++) {
        if (!gsa_no_url_ok($current)) {
            return 'Host not allowed';
        }
        $fh = @fopen($dest, 'wb');
        if (!$fh) {
            return 'No space';
        }
        $size = 0;
        $loc = '';
        $ch = curl_init($current);
        curl_setopt_array($ch, array(
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 28,
            CURLOPT_FILE => $fh,
            CURLOPT_ENCODING => '',
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_HTTPHEADER => array(
                'Accept: application/zip, application/octet-stream',
                'User-Agent: GlobalStatusApp/1.0 (globalstatus.app; news osint cache)',
            ),
        ));
        curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $header) use (&$loc) {
            if (stripos($header, 'Location:') === 0) {
                $loc = trim(substr($header, 9));
            }
            return strlen($header);
        });
        curl_setopt($ch, CURLOPT_NOPROGRESS, false);
        curl_setopt($ch, CURLOPT_PROGRESSFUNCTION, function ($ch, $total, $now) use (&$size, $maxBytes) {
            $size = (int) $now;
            return $now > $maxBytes ? 1 : 0;
        });
        curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        fclose($fh);
        if ($code >= 300 && $code < 400 && $hop < 2) {
            @unlink($dest);
            $next = gsa_no_resolve($current, $loc);
            if ($next === '' || !gsa_no_url_ok($next)) {
                return 'Redirect not allowed';
            }
            $current = $next;
            continue;
        }
        clearstatcache(true, $dest);
        $bytes = is_file($dest) ? filesize($dest) : 0;
        if ($code === 200 && $bytes > 128 && $bytes <= $maxBytes && $err === '') {
            return '';
        }
        @unlink($dest);
        if ($bytes > $maxBytes) {
            return 'Too large';
        }
        return $err !== '' ? 'No answer' : ('HTTP ' . $code);
    }
    @unlink($dest);
    return 'Too many redirects';
}

function gsa_no_title_case($s)
{
    $s = gsa_no_txt($s, 90);
    if ($s === '') {
        return '';
    }
    if (function_exists('mb_convert_case')) {
        return mb_convert_case(mb_strtolower($s, 'UTF-8'), MB_CASE_TITLE, 'UTF-8');
    }
    return ucwords(strtolower($s));
}

function gsa_no_parse_export($path, $cutIso)
{
    if (!class_exists('ZipArchive')) {
        throw new RuntimeException('Export archive support is missing');
    }
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) {
        throw new RuntimeException('Export did not open');
    }
    $name = '';
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $n = $zip->getNameIndex($i);
        if (preg_match('/\.csv$/i', (string) $n)) {
            $name = $n;
            break;
        }
    }
    if ($name === '') {
        $zip->close();
        throw new RuntimeException('Export had no table');
    }
    $fp = $zip->getStream($name);
    if (!$fp) {
        $zip->close();
        throw new RuntimeException('Export had no table');
    }
    $out = array();
    $rows = 0;
    while (($line = fgets($fp)) !== false) {
        $rows++;
        if ($rows > 250000) {
            break;
        }
        $cols = explode("\t", rtrim($line, "\r\n"));
        if (count($cols) < 60) {
            continue;
        }
        unset($cols[60]);
        $label = gsa_no_cameo($cols[28] ?? '');
        if ($label === '') {
            continue;
        }
        $mentions = (int) ($cols[31] ?? 0);
        if ($mentions < GSA_NO_GDELT_MENTIONS) {
            continue;
        }
        $lat = is_numeric($cols[56] ?? null) ? round((float) $cols[56], 4) : null;
        $lon = is_numeric($cols[57] ?? null) ? round((float) $cols[57], 4) : null;
        if ($lat === null || $lon === null || abs($lat) > 90 || abs($lon) > 180 || ($lat == 0.0 && $lon == 0.0)) {
            continue;
        }
        $stamp = trim((string) ($cols[59] ?? ''));
        if (!preg_match('/^\d{14}$/', $stamp)) {
            continue;
        }
        $dt = DateTimeImmutable::createFromFormat('!YmdHis', $stamp, new DateTimeZone('UTC'));
        if (!$dt) {
            continue;
        }
        $iso = $dt->format('Y-m-d\TH:i:s\Z');
        if ($iso < $cutIso) {
            continue;
        }
        $place = gsa_no_title_case($cols[52] ?? '');
        $a1 = gsa_no_title_case($cols[6] ?? '');
        $a2 = gsa_no_title_case($cols[16] ?? '');
        $who = $a1 !== '' && $a2 !== '' ? $a1 . ' and ' . $a2 : ($a1 !== '' ? $a1 : $a2);
        $snippet = trim($who . ($who !== '' ? ' · ' : '') . $mentions . ' mentions');
        $idRaw = preg_replace('/\D/', '', (string) ($cols[0] ?? ''));
        if ($idRaw === '') {
            continue;
        }
        $headline = $label . ($place !== '' ? ' · ' . $place : '');
        $out[] = array(
            'id' => 'e' . $idRaw,
            'headline' => gsa_no_txt($headline, 160),
            'snippet' => gsa_no_txt($snippet, 220),
            'source' => 'GDELT',
            'published' => $iso,
            'lat' => $lat,
            'lon' => $lon,
            'mentions' => $mentions,
        );
    }
    fclose($fp);
    $zip->close();
    return $out;
}

function gsa_no_gdelt_public($event)
{
    return array(
        'id' => $event['id'],
        'headline' => $event['headline'],
        'snippet' => $event['snippet'],
        'source' => 'GDELT',
        'published' => $event['published'],
        'lat' => $event['lat'],
        'lon' => $event['lon'],
    );
}

function gsa_no_gdelt_trim($events)
{
    $cut = gmdate('Y-m-d\TH:i:s\Z', time() - 86400);
    $by = array();
    foreach ($events as $event) {
        if (!is_array($event) || empty($event['id']) || ($event['published'] ?? '') < $cut) {
            continue;
        }
        $id = $event['id'];
        if (!isset($by[$id]) || (int) ($event['mentions'] ?? 0) > (int) ($by[$id]['mentions'] ?? 0)) {
            $by[$id] = $event;
        }
    }
    $list = array_values($by);
    usort($list, function ($a, $b) {
        $m = (int) ($b['mentions'] ?? 0) - (int) ($a['mentions'] ?? 0);
        if ($m !== 0) {
            return $m;
        }
        return strcmp($b['published'], $a['published']);
    });
    return array_slice($list, 0, GSA_NO_GDELT_CAP);
}

function gsa_no_gdelt_refresh($force = false)
{
    $cached = gsa_no_read('gdelt');
    if (!$force && is_array($cached) && gsa_no_feed_fresh($cached)) {
        return $cached;
    }
    $lock = @fopen(gsa_no_file('gdelt') . '.lock', 'c');
    if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
        if (is_array($cached) && !empty($cached['events'])) {
            fclose($lock);
            return $cached;
        }
        flock($lock, LOCK_EX);
        $cached = gsa_no_read('gdelt');
        if (is_array($cached) && gsa_no_feed_fresh($cached)) {
            flock($lock, LOCK_UN);
            fclose($lock);
            return $cached;
        }
    }
    $events = gsa_no_gdelt_trim(is_array($cached) && isset($cached['events']) ? $cached['events'] : array());
    $seen = is_array($cached) && isset($cached['files']) && is_array($cached['files']) ? $cached['files'] : array();
    $error = '';
    try {
        $body = gsa_no_text('http://data.gdeltproject.org/gdeltv2/lastupdate.txt');
        $latest = gsa_no_latest_stamp($body);
        if ($latest === '') {
            throw new RuntimeException('Event list did not answer');
        }
        $slots = gsa_no_slots($latest);
        $newestSeen = $seen ? max(array_keys($seen)) : '';
        $todo = array();
        foreach ($slots as $stamp) {
            if (isset($seen[$stamp])) {
                continue;
            }
            if (count($events) >= GSA_NO_GDELT_CAP && $newestSeen !== '' && strcmp($stamp, $newestSeen) <= 0) {
                continue;
            }
            $todo[] = $stamp;
            if (count($todo) >= GSA_NO_GDELT_BATCH) {
                break;
            }
        }
        $started = time();
        foreach ($todo as $stamp) {
            if (time() - $started > 75) {
                break;
            }
            $url = 'http://data.gdeltproject.org/gdeltv2/' . $stamp . '.export.CSV.zip';
            if (!gsa_no_url_ok($url)) {
                continue;
            }
            $dest = sys_get_temp_dir() . '/gsa-no-' . $stamp . '-' . getmypid() . '.zip';
            $fail = gsa_no_download($url, $dest, 40000000);
            if ($fail !== '') {
                @unlink($dest);
                // A missing 15-minute slot is normal. Remember it and move on.
                if ($fail === 'HTTP 404') {
                    $seen[$stamp] = 1;
                    continue;
                }
                $error = $fail;
                continue;
            }
            try {
                $cut = gmdate('Y-m-d\TH:i:s\Z', time() - 86400);
                $parsed = gsa_no_parse_export($dest, $cut);
                $events = gsa_no_gdelt_trim(array_merge($events, $parsed));
                $seen[$stamp] = 1;
            } catch (Throwable $e) {
                $error = gsa_no_txt($e->getMessage(), 40);
            }
            @unlink($dest);
        }
        // Drop file ids that have aged out of the 24 hour window.
        $keep = array_flip($slots);
        foreach (array_keys($seen) as $stamp) {
            if (!isset($keep[$stamp])) {
                unset($seen[$stamp]);
            }
        }
    } catch (Throwable $e) {
        $error = gsa_no_txt($e->getMessage(), 40);
    }
    if ($error !== '' && !$events && is_array($cached)) {
        $payload = $cached;
        $payload['error'] = $error;
        $payload['failAt'] = time();
    } else {
        $payload = array(
            'at' => time(),
            'files' => $seen,
            'events' => $events,
        );
        if ($error !== '') {
            $payload['error'] = $error;
            $payload['failAt'] = time();
        }
    }
    gsa_atomic_write(gsa_no_file('gdelt'), json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    if ($lock) {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    return $payload;
}

function gsa_no_text($url, $hop = 0)
{
    if ($hop > 2 || !gsa_no_url_ok($url)) {
        return '';
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        CURLOPT_HTTPHEADER => array(
            'Accept: text/plain',
            'User-Agent: GlobalStatusApp/1.0 (globalstatus.app; news osint cache)',
        ),
    ));
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $loc = (string) curl_getinfo($ch, CURLINFO_REDIRECT_URL);
    curl_close($ch);
    if ($code >= 300 && $code < 400) {
        $next = gsa_no_resolve($url, $loc);
        if ($next !== '' && $next !== $url && gsa_no_url_ok($next)) {
            return gsa_no_text($next, $hop + 1);
        }
        return '';
    }
    if ($code !== 200 || !is_string($body)) {
        return '';
    }
    return strlen($body) > 200000 ? '' : $body;
}

function gsa_no_gdelt_route()
{
    @set_time_limit(120);
    @ignore_user_abort(true);
    $cached = gsa_no_gdelt_refresh(false);
    $events = array();
    foreach (gsa_no_gdelt_trim($cached['events'] ?? array()) as $event) {
        $events[] = gsa_no_gdelt_public($event);
    }
    $out = array(
        'layer' => 'gdelt',
        'sources' => array(array(
            'key' => 'gdelt',
            'name' => 'GDELT',
            'count' => count($events),
            'at' => (int) ($cached['at'] ?? 0),
            'error' => !empty($cached['error']) ? 'stale' : null,
        )),
        'items' => $events,
        'count' => count($events),
    );
    gsa_no_send($out);
}

function gsa_no_rate($bucket, $limit)
{
    $key = function_exists('gsa_cf_client_key') ? gsa_cf_client_key() : 'all';
    $file = gsa_no_file('rate');
    $fh = @fopen($file, 'c+');
    if (!$fh) {
        return true;
    }
    flock($fh, LOCK_EX);
    $store = json_decode((string) stream_get_contents($fh), true);
    if (!is_array($store)) {
        $store = array();
    }
    $min = (int) floor(time() / 60);
    if (($store['min'] ?? 0) !== $min) {
        $store = array('min' => $min, 'n' => array());
    }
    $k = $bucket . ':' . $key;
    $n = (int) ($store['n'][$k] ?? 0) + 1;
    $store['n'][$k] = $n;
    $site = (int) ($store['n']['site:' . $bucket] ?? 0) + 1;
    $store['n']['site:' . $bucket] = $site;
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($store));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return $n <= $limit && $site <= $limit * 40;
}

function gsa_no_send($payload)
{
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function gsa_no_layer_route($layer)
{
    $layers = gsa_no_layers();
    if (!isset($layers[$layer])) {
        json_out(404, array('error' => 'Unknown layer'));
    }
    if (!gsa_no_rate('list', GSA_NO_LIST_PER_MIN)) {
        header('Retry-After: 60');
        json_out(429, array('error' => 'Too many requests, try again in a minute'));
    }
    if ($layer === 'gdelt') {
        gsa_no_gdelt_route();
    }
    @set_time_limit(90);
    @ignore_user_abort(true);
    gsa_no_send(gsa_no_layer_items($layer));
}

function gsa_no_routes($path, $method)
{
    if ($method !== 'GET') {
        return;
    }
    if (preg_match('#^/api/news-osint/([a-z]{4,16})$#', $path, $m)) {
        gsa_no_layer_route($m[1]);
    }
}
