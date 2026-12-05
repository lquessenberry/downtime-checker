"""Specs for the Global Status add-on modules (read by build_modules.py).

Every field: (name, type, label, extra, help). help = {"help": ..., "more": ..., "example": ...}.
Reused gs_core field names keep gs_core's storage (same type and cardinality).
"""

CORE_MIGRATIONS = {"gs_languages", "gs_regions", "gs_layer_groups", "gs_plan_tiers", "gs_providers", "gs_sources",
                   "gs_layers", "gs_simulators", "gs_pins"}


def H(help, example=None, more=None):
    h = {"help": help}
    if more:
        h["more"] = more
    if example not in (None, ""):
        h["example"] = example
    return h


def lookup(mig, src):
    return [{"plugin": "skip_on_empty", "method": "process", "source": src},
            {"plugin": "migration_lookup", "migration": mig, "no_stub": True}]


def multi(mig, src):
    return {"plugin": "sub_process", "source": src,
            "process": {"target_id": {"plugin": "migration_lookup", "migration": mig, "source": "id", "no_stub": True}}}


def node(bundle, title="label"):
    return {"type": {"plugin": "default_value", "default_value": bundle},
            "uid": {"plugin": "default_value", "default_value": 1},
            "status": {"plugin": "default_value", "default_value": 1},
            "title": [{"plugin": "substr", "source": title, "start": 0, "length": 255}]}


def opt(src):
    return [{"plugin": "skip_on_empty", "method": "process", "source": src}]


MN = ("field_machine_name", "string", "Machine name", {"required": True}, None)  # help comes from common.any
STATUS = ("field_status", "list_string", "Status", {"list": "status"},
          H("Whether this is live. Only Active items are exported to the app; Paused keeps the record without using it.", "active"))
NOTES = ("field_notes", "text_long", "Notes", {}, H("Anything the next editor should know: quirks, contacts, why a value is set the way it is. Not shown to visitors."))

GRID_CATS = ["banks-national", "communications", "food", "government-extra", "institutions", "military", "places",
             "service-sites", "shipping", "stores", "transportation", "utilities-national", "weather",
             "world-exchanges", "world-governments"]

WIRING = {
    "group": "gs_wiring", "group_label": "Global Status wiring",
    "group_description": "Endpoints, jobs, streams, playlists, basemaps, flags, UI text, grid targets, resources, feeds, licenses and topics (cms/scripts/build_wiring_seed.py).",
    "lists": {
        "http_method": [("GET", "GET (read)"), ("POST", "POST (write)")],
        "endpoint_kind": [("snapshot", "Snapshot written by a poller job"), ("static", "Static file"),
                          ("proxy", "Proxy (fetches an allow-listed upstream)"), ("write", "Write (accepts uploads)"),
                          ("control", "Control (grid scanner)"), ("status", "Status / manifest"),
                          ("cms_export", "CMS static export"), ("cms_api", "CMS JSON:API")],
        "job_kind": [("poller", "Poller job (writes a snapshot)"), ("runner", "Runner / cron tick"),
                     ("github_action", "GitHub Actions schedule"), ("cms", "CMS task"), ("static_build", "Offline build")],
        "runs_on": [("stage_poller", "Staging poller (FrankenPHP worker)"), ("prod_cron", "Production cron (GoDaddy)"),
                    ("github", "GitHub Actions"), ("cms", "CMS (Fly)")],
        "stream_kind": [("scanner_system", "Scanner system (trunked radio)"), ("websdr", "WebSDR receiver"),
                        ("broadcast", "Broadcast radio stream"), ("tv", "TV / video stream"), ("other", "Other")],
        "basemap_kind": [("xyz", "XYZ tiles"), ("wmts", "WMTS"), ("arcgis", "ArcGIS service"), ("ion", "Cesium ion asset"),
                         ("natural", "Natural Earth (bundled, offline)"), ("none", "None (plain globe)")],
        "flag_scope": [("app", "Globe app"), ("stage_only", "Staging app only"), ("poller", "Poller"), ("cms", "CMS")],
        "grid_category": [(c, c.replace("-", " ").capitalize()) for c in GRID_CATS],
        "feed_format": [("rss", "RSS"), ("atom", "Atom"), ("json", "JSON Feed"), ("gdelt", "GDELT export")],
    },
    "node_types": {
        "gs_endpoint": {
            "label": "API endpoint",
            "intro": "One URL the app or the poller serves, like /api/aircraft. Records what it returns, which job fills it and how long browsers may cache it, so routes stop living only in router.php.",
            "checklist": ["Path starts with /api/ (or /jsonapi on the CMS)", "Snapshot endpoints name the job that fills them", "Write endpoints are never public"],
            "fields": [
                MN,
                ("field_path", "string", "Path", {"required": True}, H("The URL path the app requests, starting with a slash.", "/api/aircraft")),
                ("field_http_method", "list_string", "Method", {"list": "http_method"}, H("GET for anything the globe reads; POST only for uploads like the community feed.", "GET")),
                ("field_endpoint_kind", "list_string", "Kind", {"list": "endpoint_kind"}, H("What the endpoint does. Snapshot means a poller job writes the file and the endpoint serves it.", "snapshot")),
                ("field_job", "entity_reference", "Filled by job", {"target": ("node", ["gs_job"])}, H("The poller job that writes this endpoint's data. Leave empty for static files and proxies.", "Poller: aircraft")),
                ("field_sources", "entity_reference", "Upstream sources", {"target": ("node", ["gs_data_source"]), "cardinality": -1}, H("The data sources behind this endpoint, for credits and license checks.")),
                ("field_cache_seconds", "integer", "Browser cache (seconds)", {"min": 0}, H("How long browsers and the CDN may keep a copy. Snapshots use 60; static files can use an hour (3600).", 60)),
                ("field_is_public", "boolean", "Public", {}, H("Ticked when visitors' browsers may call it. Write and control endpoints should stay unticked.")),
                STATUS, NOTES,
            ]},
        "gs_job": {
            "label": "Job / cron / runner",
            "intro": "One scheduled task: a poller job, the cron tick, a GitHub Actions schedule or a CMS task. The poller reads cadences from the CMS export, and the CMS refuses cadences faster than the limits.",
            "checklist": ["Cadence is 300 s or more (900 s for military aircraft and GPS jamming)", "adsb.lol jobs stay within about 500 requests a day", "GitHub schedules are changed in the workflow file, not here"],
            "fields": [
                MN,
                ("field_job_kind", "list_string", "Kind", {"list": "job_kind", "required": True}, H("What sort of task this is. Poller jobs write a snapshot file the app serves.", "poller")),
                ("field_runs_on", "list_string", "Runs on", {"list": "runs_on"}, H("Where the task runs, so you know which deploy picks up a change.", "stage_poller")),
                ("field_cadence_seconds", "integer", "Cadence (seconds)", {"min": 0}, H("How often the job runs, in seconds. Leave empty for cron-expression schedules.", 300, "The CMS refuses anything below the job's minimum: 300 s for every poller, 180 s for civilian aircraft, 900 s for military aircraft and GPS jamming.")),
                ("field_min_cadence_seconds", "integer", "Minimum cadence (seconds)", {"min": 180}, H("The fastest this job may ever run. Set by policy; only raise it.", 900)),
                ("field_request_budget", "integer", "Request budget per day", {"min": 0}, H("The most upstream requests a day this job may make. adsb.lol allows about 500; the aircraft job keeps to 480.", 480)),
                ("field_schedule", "string", "Schedule (cron or note)", {}, H("A cron expression or a plain note for tasks that are not interval-based.", "*/5 * * * *")),
                ("field_storage_path", "string", "Snapshot path", {}, H("Where the job writes its output, relative to globalstatus/.", "data/aircraft.json")),
                ("field_sources", "entity_reference", "Sources it polls", {"target": ("node", ["gs_data_source"]), "cardinality": -1}, H("The upstream data sources this job requests.")),
                ("field_enabled", "boolean", "Enabled", {}, H("Untick to pause the job without deleting it. The poller skips disabled jobs.")),
                NOTES,
            ]},
        "gs_stream": {
            "label": "Stream / receiver",
            "intro": "One listenable or watchable source on the map: a trunked scanner system (OpenMHz), a WebSDR receiver, a broadcast stream. Shown in the radio layers.",
            "checklist": ["URL opens the public player, not a private feed", "Location is the receiver or system area, never a person's address"],
            "fields": [
                MN,
                ("field_stream_kind", "list_string", "Kind", {"list": "stream_kind", "required": True}, H("What sort of stream this is; it decides the layer and the icon.", "scanner_system")),
                ("field_url", "link", "Player URL", {}, H("The public page or stream URL visitors open. Never a URL that needs a login or a private key.", "https://openmhz.com/system/tippco")),
                ("field_geo", "geofield", "Location", {}, H("Where the receiver or system is. Use the city or county center, never a private address.", "POINT (-86.89 40.39)")),
                ("field_place", "string", "Place label", {}, H("The place name shown with the marker.", "Tippecanoe County, IN")),
                ("field_bands", "string", "Bands / frequencies", {"cardinality": -1}, H("One band or frequency range per line, as the receiver lists it.", "0.000–29.160 MHz · Mini-Whip")),
                ("field_provider", "entity_reference", "Provider", {"target": ("node", ["gs_provider"])}, H("Who publishes the stream directory, for the credit line.", "OpenMHz")),
                ("field_layers", "entity_reference", "Layers", {"target": ("node", ["gs_layer"]), "cardinality": -1}, H("The globe layers that show this stream.")),
                STATUS, NOTES,
            ]},
        "gs_playlist": {
            "label": "Station playlist",
            "intro": "The AM/FM stations saved for one place on the map (the radio dial popup). The site never contacts the stations; this is a saved list.",
            "checklist": ["One station per line as 'Name | band'", "Location is the city center"],
            "fields": [
                MN,
                ("field_geo", "geofield", "Location", {}, H("The city the list belongs to.", "POINT (19.82 41.33)")),
                ("field_country", "string", "Country", {}, H("Country name as shown in the popup.", "Albania")),
                ("field_stations", "string", "Stations", {"cardinality": -1}, H("One station per line as 'Name | band' (fm, am or ? when unknown).", "Club FM Shqiperi 100.4 | fm")),
                ("field_layers", "entity_reference", "Layers", {"target": ("node", ["gs_layer"]), "cardinality": -1}, H("The layers that show this playlist.")),
                STATUS,
            ]},
        "gs_basemap": {
            "label": "Basemap / imagery",
            "intro": "One choice in the globe's map style menu (street map, satellite, Sentinel-2 ...), with its tile URL, credit and license. The license decides whether it may be used in paid tiers or with ads.",
            "checklist": ["Credit text matches the provider's attribution rules", "License set; non-commercial imagery is never the default in paid tiers"],
            "fields": [
                MN,
                ("field_basemap_kind", "list_string", "Kind", {"list": "basemap_kind", "required": True}, H("How the globe loads it. Most are XYZ tile templates.", "xyz")),
                ("field_url_template", "string_long", "Tile URL template", {}, H("The tile URL with {z}, {x} and {y} placeholders. No API keys here; keys stay in the server's secret store.", "https://tile.openstreetmap.org/{z}/{x}/{y}.png")),
                ("field_credit", "string_long", "Credit", {}, H("The attribution shown on the globe while this basemap is on.", "© OpenStreetMap")),
                ("field_license", "entity_reference", "License", {"target": ("taxonomy_term", ["gs_license"])}, H("The tiles' license. Pick 'Terms not yet checked' if unsure; it blocks commercial use.", "Open Database License 1.0 (ODbL)")),
                ("field_max_level", "integer", "Max zoom level", {"min": 0}, H("The deepest zoom the provider serves; the globe stops requesting tiles beyond it.", 19)),
                ("field_is_default", "boolean", "Startup default", {}, H("Tick for the map the globe opens with. Only one basemap should be ticked.")),
                ("field_weight", "integer", "Menu order", {}, H("Position in the map style menu; lower comes first.", 0)),
                STATUS, NOTES,
            ]},
        "gs_feature_flag": {
            "label": "Feature flag",
            "intro": "An on/off switch for an app, poller or CMS feature (gating, ads, news, trial runs). Flags are exported to the app so features can be turned on without a deploy.",
            "checklist": ["Scope is right (staging-only flags never reach production)", "Ads and live payments stay off until Lee approves"],
            "fields": [
                MN,
                ("field_enabled", "boolean", "On", {}, H("Tick to turn the feature on for everyone in the scope.")),
                ("field_flag_scope", "list_string", "Scope", {"list": "flag_scope"}, H("Which part of the system reads the flag. 'Staging app only' never reaches production.", "app")),
                ("field_rollout_percent", "integer", "Rollout (%)", {"min": 0}, H("Share of visitors who get the feature when it is on, 0 to 100. Leave empty for everyone.", 100)),
                ("field_min_tier", "entity_reference", "Minimum plan", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"}, H("Limit the feature to a plan and above. Empty means every plan.")),
                NOTES,
            ]},
        "gs_ui_string": {
            "label": "UI text",
            "intro": "One piece of interface text: a welcome tile title, a credit line, the page title. Editing it here changes the app's text through the export, with no code change.",
            "checklist": ["Keep within the max length so it fits on phones", "Use plain words, not intelligence-agency jargon, in visitor-facing text"],
            "fields": [
                MN,
                ("field_ui_text", "string_long", "Text", {"required": True}, H("The words visitors see. Plain text, no HTML.", "Live aircraft, ships, airports, FAA TFRs and flight delays")),
                ("field_ui_context", "string", "Where it appears", {}, H("The screen or file that shows this text, so editors can find it.", "welcome.js")),
                ("field_max_length", "integer", "Max length", {"min": 0}, H("The longest the text should be before it wraps or gets cut off on a phone.", 120)),
                ("field_language", "entity_reference", "Language", {"target": ("taxonomy_term", ["gs_language"])}, H("The language of this text. Empty means English.")),
            ]},
        "gs_grid_target": {
            "label": "Grid scanner target",
            "intro": "One public website the World Grid scanner checks for downtime (governments, exchanges, utilities, transport). The scanner checks the domain; a cached favicon becomes its marker.",
            "checklist": ["Domain only, no paths or private hosts", "Public institutions and companies only, never a person"],
            "fields": [
                MN,
                ("field_domain", "string", "Domain", {"required": True}, H("The website the scanner checks, without https://.", "nato.int")),
                ("field_grid_category", "list_string", "Category", {"list": "grid_category"}, H("The list it came from; it decides the scanner group.", "military")),
                ("field_target_kind", "string", "Type", {}, H("Optional sub-type from the source list, like Airline or Airport.", "Airline")),
                ("field_country", "string", "Country", {}, H("Country or section heading from the source list.", "United States")),
                STATUS,
            ]},
        "gs_resource": {
            "label": "Resource (library)",
            "intro": "A reference site from Lee's textweb knowledge commons: news, government, science and survival resources, with a mirroring tier. Feeds the Wiki and the future data services.",
            "checklist": ["Tier matches the site's license (tier 1 only for public domain or open content)", "At least one topic"],
            "fields": [
                MN,
                ("field_url", "link", "URL", {}, H("The resource's public address.", "https://text.npr.org")),
                ("field_tier", "integer", "Mirror tier (1-4)", {"min": 1}, H("1 mirror fully (public domain/open), 2 metadata and excerpts, 3 links and snapshots, 4 discover only.", 1)),
                ("field_section", "string", "Section", {}, H("The textweb catalog section it belongs to.", "News, current events, and RSS")),
                ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1, "auto_create": True}, H("Topics for search and the wiki. Type to pick or create one.", "news")),
                STATUS, NOTES,
            ]},
        "gs_feed": {
            "label": "News / RSS feed",
            "intro": "One first-party, keyless RSS or Atom feed for the LIVE WORLD NEWS headlines panel. Only verified official feeds are exported; the server fetches them, never the visitor's browser.",
            "checklist": ["Official first-party feed, no key, no news.google.com wrapper", "Tick Verified only after a 200 RSS/Atom response from the official host", "Cadence 900 s or more"],
            "fields": [
                MN,
                ("field_url", "link", "Feed URL", {}, H("The feed's address on the publisher's own site.", "https://feeds.npr.org/1001/rss.xml")),
                ("field_feed_format", "list_string", "Format", {"list": "feed_format"}, H("RSS or Atom for headline feeds; GDELT for the event export.", "rss")),
                ("field_language", "entity_reference", "Language", {"target": ("taxonomy_term", ["gs_language"])}, H("The feed's language; it decides which LIVE WORLD NEWS layer shows it.", "English")),
                ("field_regions", "entity_reference", "Regions", {"target": ("taxonomy_term", ["gs_region"]), "cardinality": -1}, H("Countries or continents the feed covers, for region filters.")),
                ("field_provider", "entity_reference", "Publisher", {"target": ("node", ["gs_provider"])}, H("Who publishes the feed, for the credit line.")),
                ("field_cadence_seconds", "integer", "Fetch cadence (seconds)", {"min": 0}, H("How often the server re-fetches the feed. 900 (15 minutes) or more.", 900)),
                ("field_verified", "boolean", "Verified", {}, H("Ticked once someone confirmed it is official, keyless and returns RSS/Atom. Unverified feeds are never exported.")),
                ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1, "auto_create": True}, H("Topics for search and filtering.")),
                STATUS, NOTES,
            ]},
    },
    "migrations": {
        "gs_wiring_licenses": {"label": "Licenses", "file": "licenses.json", "dest": "taxonomy_term",
                               "fields": ["id", "label", "commercial", "url"],
                               "process": {"vid": {"plugin": "default_value", "default_value": "gs_license"}, "name": "label",
                                           "field_machine_name": "id", "field_commercial_use": "commercial",
                                           "field_url/uri": opt("url")}},
        "gs_wiring_topics": {"label": "Topics", "file": "topics.json", "dest": "taxonomy_term", "fields": ["id", "label"],
                             "process": {"vid": {"plugin": "default_value", "default_value": "gs_topic"}, "name": "label",
                                         "field_machine_name": "id"}},
        "gs_wiring_jobs": {"label": "Jobs", "file": "jobs.json", "dest": "node", "bundle": "gs_job",
                           "fields": ["id", "label", "kind", "runs_on", "cadence", "min_cadence", "budget", "schedule", "snapshot", "source", "enabled", "notes"],
                           "process": dict(node("gs_job"), field_machine_name="id", field_job_kind="kind", field_runs_on="runs_on",
                                           field_cadence_seconds="cadence", field_min_cadence_seconds="min_cadence",
                                           field_request_budget="budget", field_schedule="schedule", field_storage_path="snapshot",
                                           field_enabled="enabled", field_sources=lookup("gs_sources", "source"),
                                           **{"field_notes/value": "notes"}),
                           "deps": ["gs_sources"]},
        "gs_wiring_endpoints": {"label": "API endpoints", "file": "endpoints.json", "dest": "node", "bundle": "gs_endpoint",
                                "fields": ["id", "label", "path", "method", "kind", "job", "public", "cache", "notes"],
                                "process": dict(node("gs_endpoint"), field_machine_name="id", field_path="path",
                                                field_http_method="method", field_endpoint_kind="kind", field_is_public="public",
                                                field_cache_seconds="cache", field_job=lookup("gs_wiring_jobs", "job"),
                                                field_status={"plugin": "default_value", "default_value": "active"},
                                                **{"field_notes/value": "notes"}),
                                "deps": ["gs_wiring_jobs"]},
        "gs_wiring_streams": {"label": "Streams", "file": "streams.json", "dest": "node", "bundle": "gs_stream",
                              "fields": ["id", "label", "kind", "url", "wkt", "place", "bands", "provider", "notes"],
                              "process": dict(node("gs_stream"), field_machine_name="id", field_stream_kind="kind",
                                              field_place="place", field_bands="bands",
                                              field_provider=lookup("gs_providers", "provider"),
                                              field_status={"plugin": "default_value", "default_value": "active"},
                                              **{"field_url/uri": opt("url"), "field_geo/value": "wkt", "field_notes/value": "notes"}),
                              "deps": ["gs_providers"]},
        "gs_wiring_playlists": {"label": "Station playlists", "file": "playlists.json", "dest": "node", "bundle": "gs_playlist",
                                "fields": ["id", "label", "wkt", "country", "stations"],
                                "process": dict(node("gs_playlist"), field_machine_name="id", field_country="country",
                                                field_stations="stations",
                                                field_status={"plugin": "default_value", "default_value": "active"},
                                                **{"field_geo/value": "wkt"})},
        "gs_wiring_basemaps": {"label": "Basemaps", "file": "basemaps.json", "dest": "node", "bundle": "gs_basemap",
                               "fields": ["id", "label", "kind", "url", "credit", "max_level", "license", "default", "weight", "notes"],
                               "process": dict(node("gs_basemap"), field_machine_name="id", field_basemap_kind="kind",
                                               field_url_template="url", field_credit="credit", field_max_level="max_level",
                                               field_is_default="default", field_weight="weight",
                                               field_license=lookup("gs_wiring_licenses", "license"),
                                               field_status={"plugin": "default_value", "default_value": "active"},
                                               **{"field_notes/value": "notes"}),
                               "deps": ["gs_wiring_licenses"]},
        "gs_wiring_flags": {"label": "Feature flags", "file": "feature_flags.json", "dest": "node", "bundle": "gs_feature_flag",
                            "fields": ["id", "label", "enabled", "scope", "notes"],
                            "process": dict(node("gs_feature_flag"), field_machine_name="id", field_enabled="enabled",
                                            field_flag_scope="scope", **{"field_notes/value": "notes"})},
        "gs_wiring_ui_strings": {"label": "UI text", "file": "ui_strings.json", "dest": "node", "bundle": "gs_ui_string",
                                 "fields": ["id", "label", "text", "context", "max"],
                                 "process": dict(node("gs_ui_string"), field_machine_name="id", field_ui_text="text",
                                                 field_ui_context="context", field_max_length="max")},
        "gs_wiring_grid_targets": {"label": "Grid scanner targets", "file": "grid_targets.json", "dest": "node", "bundle": "gs_grid_target",
                                   "fields": ["id", "label", "domain", "country", "category", "kind"],
                                   "process": dict(node("gs_grid_target"), field_machine_name="id", field_domain="domain",
                                                   field_country="country", field_grid_category="category", field_target_kind="kind",
                                                   field_status={"plugin": "default_value", "default_value": "active"})},
        "gs_wiring_resources": {"label": "Resources (textweb)", "file": "resources.json", "dest": "node", "bundle": "gs_resource",
                                "fields": ["id", "label", "url", "tier", "section", "tags_ref", "notes"],
                                "process": dict(node("gs_resource"), field_machine_name="id", field_tier="tier",
                                                field_section="section", field_tags=multi("gs_wiring_topics", "tags_ref"),
                                                field_status={"plugin": "default_value", "default_value": "active"},
                                                **{"field_url/uri": opt("url"), "field_notes/value": "notes"}),
                                "deps": ["gs_wiring_topics"]},
        "gs_wiring_feeds": {"label": "News feeds", "file": "feeds.json", "dest": "node", "bundle": "gs_feed",
                            "fields": ["id", "label", "url", "format", "language", "verified", "cadence", "tags_ref", "notes"],
                            "process": dict(node("gs_feed"), field_machine_name="id", field_feed_format="format",
                                            field_verified="verified", field_cadence_seconds="cadence",
                                            field_language=lookup("gs_languages", "language"),
                                            field_tags=multi("gs_wiring_topics", "tags_ref"),
                                            field_status={"plugin": "default_value", "default_value": "candidate"},
                                            **{"field_url/uri": opt("url"), "field_notes/value": "notes"}),
                            "deps": ["gs_languages", "gs_wiring_topics"]},
    },
}


# --------------------------------------------------------------------------- gs_support
BODY_MD = ("field_body_md", "string_long", "Body (Markdown)", {"required": True},
           H("The page text in Markdown: # headings, - lists, **bold**, [links](https://...). HTML is shown as text, never run.",
             "## Before you start\n- Check the layer is on"))
AUDIENCE = ("field_audience", "list_string", "Audience", {"list": "audience", "default": "public"},
            H("Public pages show on the help site and wiki. Staff pages are only for signed-in staff; visitors get 'access denied'.", "public"))
TOPICS = ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1},
          H("Topics this page covers, so related pages and layers can link to it."))
WEIGHT = ("field_weight", "integer", "Order", {}, H("Lower numbers list first within a section. Leave empty for alphabetical.", 0))
REVIEWED = ("field_reviewed_on", "datetime", "Last reviewed", {},
            H("When someone last checked the page is still right. Pages older than a year show up in the review list."))

SUPPORT = {
    "group": "gs_support", "group_label": "Global Status wiki and help",
    "group_description": "Wiki pages (PyrateRadio wiki/, app docs/) and starter help articles (cms/scripts/build_support_seed.py).",
    "lists": {
        "audience": [("public", "Public"), ("staff", "Staff only")],
        "wiki_space": [("pyrateradio", "PyrateRadio (analog radio reference)"), ("globalstatus", "Global Status (product)"),
                       ("operations", "Operations (how we run it)")],
        "kb_category": [("getting-started", "Getting started"), ("layers-and-data", "Layers and data"),
                        ("simulators", "Simulators"), ("account-and-billing", "Account and billing"),
                        ("privacy", "Privacy"), ("troubleshooting", "Troubleshooting")],
        "ticket_status": [("new", "New"), ("open", "Open"), ("waiting", "Waiting on the requester"),
                          ("solved", "Solved"), ("closed", "Closed")],
        "ticket_priority": [("low", "Low"), ("normal", "Normal"), ("high", "High"), ("urgent", "Urgent")],
        "ticket_channel": [("web", "Help site form"), ("email", "Email"), ("chat", "Chat"), ("phone", "Phone"),
                           ("internal", "Raised by staff")],
    },
    "node_types": {
        "gs_wiki_page": {
            "label": "Wiki page",
            "intro": "A reference page in the wiki: the PyrateRadio analog-radio guides, how Global Status works, or how we run it. Public pages show at /wiki/<machine name>; staff pages need a staff sign-in.",
            "checklist": ["Machine name is the URL: lowercase words with dashes", "Credit the original author and source", "Set Audience to Staff for anything about our systems"],
            "fields": [
                MN, BODY_MD,
                ("field_wiki_space", "list_string", "Space", {"list": "wiki_space", "required": True},
                 H("Which wiki the page belongs to. Each space has its own index page.", "pyrateradio")),
                AUDIENCE, TOPICS, WEIGHT,
                ("field_url", "link", "Original source", {}, H("Where the page came from, for credit and to compare later (a repo file or web page).", "https://github.com/lquessenberry/PyrateRadio/blob/main/wiki/Home.md")),
                REVIEWED, NOTES,
            ]},
        "gs_kb_article": {
            "label": "Help article",
            "intro": "A short answer for visitors and customers: how to do one thing or fix one problem. Shows on the help site at /help/<machine name>, grouped by category.",
            "checklist": ["Title is the question or task in the visitor's words", "Answer first, details after", "Link the layer or setting it talks about"],
            "fields": [
                MN, BODY_MD,
                ("field_kb_category", "list_string", "Category", {"list": "kb_category", "required": True},
                 H("The help-site section the article is listed under.", "getting-started")),
                AUDIENCE, TOPICS, WEIGHT,
                ("field_helpful_yes", "integer", "Helpful votes", {"min": 0}, H("Counted from the 'Was this helpful?' buttons. Leave it alone; the site updates it.", 0)),
                ("field_helpful_no", "integer", "Not helpful votes", {"min": 0}, H("Counted from the 'Was this helpful?' buttons. A high count means the article needs work.", 0)),
                REVIEWED, NOTES,
            ]},
        "gs_ticket": {
            "label": "Support ticket",
            "intro": "One request for help. Private: only support staff can see tickets, they never reach the app, the export or JSON:API, and requester details are wiped a year after the ticket closes.",
            "checklist": ["Reply within one working day", "Link the help article that answers it, or write one", "Close it when the requester confirms or after 14 days waiting"],
            "fields": [
                ("field_ticket_status", "list_string", "Status", {"list": "ticket_status", "required": True, "default": "new"},
                 H("Where the request stands. Solved and Closed tickets start the one-year clock for wiping requester details.", "open")),
                ("field_ticket_priority", "list_string", "Priority", {"list": "ticket_priority", "default": "normal"},
                 H("Urgent is for outages and billing errors; most requests are Normal.", "normal")),
                ("field_ticket_channel", "list_string", "Came in by", {"list": "ticket_channel", "default": "web"},
                 H("How the request reached us.", "web")),
                ("field_requester_name", "string", "Requester name", {}, H("Who asked. Personal data: wiped a year after closing.", "Sam Rivera")),
                ("field_requester_email", "string", "Requester email", {}, H("Where to reply. Personal data: wiped a year after closing. Never paste it into public pages.", "sam@example.com")),
                ("field_consent_contact", "boolean", "May email about this request", {}, H("Ticked when the requester agreed to be emailed about this request. Without it, reply only in the help-site thread.")),
                ("field_body_md", "string_long", "Request", {"required": True}, H("What the requester wrote, as they wrote it. Markdown; HTML is shown as text.")),
                ("field_kb_article", "entity_reference", "Answered by article", {"target": ("node", ["gs_kb_article"])},
                 H("The help article that answers this, so repeat questions get a link instead of a new reply.")),
                ("field_assignee", "entity_reference", "Assigned to", {"target": ("user", None), "widget": "options_select"},
                 H("The staff member handling it. Notifications are logged only for now (no email is sent).")),
                ("field_resolved_on", "datetime", "Solved on", {}, H("Set when the ticket is solved or closed. Starts the one-year retention clock.")),
                NOTES,
            ]},
    },
    "extra_config": {
        "user.role.gs_support_agent": {
            "langcode": "en", "status": True,
            "dependencies": {"config": ["node.type.gs_kb_article", "node.type.gs_ticket", "node.type.gs_wiki_page"],
                             "module": ["gs_privacy", "gs_support", "node", "system"]},
            "id": "gs_support_agent", "label": "Support agent", "weight": 5, "is_admin": False,
            "permissions": ["access content overview", "view the administration theme", "view gs staff pages",
                            "view gs private support", "edit gs private support",
                            "create gs_ticket content", "edit any gs_ticket content",
                            "create gs_kb_article content", "edit any gs_kb_article content",
                            "create gs_wiki_page content", "edit any gs_wiki_page content"]},
    },
    "migrations": {
        "gs_support_wiki": {"label": "Wiki pages", "file": "wiki.json", "dest": "node", "bundle": "gs_wiki_page",
                            "fields": ["id", "label", "body", "space", "audience", "source", "weight", "tags_ref"],
                            "process": dict(node("gs_wiki_page"), field_machine_name="id", field_body_md="body",
                                            field_wiki_space="space", field_audience="audience", field_weight="weight",
                                            field_tags=multi("gs_wiring_topics", "tags_ref"),
                                            **{"field_url/uri": opt("source")}),
                            "deps": ["gs_wiring_topics"]},
        "gs_support_kb": {"label": "Help articles", "file": "kb.json", "dest": "node", "bundle": "gs_kb_article",
                          "fields": ["id", "label", "body", "category", "audience", "weight", "tags_ref"],
                          "process": dict(node("gs_kb_article"), field_machine_name="id", field_body_md="body",
                                          field_kb_category="category", field_audience="audience", field_weight="weight",
                                          field_tags=multi("gs_wiring_topics", "tags_ref")),
                          "deps": ["gs_wiring_topics"]},
    },
}


# --------------------------------------------------------------------------- gs_crm
def ref(bundles, entity="node", card=1, widget=None):
    x = {"target": (entity, bundles)}
    if card != 1:
        x["cardinality"] = card
    if widget:
        x["widget"] = widget
    return x


OWNER = ("field_assignee", "entity_reference", "Owner", {"target": ("user", None), "widget": "options_select"},
         H("The staff member responsible for this record. Notifications are logged only (nothing is emailed)."))
UTM = [
    ("field_utm_source", "string", "UTM source", {}, H("Where the visit came from, as in ?utm_source=. Lowercase, no spaces.", "newsletter")),
    ("field_utm_medium", "string", "UTM medium", {}, H("The kind of channel, as in ?utm_medium=.", "email")),
    ("field_utm_campaign", "string", "UTM campaign", {}, H("The campaign key, as in ?utm_campaign=. Matches a Campaign's machine name.", "winter-storm-2026")),
    ("field_utm_term", "string", "UTM term", {}, H("Paid-search keyword, as in ?utm_term=. Usually empty.", "power outage map")),
    ("field_utm_content", "string", "UTM content", {}, H("Which link or ad variant was clicked, as in ?utm_content=.", "hero-button")),
]
LIFECYCLE = ("field_lifecycle", "list_string", "Lifecycle stage", {"list": "lifecycle", "default": "subscriber"},
             H("Where the person is in the funnel. Scoring moves Leads to Marketing-qualified automatically; the rest is set by people.", "lead"))

CRM = {
    "group": "gs_crm", "group_label": "Global Status CRM",
    "group_description": "Contacts, organizations, opportunities, campaigns, touchpoints, inbound forms and ABM lists. No seed data: personal data is never committed.",
    "lists": {
        "lifecycle": [("subscriber", "Subscriber"), ("lead", "Lead"), ("mql", "Marketing-qualified lead"), ("sql", "Sales-qualified lead"),
                      ("opportunity", "Opportunity"), ("customer", "Customer"), ("evangelist", "Evangelist"), ("other", "Other")],
        "org_tier": [("prospect", "Prospect"), ("target", "Target account (ABM)"), ("engaged", "Engaged"), ("customer", "Customer"),
                     ("churned", "Churned"), ("excluded", "Excluded (never market to)")],
        "employee_band": [("1-10", "1–10"), ("11-50", "11–50"), ("51-200", "51–200"), ("201-1000", "201–1,000"), ("1000+", "Over 1,000")],
        "industry": [("emergency", "Emergency management"), ("utilities", "Utilities and energy"), ("government", "Government"),
                     ("media", "News and media"), ("insurance", "Insurance"), ("logistics", "Logistics and transport"),
                     ("telecom", "Telecom and internet"), ("education", "Education and research"), ("ngo", "Nonprofit / NGO"),
                     ("consumer", "Consumer"), ("other", "Other")],
        "opp_stage": [("new", "New"), ("qualified", "Qualified"), ("demo", "Demo / trial"), ("proposal", "Proposal"),
                      ("won", "Won"), ("lost", "Lost")],
        "channel": [("email", "Email"), ("social", "Social (organic)"), ("paid_social", "Paid social"), ("search", "Search (organic)"),
                    ("paid_search", "Paid search"), ("referral", "Referral / partner"), ("event", "Event"), ("content", "Content / SEO"),
                    ("direct", "Direct"), ("product", "In-app")],
        "touch_type": [("visit", "Visit"), ("form", "Form sent"), ("signup", "Sign-up"), ("trial", "Trial started"),
                       ("purchase", "Purchase"), ("email_click", "Email click"), ("event", "Event attended"), ("demo", "Demo"),
                       ("support", "Support request")],
    },
    "node_types": {
        "gs_contact": {
            "label": "Contact",
            "intro": "One person we talk to: a subscriber, lead or customer. Private CRM data: only CRM staff can see it, it never reaches the app, the export or JSON:API, and people without marketing consent are deleted after two quiet years.",
            "checklist": ["Only record what the person gave us", "Tick marketing consent only when they opted in, and say where", "Never paste contact details into notes on public content"],
            "fields": [
                ("field_email", "string", "Email", {"required": True}, H("The person's email, lowercase. One contact per email: forms update the existing contact.", "sam@example.com")),
                ("field_person_name", "string", "Name", {}, H("How the person wrote their name.", "Sam Rivera")),
                ("field_job_title", "string", "Job title", {}, H("Their role, if they told us. Helps scoring for target accounts.", "Emergency manager")),
                ("field_organization", "entity_reference", "Organization", ref(["gs_organization"]),
                 H("The company or agency they work for. Forms link it from the email domain (not for free mail like gmail.com).")),
                LIFECYCLE,
                ("field_lead_score", "integer", "Lead score", {"min": 0}, H("Points from recent activity (visits, forms, trials) in the last 90 days. Recalculated on cron; editing it by hand is overwritten.", 12)),
                ("field_consent_marketing", "boolean", "Marketing consent", {}, H("Ticked only when the person opted in to marketing email. Without it, we only answer what they asked.")),
                ("field_consent_on", "datetime", "Consent given on", {}, H("When they opted in. Set automatically by forms.")),
                ("field_consent_source", "string", "Consent source", {}, H("Where they opted in: the form or page, so we can prove it.", "form:storm-briefing")),
                ("field_unsubscribed", "boolean", "Unsubscribed", {}, H("Ticked when they asked to stop. Clears marketing consent and keeps them off every list.")),
                ("field_last_activity_on", "datetime", "Last activity", {}, H("The latest touchpoint. Retention counts two quiet years from here.")),
                OWNER, NOTES,
            ]},
        "gs_organization": {
            "label": "Organization",
            "intro": "A company, agency or group. Account-based marketing (ABM) happens here: tier, score and target lists. Private CRM data.",
            "checklist": ["Domain is the bare website (example.org), never a free-mail domain", "Set the tier to Excluded for anyone who must never be marketed to"],
            "fields": [
                ("field_domain", "string", "Domain", {}, H("The organization's website without https:// or www. Forms match contacts to it by email domain.", "example.org")),
                ("field_industry", "list_string", "Industry", {"list": "industry"}, H("The sector, for target lists and reports.", "utilities")),
                ("field_employee_band", "list_string", "Size", {"list": "employee_band"}, H("Rough headcount.", "51-200")),
                ("field_country", "string", "Country", {}, H("Two-letter country code of the head office.", "US")),
                ("field_org_tier", "list_string", "Account tier", {"list": "org_tier", "default": "prospect"},
                 H("Where the account stands. Target accounts get ABM scoring and lists; Excluded is never marketed to.", "target")),
                ("field_abm_score", "integer", "ABM score", {"min": 0}, H("Engagement of everyone at the organization in the last 90 days, plus a tier bonus. Recalculated on cron.", 40)),
                ("field_abm_lists", "entity_reference", "ABM lists", ref(["gs_abm_list"], card=-1), H("Target lists this account is on.")),
                OWNER, NOTES,
            ]},
        "gs_opportunity": {
            "label": "Opportunity",
            "intro": "A possible sale: a team plan, a data licence, a sponsorship. Won opportunities credit the campaigns that brought the contact in (first touch, last touch and shared).",
            "checklist": ["Link the contact so attribution works", "Amount is in US cents (19900 = $199.00)", "Close it as Won or Lost, never delete"],
            "fields": [
                ("field_contact", "entity_reference", "Contact", ref(["gs_contact"]), H("The main person on the deal. Attribution follows their touchpoints.")),
                ("field_organization", "entity_reference", "Organization", ref(["gs_organization"]), H("The buying organization.")),
                ("field_opp_stage", "list_string", "Stage", {"list": "opp_stage", "required": True, "default": "new"}, H("How far the deal has got.", "qualified")),
                ("field_amount_cents", "integer", "Amount (cents)", {"min": 0}, H("Expected value in US cents per year. 19900 means $199.00.", 19900)),
                ("field_min_tier", "entity_reference", "Plan", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"}, H("The plan the deal is for.")),
                ("field_close_on", "datetime", "Expected close", {}, H("When we expect a decision. Overdue open deals show first in the list.")),
                ("field_first_campaign", "entity_reference", "First-touch campaign", ref(["gs_campaign"]), H("Filled automatically from the contact's first tracked touch. Edits are overwritten.")),
                ("field_last_campaign", "entity_reference", "Last-touch campaign", ref(["gs_campaign"]), H("Filled automatically from the last tracked touch before the deal. Edits are overwritten.")),
                OWNER, NOTES,
            ]},
        "gs_campaign": {
            "label": "Campaign",
            "intro": "A marketing push with its own UTM tags: a newsletter, a storm-season ad, a conference. Touchpoints with the same utm_campaign roll up here for attribution.",
            "checklist": ["Machine name is the utm_campaign value", "Budget is in US cents", "End date set, so reports stop counting it"],
            "fields": [
                MN,
                ("field_campaign_channel", "list_string", "Channel", {"list": "channel", "required": True}, H("The main channel the campaign runs on.", "email")),
                UTM[0], UTM[1],
                ("field_url", "link", "Landing page", {}, H("Where the campaign sends people. Use a landing page or inbound form address.", "https://globalstatus.app/go/storm-briefing")),
                ("field_starts_on", "datetime", "Starts", {}, H("First day the campaign runs.")),
                ("field_ends_on", "datetime", "Ends", {}, H("Last day the campaign runs.")),
                ("field_budget_cents", "integer", "Budget (cents)", {"min": 0}, H("Planned spend in US cents. 0 for organic campaigns. Reports show cost per lead from this.", 0)),
                STATUS, NOTES,
            ]},
        "gs_touchpoint": {
            "label": "Touchpoint",
            "intro": "One recorded interaction: a form, a sign-up, a trial, a demo. Written by forms and the app, rarely by hand. Holds UTM tags and the referring site's host, never an IP address or full referrer URL.",
            "checklist": ["Add by hand only for offline touches (events, calls)", "Pick the campaign, or set utm_campaign to its machine name"],
            "fields": [
                ("field_contact", "entity_reference", "Contact", ref(["gs_contact"]), H("Who it was. Empty for anonymous visits.")),
                ("field_organization", "entity_reference", "Organization", ref(["gs_organization"]), H("Their organization, if known.")),
                ("field_campaign", "entity_reference", "Campaign", ref(["gs_campaign"]), H("The campaign that brought them, matched from utm_campaign.")),
                ("field_touch_type", "list_string", "Type", {"list": "touch_type", "required": True}, H("What happened. Types score differently (a demo counts more than a visit).", "form")),
            ] + UTM + [
                ("field_landing_path", "string", "Landing path", {}, H("The page path they arrived on, without the query string.", "/go/storm-briefing")),
                ("field_referrer_host", "string", "Referring site", {}, H("The host of the referring page only (no path), for privacy.", "news.ycombinator.com")),
                ("field_occurred_on", "datetime", "When", {"required": True}, H("When it happened (UTC).")),
                ("field_value_cents", "integer", "Value (cents)", {"min": 0}, H("Money attached to the touch (a purchase) in US cents; 0 otherwise.", 0)),
            ]},
        "gs_abm_list": {
            "label": "ABM list",
            "intro": "A named list of target accounts for account-based marketing: who to focus on and why. Organizations join it from their own form.",
            "checklist": ["Write the rule a person could follow to add accounts", "Set a minimum score for the weekly focus report"],
            "fields": [
                MN,
                ("field_body_md", "string_long", "Who belongs", {}, H("The rule for adding accounts, in plain words (Markdown).", "US electric utilities with 200+ staff")),
                ("field_min_score", "integer", "Focus score", {"min": 0}, H("Accounts at or above this ABM score appear in the focus report.", 30)),
                OWNER, NOTES,
            ]},
        "gs_inbound_form": {
            "label": "Inbound form",
            "intro": "A public sign-up or contact form at /go/<machine name>. Each submission creates or updates a contact, links their organization from the email domain, and records a touchpoint with the UTM tags from the address.",
            "checklist": ["Consent wording says exactly what they will get", "Link the campaign so attribution works", "Test it once with ?utm_source=test"],
            "fields": [
                MN,
                ("field_body_md", "string_long", "Intro", {}, H("Text above the form (Markdown).", "Get the storm-season briefing in your inbox.")),
                ("field_campaign", "entity_reference", "Campaign", ref(["gs_campaign"]), H("Default campaign when the address has no utm_campaign.")),
                LIFECYCLE,
                ("field_consent_text", "string_long", "Consent wording", {"required": True}, H("The checkbox text visitors agree to. Saved with each contact as proof.", "Email me the briefing and occasional product news. Unsubscribe any time.")),
                ("field_ask_company", "boolean", "Ask for organization", {}, H("Adds an optional organization field to the form.")),
                ("field_thanks_md", "string_long", "Thank-you message", {}, H("Shown after sending (Markdown).", "Thanks! Check your inbox.")),
                STATUS, NOTES,
            ]},
    },
    "extra_config": {
        "user.role.gs_crm_manager": {
            "langcode": "en", "status": True,
            "dependencies": {"config": ["node.type.gs_abm_list", "node.type.gs_campaign", "node.type.gs_contact", "node.type.gs_inbound_form",
                                        "node.type.gs_opportunity", "node.type.gs_organization", "node.type.gs_touchpoint"],
                             "module": ["gs_crm", "gs_privacy", "node", "system"]},
            "id": "gs_crm_manager", "label": "CRM manager", "weight": 6, "is_admin": False,
            "permissions": ["access content overview", "view the administration theme", "view gs private crm", "edit gs private crm",
                            "view gs private marketing", "edit gs private marketing"]
                           + ["create %s content" % b for b in ("gs_contact", "gs_organization", "gs_opportunity", "gs_campaign", "gs_touchpoint", "gs_abm_list", "gs_inbound_form")]
                           + ["edit any %s content" % b for b in ("gs_contact", "gs_organization", "gs_opportunity", "gs_campaign", "gs_touchpoint", "gs_abm_list", "gs_inbound_form")]},
        "user.role.gs_marketer": {
            "langcode": "en", "status": True,
            "dependencies": {"config": ["node.type.gs_abm_list", "node.type.gs_campaign", "node.type.gs_inbound_form"],
                             "module": ["gs_crm", "gs_privacy", "node", "system"]},
            "id": "gs_marketer", "label": "Marketer", "weight": 7, "is_admin": False,
            "permissions": ["access content overview", "view the administration theme", "view gs private marketing", "edit gs private marketing",
                            "create gs_campaign content", "edit any gs_campaign content", "create gs_inbound_form content",
                            "edit any gs_inbound_form content", "create gs_abm_list content", "edit any gs_abm_list content"]},
    },
}


# --------------------------------------------------------------------------- gs_billing
BILLING_BUNDLES = ("gs_plan", "gs_subscription", "gs_invoice", "gs_payment", "gs_coupon")
GATEWAY = ("field_gateway", "list_string", "Payment method", {"list": "gateway", "required": True, "default": "test"},
           H("How money is taken. Test charges nothing (an email containing 'decline' fails, for practice); Manual means staff record the payment by hand. Card processing is not connected yet.", "test"))
BILLING = {
    "group": "gs_billing", "group_label": "Global Status billing",
    "group_description": "Plans, subscriptions, invoices, payments and coupons. Test and manual payment methods only. No seed data: staff create plans.",
    "lists": {
        "billing_interval": [("month", "Monthly"), ("year", "Yearly")],
        "sub_status": [("trial", "Free trial"), ("active", "Active"), ("past_due", "Payment due"), ("canceled", "Canceled"),
                       ("expired", "Expired (unpaid)"), ("incomplete", "Waiting for first payment")],
        "invoice_status": [("open", "Open (unpaid)"), ("paid", "Paid"), ("void", "Void")],
        "payment_status": [("completed", "Completed"), ("failed", "Failed"), ("refunded", "Refunded")],
        "gateway": [("test", "Test (no money moves)"), ("manual", "Manual (bank transfer, cheque, invoice)")],
    },
    "node_types": {
        "gs_plan": {
            "label": "Plan",
            "intro": "Something people can subscribe to: a price, how often it bills, an optional free trial, and the app access it unlocks (a plan tier). Active plans show on /pricing.",
            "checklist": ["Price is in US cents (900 = $9.00)", "Pick the plan tier it unlocks in the app", "Pause a plan instead of deleting it: existing subscribers keep it"],
            "fields": [
                MN,
                ("field_body_md", "string_long", "Description", {}, H("One or two sentences under the plan name on /pricing (Markdown).", "Every layer, every simulator, and alerts for your county.")),
                ("field_features", "string_long", "What's included", {}, H("One feature per line. Shown as a list on /pricing.", "All 617 layers\nUnlimited simulator runs")),
                ("field_price_cents", "integer", "Price (cents)", {"required": True, "min": 0}, H("Price per billing period in US cents. 900 means $9.00. 0 makes a free plan.", 900)),
                ("field_billing_interval", "list_string", "Bills every", {"list": "billing_interval", "required": True, "default": "month"}, H("How often the subscription renews.", "month")),
                ("field_trial_days", "integer", "Free trial (days)", {"min": 0}, H("Days free before the first charge. 0 or empty charges at sign-up.", 14)),
                ("field_min_tier", "entity_reference", "Unlocks plan tier", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select", "required": True},
                 H("The app access a paying subscriber's account gets. It goes back to Free when the subscription ends.")),
                WEIGHT, STATUS, NOTES,
            ]},
        "gs_subscription": {
            "label": "Subscription",
            "intro": "One customer on one plan. Renewals, invoices and the account's plan tier are handled on cron. Private billing data: only billing staff can see it.",
            "checklist": ["To cancel, tick 'Cancel at period end' (they keep access until then)", "Link the user account so the app unlocks", "Never paste card details anywhere"],
            "fields": [
                ("field_contact", "entity_reference", "Contact", ref(["gs_contact"]), H("The customer in the CRM. Sign-ups link it automatically.")),
                ("field_account", "entity_reference", "User account", {"target": ("user", None), "widget": "entity_reference_autocomplete"},
                 H("The CMS user account whose plan tier this subscription sets. Optional while the app has no sign-in.")),
                ("field_plan", "entity_reference", "Plan", dict(ref(["gs_plan"]), required=True), H("What they subscribed to.")),
                ("field_sub_status", "list_string", "Status", {"list": "sub_status", "required": True, "default": "incomplete"}, H("Set by renewals and payments. Change it by hand only to fix a mistake.", "active")),
                ("field_starts_on", "datetime", "Started", {}, H("When the subscription began.")),
                ("field_trial_ends_on", "datetime", "Trial ends", {}, H("When the free trial ends and the first charge is due.")),
                ("field_period_end", "datetime", "Paid through", {}, H("The end of the current paid (or trial) period. Renewal runs after this.")),
                ("field_cancel_at_period_end", "boolean", "Cancel at period end", {}, H("Ticked when they cancel: access continues until 'Paid through', then it ends without another charge.")),
                ("field_ended_on", "datetime", "Ended", {}, H("When it was canceled or expired. Used for churn in the revenue report.")),
                GATEWAY,
                ("field_coupon", "entity_reference", "Coupon", ref(["gs_coupon"]), H("The discount applied to every invoice, if any.")),
                ("field_gateway_ref", "string", "Payment reference", {}, H("The processor's customer or subscription ID, when a card processor is connected. Empty in test mode.")),
                NOTES,
            ]},
        "gs_invoice": {
            "label": "Invoice",
            "intro": "A bill for one period of a subscription. Created on sign-up and on each renewal; marked Paid when a payment is recorded against it.",
            "checklist": ["Never edit the amount of a paid invoice: void it and issue a new one", "Record bank transfers as a Payment, not by changing the status"],
            "fields": [
                ("field_subscription", "entity_reference", "Subscription", dict(ref(["gs_subscription"]), required=True), H("Which subscription this bills.")),
                ("field_contact", "entity_reference", "Contact", ref(["gs_contact"]), H("Who is billed.")),
                ("field_amount_cents", "integer", "Amount (cents)", {"required": True, "min": 0}, H("Amount due in US cents, after any coupon.", 900)),
                ("field_invoice_status", "list_string", "Status", {"list": "invoice_status", "required": True, "default": "open"}, H("Open until paid. Void cancels it.", "open")),
                ("field_period_start", "datetime", "Period from", {}, H("Start of the period this invoice pays for.")),
                ("field_period_end", "datetime", "Paid through", {}, H("End of the period this invoice pays for.")),
                ("field_due_on", "datetime", "Due", {}, H("When payment is due. Subscriptions expire if it stays unpaid past the grace period.")),
                ("field_paid_on", "datetime", "Paid on", {}, H("Set automatically when a completed payment is recorded.")),
                NOTES,
            ]},
        "gs_payment": {
            "label": "Payment",
            "intro": "Money received (or a failed attempt) against an invoice. Test payments are written automatically; record manual payments here by hand. Saving a completed payment marks the invoice paid and renews the subscription.",
            "checklist": ["Amount matches the invoice", "Reference is the bank or cheque reference, never a card number"],
            "fields": [
                ("field_invoice", "entity_reference", "Invoice", dict(ref(["gs_invoice"]), required=True), H("The invoice this pays.")),
                ("field_amount_cents", "integer", "Amount (cents)", {"required": True, "min": 0}, H("Amount received in US cents.", 900)),
                GATEWAY,
                ("field_payment_status", "list_string", "Result", {"list": "payment_status", "required": True, "default": "completed"}, H("Completed marks the invoice paid. Failed is kept for the record.", "completed")),
                ("field_gateway_ref", "string", "Payment reference", {}, H("Bank, cheque or test reference. Never a card number.", "TEST-1734")),
                ("field_occurred_on", "datetime", "When", {"required": True}, H("When the money arrived (UTC).")),
                NOTES,
            ]},
        "gs_coupon": {
            "label": "Coupon",
            "intro": "A discount code for /subscribe. Percent off or a fixed amount off every invoice, optionally limited to some plans, a number of uses or an end date.",
            "checklist": ["Machine name is the code people type (lowercase)", "Set an end date or a use limit"],
            "fields": [
                MN,
                ("field_percent_off", "integer", "Percent off", {"min": 0}, H("Whole-number discount, 0–100. Applied before any amount off.", 20)),
                ("field_amount_off_cents", "integer", "Amount off (cents)", {"min": 0}, H("Fixed discount in US cents per invoice.", 500)),
                ("field_plans", "entity_reference", "Plans", ref(["gs_plan"], card=-1), H("Plans the code works on. Empty means every plan.")),
                ("field_ends_on", "datetime", "Ends", {}, H("Last day the code can be used for new sign-ups.")),
                ("field_max_uses", "integer", "Use limit", {"min": 0}, H("How many sign-ups can use it. Empty or 0 means no limit.", 100)),
                ("field_uses", "integer", "Times used", {"min": 0}, H("Counted automatically at sign-up.", 0)),
                STATUS, NOTES,
            ]},
    },
    "extra_config": {
        # Default payment method for new sign-ups and the unpaid grace period (Billing settings form).
        "gs_billing.settings": {"gateway": "test", "grace_days": 14},
        "user.role.gs_billing_manager": {
            "langcode": "en", "status": True,
            "dependencies": {"config": ["node.type.%s" % b for b in sorted(BILLING_BUNDLES)],
                             "module": ["gs_billing", "gs_privacy", "node", "system"]},
            "id": "gs_billing_manager", "label": "Billing manager", "weight": 8, "is_admin": False,
            "permissions": ["access content overview", "view the administration theme", "view gs private billing", "edit gs private billing",
                            "view gs private crm"]
                           + ["create %s content" % b for b in BILLING_BUNDLES] + ["edit any %s content" % b for b in BILLING_BUNDLES]},
    },
}


# --------------------------------------------------------------------------- gs_marketing
MARKETING = {
    "group": "gs_marketing", "group_label": "Global Status marketing",
    "group_description": "Landing pages, a content calendar and SEO settings. No seed data.",
    "lists": {
        "content_stage": [("idea", "Idea"), ("drafting", "Drafting"), ("review", "In review"), ("scheduled", "Scheduled"),
                          ("published", "Published"), ("dropped", "Dropped")],
        "content_channel": [("blog", "Blog / article"), ("newsletter", "Newsletter"), ("x", "X post"), ("video", "Video"),
                            ("landing", "Landing page"), ("press", "Press release"), ("event", "Event / webinar"), ("other", "Other")],
    },
    "node_types": {
        "gs_landing_page": {
            "label": "Landing page",
            "intro": "A public campaign page at /l/<machine name>: a headline, a short pitch and one clear button (a sign-up form, pricing or the app). Search engines see its title and description; it is listed in /sitemap.xml.",
            "checklist": ["One goal, one button", "Search description under 160 characters", "Link the campaign and add utm tags to the button"],
            "fields": [
                MN,
                ("field_headline", "string", "Headline", {"required": True}, H("The big line at the top. Say what they get.", "See every outage near you, live")),
                ("field_body_md", "string_long", "Pitch", {}, H("Two to five short paragraphs or a list (Markdown).", "Power, weather and traffic on one map.")),
                ("field_cta_label", "string", "Button text", {}, H("What the button says. Starts with a verb.", "Start free trial")),
                ("field_url", "link", "Button link", {"link_type": 17}, H("Where the button goes: /subscribe/<plan>, /go/<form> or the app, ideally with utm tags.", "/go/storm-briefing?utm_source=landing&utm_campaign=winter-storm")),
                ("field_campaign", "entity_reference", "Campaign", ref(["gs_campaign"]), H("The campaign this page belongs to, for reports.")),
                ("field_seo_title", "string", "Search title", {}, H("Title shown in search results and link previews. Empty uses the headline.", "Live outage map for emergency managers")),
                ("field_seo_description", "string", "Search description", {}, H("One or two sentences for search results and link previews, under 160 characters.", "Power, weather and traffic outages on one live map. Free for 14 days.")),
                ("field_noindex", "boolean", "Hide from search engines", {}, H("Tick for pages only reached from ads or email (adds noindex and leaves it out of the sitemap).")),
                ("field_hero_beats", "string_long", "Hero views", {}, H("Optional. Replaces the built-in globe views for this page, one per line: id | label | basemap | layers | lon, lat, range m, heading, pitch | caption | credit. Posters for new views need a bake (scripts/bake-landing-views.mjs); until then the hero shows the globe without a poster.", "storm | Storm track | marble | radar,hurricanes | -80, 25, 5500000, 0, -75 | Named storms and radar. | Storms: NOAA NHC")),
                STATUS, NOTES,
            ]},
        "gs_content_item": {
            "label": "Content calendar item",
            "intro": "One planned piece of marketing: a post, a newsletter, a video. The calendar list shows what is due next and who owns it. Private to marketing staff.",
            "checklist": ["Set a publish date and an owner", "Link the campaign", "Paste the live link once published"],
            "fields": [
                ("field_content_channel", "list_string", "Channel", {"list": "content_channel", "required": True}, H("Where it will be published.", "newsletter")),
                ("field_content_stage", "list_string", "Stage", {"list": "content_stage", "required": True, "default": "idea"}, H("How far along it is.", "drafting")),
                ("field_publish_on", "datetime", "Publish on", {}, H("The planned publish date and time (UTC). Overdue items show first.")),
                ("field_campaign", "entity_reference", "Campaign", ref(["gs_campaign"]), H("The campaign it supports.")),
                ("field_body_md", "string_long", "Brief or draft", {}, H("What it says, or a link to the draft (Markdown).", "Three tips for storm season, link to /l/winter-storm")),
                ("field_url", "link", "Live link", {}, H("Where it was published, once it is out.", "https://x.com/globalstatus/status/1")),
                OWNER, NOTES,
            ]},
    },
}

MODULES = {"gs_wiring": WIRING, "gs_support": SUPPORT, "gs_crm": CRM, "gs_billing": BILLING, "gs_marketing": MARKETING}
ALL_MIGRATIONS = {m for spec in MODULES.values() for m in spec.get("migrations", {})}
