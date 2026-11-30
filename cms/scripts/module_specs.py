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
                ("field_cadence_seconds", "integer", "Cadence (seconds)", {"min": 0}, H("How often the job runs, in seconds. Leave empty for cron-expression schedules.", 300, "The CMS refuses anything below the job's minimum: 300 s for every poller, 900 s for military aircraft and GPS jamming.")),
                ("field_min_cadence_seconds", "integer", "Minimum cadence (seconds)", {"min": 300}, H("The fastest this job may ever run. Set by policy; only raise it.", 900)),
                ("field_request_budget", "integer", "Request budget per day", {"min": 0}, H("The most upstream requests a day this job may make. adsb.lol allows about 500.", 500)),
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

MODULES = {"gs_wiring": WIRING, "gs_support": SUPPORT}
ALL_MIGRATIONS = {m for spec in MODULES.values() for m in spec.get("migrations", {})}
