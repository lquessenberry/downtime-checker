# Content and wiring

This section is everything that feeds the globe: content lists, layers, sources, pins, simulators, runtime wiring, and the structure those records sit on (content types, taxonomies, media).

Back to the [index](index.md).

## Content overview and media

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Content | `/admin/content` | All content, with tabs into the Global Status lists. | [png](shots/admin-content.png) |
| 200 | Files | `/admin/content/files` | Files. | [png](shots/admin-content-files.png) |
| 200 | Media | `/admin/content/media` | Media. | [png](shots/admin-content-media.png) |
| 200 | Media | `/admin/content/media-grid` | Media. | [png](shots/admin-content-media-grid.png) |
| 200 | Media | `/admin/content/media?type=All&status=All` | Media. | [png](shots/admin-content-media-type-All-status-All.png) |
| 404 | Page not found | `/admin/content/files/register` | Not found on staging (Page not found). | [png](shots/admin-content-files-register.png) |

## Content: layers

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Layers | `/admin/content/layers` | All globe layers; open one to rename, hide, or change group and credit. | [png](shots/admin-content-layers.png) |
| 200 | Create Layer | `/node/add/gs_layer` | Add form for Create Layer. Opened only; nothing was saved. | [png](shots/node-add-gs_layer.png) |
| 200 | Edit Layer NUKE SIMULATOR | `/node/4029/edit` | Edit form: Edit Layer NUKE SIMULATOR. Opened only; nothing was saved. | [png](shots/node-4029-edit.png) |
| 200 | Edit Layer DISEASE SIMULATOR | `/node/4030/edit` | Edit form: Edit Layer DISEASE SIMULATOR. Opened only; nothing was saved. | [png](shots/node-4030-edit.png) |
| 200 | Edit Layer CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR | `/node/4031/edit` | Edit form: Edit Layer CHEMICAL & BIOLOGICAL WEAPONS SIMULATOR. Opened only; nothing was saved. | [png](shots/node-4031-edit.png) |
| 200 | Edit Layer LIVE AIR TRAFFIC | `/node/544/edit` | Edit form: Edit Layer LIVE AIR TRAFFIC. Opened only; nothing was saved. | [png](shots/node-544-edit.png) |
| 200 | Edit Layer GLOBAL MARITIME TRAFFIC | `/node/545/edit` | Edit form: Edit Layer GLOBAL MARITIME TRAFFIC. Opened only; nothing was saved. | [png](shots/node-545-edit.png) |

## Content: data sources

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Data sources | `/admin/content/sources` | Upstream data sources the poller and layers use. | [png](shots/admin-content-sources.png) |
| 200 | Edit Data source content type | `/admin/structure/types/manage/gs_data_source` | Content type settings: Edit Data source content type. | [png](shots/admin-structure-types-manage-gs_data_source.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_data_source/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_data_source-permissions.png) |
| 200 | Create Data source | `/node/add/gs_data_source` | Add form for Create Data source. Opened only; nothing was saved. | [png](shots/node-add-gs_data_source.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_data_source/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_data_source-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_data_source/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_data_source-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_data_source/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_data_source-display.png) |
| 200 | Edit Data source Internet outages (IODA) | `/node/238/edit` | Edit form: Edit Data source Internet outages (IODA). Opened only; nothing was saved. | [png](shots/node-238-edit.png) |
| 200 | Edit Data source RIPE Atlas probes offline | `/node/239/edit` | Edit form: Edit Data source RIPE Atlas probes offline. Opened only; nothing was saved. | [png](shots/node-239-edit.png) |
| 200 | Edit Data source Grid scanner (host checks) | `/node/252/edit` | Edit form: Edit Data source Grid scanner (host checks). Opened only; nothing was saved. | [png](shots/node-252-edit.png) |
| 200 | Edit Data source Global disasters | `/node/258/edit` | Edit form: Edit Data source Global disasters. Opened only; nothing was saved. | [png](shots/node-258-edit.png) |
| 200 | Edit Data source Weather radar tiles | `/node/260/edit` | Edit form: Edit Data source Weather radar tiles. Opened only; nothing was saved. | [png](shots/node-260-edit.png) |

## Content: pins

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Pins | `/admin/content/pins` | Curated pins and historical events on the globe. | [png](shots/admin-content-pins.png) |
| 200 | Edit Pin / historical event content type | `/admin/structure/types/manage/gs_pin` | Content type settings: Edit Pin / historical event content type. | [png](shots/admin-structure-types-manage-gs_pin.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_pin/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_pin-permissions.png) |
| 200 | Create Pin / historical event | `/node/add/gs_pin` | Add form for Create Pin / historical event. Opened only; nothing was saved. | [png](shots/node-add-gs_pin.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_pin/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_pin-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_pin/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_pin-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_pin/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_pin-display.png) |
| 200 | Edit Pin / historical event United States | `/node/4032/edit` | Edit form: Edit Pin / historical event United States. Opened only; nothing was saved. | [png](shots/node-4032-edit.png) |
| 200 | Edit Pin / historical event Russia | `/node/4033/edit` | Edit form: Edit Pin / historical event Russia. Opened only; nothing was saved. | [png](shots/node-4033-edit.png) |
| 200 | Edit Pin / historical event United Kingdom | `/node/4034/edit` | Edit form: Edit Pin / historical event United Kingdom. Opened only; nothing was saved. | [png](shots/node-4034-edit.png) |
| 200 | Edit Pin / historical event France | `/node/4035/edit` | Edit form: Edit Pin / historical event France. Opened only; nothing was saved. | [png](shots/node-4035-edit.png) |
| 200 | Edit Pin / historical event China | `/node/4036/edit` | Edit form: Edit Pin / historical event China. Opened only; nothing was saved. | [png](shots/node-4036-edit.png) |

## Content: simulators

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Simulators | `/admin/content/simulators` | Disease, chemical, and weapons simulator entries. | [png](shots/admin-content-simulators.png) |
| 200 | Edit Simulator content type | `/admin/structure/types/manage/gs_simulator` | Content type settings: Edit Simulator content type. | [png](shots/admin-structure-types-manage-gs_simulator.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_simulator/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_simulator-permissions.png) |
| 200 | Create Simulator | `/node/add/gs_simulator` | Add form for Create Simulator. Opened only; nothing was saved. | [png](shots/node-add-gs_simulator.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_simulator/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_simulator-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_simulator/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_simulator-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_simulator/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_simulator-display.png) |
| 200 | Edit Simulator Bubonic plague | `/node/3948/edit` | Edit form: Edit Simulator Bubonic plague. Opened only; nothing was saved. | [png](shots/node-3948-edit.png) |
| 200 | Edit Simulator Ebola virus disease | `/node/3949/edit` | Edit form: Edit Simulator Ebola virus disease. Opened only; nothing was saved. | [png](shots/node-3949-edit.png) |
| 200 | Edit Simulator COVID-19 | `/node/3950/edit` | Edit form: Edit Simulator COVID-19. Opened only; nothing was saved. | [png](shots/node-3950-edit.png) |
| 200 | Edit Simulator 1918 influenza pandemic (H1N1) | `/node/3951/edit` | Edit form: Edit Simulator 1918 influenza pandemic (H1N1). Opened only; nothing was saved. | [png](shots/node-3951-edit.png) |
| 200 | Edit Simulator Measles | `/node/3952/edit` | Edit form: Edit Simulator Measles. Opened only; nothing was saved. | [png](shots/node-3952-edit.png) |

## Content: wiring and runtime

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Wiring | `/admin/content/wiring` | Runtime wiring: basemaps, endpoints, jobs, flags, feeds, playlists, streams, UI text, grid targets, resources. | [png](shots/admin-content-wiring.png) |
| 200 | Edit Provider / designator content type | `/admin/structure/types/manage/gs_provider` | Content type settings: Edit Provider / designator content type. | [png](shots/admin-structure-types-manage-gs_provider.png) |
| 200 | Edit Basemap / imagery content type | `/admin/structure/types/manage/gs_basemap` | Content type settings: Edit Basemap / imagery content type. | [png](shots/admin-structure-types-manage-gs_basemap.png) |
| 200 | Edit API endpoint content type | `/admin/structure/types/manage/gs_endpoint` | Content type settings: Edit API endpoint content type. | [png](shots/admin-structure-types-manage-gs_endpoint.png) |
| 200 | Edit Feature flag content type | `/admin/structure/types/manage/gs_feature_flag` | Content type settings: Edit Feature flag content type. | [png](shots/admin-structure-types-manage-gs_feature_flag.png) |
| 200 | Edit News / RSS feed content type | `/admin/structure/types/manage/gs_feed` | Content type settings: Edit News / RSS feed content type. | [png](shots/admin-structure-types-manage-gs_feed.png) |
| 200 | Edit Grid scanner target content type | `/admin/structure/types/manage/gs_grid_target` | Content type settings: Edit Grid scanner target content type. | [png](shots/admin-structure-types-manage-gs_grid_target.png) |
| 200 | Edit Job / cron / runner content type | `/admin/structure/types/manage/gs_job` | Content type settings: Edit Job / cron / runner content type. | [png](shots/admin-structure-types-manage-gs_job.png) |
| 200 | Edit Station playlist content type | `/admin/structure/types/manage/gs_playlist` | Content type settings: Edit Station playlist content type. | [png](shots/admin-structure-types-manage-gs_playlist.png) |
| 200 | Edit Resource (library) content type | `/admin/structure/types/manage/gs_resource` | Content type settings: Edit Resource (library) content type. | [png](shots/admin-structure-types-manage-gs_resource.png) |
| 200 | Edit Stream / receiver content type | `/admin/structure/types/manage/gs_stream` | Content type settings: Edit Stream / receiver content type. | [png](shots/admin-structure-types-manage-gs_stream.png) |
| 200 | Edit UI text content type | `/admin/structure/types/manage/gs_ui_string` | Content type settings: Edit UI text content type. | [png](shots/admin-structure-types-manage-gs_ui_string.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_endpoint/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_endpoint-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_basemap/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_basemap-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_feature_flag/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_feature_flag-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_grid_target/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_grid_target-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_job/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_job-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_feed/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_feed-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_provider/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_provider-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_resource/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_resource-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_playlist/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_playlist-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_stream/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_stream-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_ui_string/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_ui_string-permissions.png) |
| 200 | Create Provider / designator | `/node/add/gs_provider` | Add form for Create Provider / designator. Opened only; nothing was saved. | [png](shots/node-add-gs_provider.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_provider/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_provider-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_provider/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_provider-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_provider/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_provider-display.png) |
| 200 | Create Basemap / imagery | `/node/add/gs_basemap` | Add form for Create Basemap / imagery. Opened only; nothing was saved. | [png](shots/node-add-gs_basemap.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_basemap/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_basemap-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_basemap/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_basemap-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_basemap/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_basemap-display.png) |
| 200 | Create API endpoint | `/node/add/gs_endpoint` | Add form for Create API endpoint. Opened only; nothing was saved. | [png](shots/node-add-gs_endpoint.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_endpoint/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_endpoint-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_endpoint/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_endpoint-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_endpoint/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_endpoint-display.png) |
| 200 | Create Feature flag | `/node/add/gs_feature_flag` | Add form for Create Feature flag. Opened only; nothing was saved. | [png](shots/node-add-gs_feature_flag.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feature_flag/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feature_flag-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feature_flag/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feature_flag-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feature_flag/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feature_flag-display.png) |
| 200 | Create News / RSS feed | `/node/add/gs_feed` | Add form for Create News / RSS feed. Opened only; nothing was saved. | [png](shots/node-add-gs_feed.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feed/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feed-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feed/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feed-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_feed/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_feed-display.png) |
| 200 | Create Grid scanner target | `/node/add/gs_grid_target` | Add form for Create Grid scanner target. Opened only; nothing was saved. | [png](shots/node-add-gs_grid_target.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_grid_target/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_grid_target-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_grid_target/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_grid_target-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_grid_target/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_grid_target-display.png) |
| 200 | Create Job / cron / runner | `/node/add/gs_job` | Add form for Create Job / cron / runner. Opened only; nothing was saved. | [png](shots/node-add-gs_job.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_job/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_job-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_job/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_job-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_job/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_job-display.png) |
| 200 | Create Station playlist | `/node/add/gs_playlist` | Add form for Create Station playlist. Opened only; nothing was saved. | [png](shots/node-add-gs_playlist.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_playlist/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_playlist-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_playlist/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_playlist-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_playlist/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_playlist-display.png) |
| 200 | Create Resource (library) | `/node/add/gs_resource` | Add form for Create Resource (library). Opened only; nothing was saved. | [png](shots/node-add-gs_resource.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_resource/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_resource-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_resource/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_resource-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_resource/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_resource-display.png) |
| 200 | Create Stream / receiver | `/node/add/gs_stream` | Add form for Create Stream / receiver. Opened only; nothing was saved. | [png](shots/node-add-gs_stream.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_stream/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_stream-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_stream/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_stream-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_stream/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_stream-display.png) |
| 200 | Create UI text | `/node/add/gs_ui_string` | Add form for Create UI text. Opened only; nothing was saved. | [png](shots/node-add-gs_ui_string.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ui_string/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ui_string-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ui_string/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ui_string-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ui_string/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ui_string-display.png) |

## Structure: content types

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Content types | `/admin/structure/types` | Content types. | [png](shots/admin-structure-types.png) |
| 200 | Edit Layer content type | `/admin/structure/types/manage/gs_layer` | Content type settings: Edit Layer content type. | [png](shots/admin-structure-types-manage-gs_layer.png) |
| 200 | Add content type | `/admin/structure/types/add` | Add content type. | [png](shots/admin-structure-types-add.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_layer/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_layer-permissions.png) |
| 200 | Manage fields | `/admin/structure/types/manage/gs_layer/fields` | Field UI for the Layer content type (enabled in PR #293). | [png](shots/admin-structure-types-manage-gs_layer-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_layer/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_layer-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_layer/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_layer-display.png) |
| 200 | Add content item | `/node/add` | Add content item. | [png](shots/node-add.png) |

## Structure: taxonomies

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Taxonomy | `/admin/structure/taxonomy` | Taxonomy. | [png](shots/admin-structure-taxonomy.png) |
| 200 | Language | `/admin/structure/taxonomy/manage/gs_language/overview` | Vocabulary: Language. | [png](shots/admin-structure-taxonomy-manage-gs_language-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_language` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_language.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_language/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_language-overview-add.png) |
| 200 | Layer group | `/admin/structure/taxonomy/manage/gs_layer_group/overview` | Vocabulary: Layer group. | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_layer_group` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_layer_group.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_layer_group/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview-add.png) |
| 200 | License | `/admin/structure/taxonomy/manage/gs_license/overview` | Vocabulary: License. | [png](shots/admin-structure-taxonomy-manage-gs_license-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_license` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_license.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_license/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_license-overview-add.png) |
| 200 | Region | `/admin/structure/taxonomy/manage/gs_region/overview` | Vocabulary: Region. | [png](shots/admin-structure-taxonomy-manage-gs_region-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_region` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_region.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_region/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_region-overview-add.png) |
| 200 | Topic | `/admin/structure/taxonomy/manage/gs_topic/overview` | Vocabulary: Topic. | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_topic` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_topic.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_topic/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview-add.png) |
| 200 | Add vocabulary | `/admin/structure/taxonomy/add` | Add vocabulary. | [png](shots/admin-structure-taxonomy-add.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_language/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_language-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_language/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_language-overview-permissions.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_layer_group/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_layer_group/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview-permissions.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_license/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_license-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_license/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_license-overview-permissions.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_region/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_region-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_region/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_region-overview-permissions.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_topic/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_topic-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_topic/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview-permissions.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_language/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_language-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_language/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_language-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_language/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_language-overview-fields.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_layer_group/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_layer_group/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_layer_group/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_layer_group-overview-fields.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_license/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_license-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_license/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_license-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_license/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_license-overview-fields.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_region/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_region-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_region/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_region-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_region/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_region-overview-fields.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_topic/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_topic/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_topic/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_topic-overview-fields.png) |
| 200 | Edit term | `/taxonomy/term/6/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-6-edit.png) |
| 200 | Edit term | `/taxonomy/term/8/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-8-edit.png) |
| 200 | Edit term | `/taxonomy/term/1/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-1-edit.png) |
| 200 | Edit term | `/taxonomy/term/3/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-3-edit.png) |
| 200 | Edit term | `/taxonomy/term/4/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-4-edit.png) |
| 200 | Edit term | `/taxonomy/term/317/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-317-edit.png) |
| 200 | Edit term | `/taxonomy/term/318/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-318-edit.png) |
| 200 | Edit term | `/taxonomy/term/319/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-319-edit.png) |
| 200 | Edit term | `/taxonomy/term/320/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-320-edit.png) |
| 200 | Edit term | `/taxonomy/term/321/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-321-edit.png) |
| 200 | Edit term | `/taxonomy/term/350/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-350-edit.png) |
| 200 | Edit term | `/taxonomy/term/355/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-355-edit.png) |
| 200 | Edit term | `/taxonomy/term/345/edit` | Edit vocabulary term (Edit term). Opened only; nothing was saved. | [png](shots/taxonomy-term-345-edit.png) |

## Structure: media

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Media types | `/admin/structure/media` | Media types. | [png](shots/admin-structure-media.png) |
| 200 | Add media type | `/admin/structure/media/add` | Add media type. | [png](shots/admin-structure-media-add.png) |
| 200 | Add media item | `/media/add` | Add media item. | [png](shots/media-add.png) |
