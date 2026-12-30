# Site setup

The rest of the admin: the dashboard and menus, appearance, modules, configuration, people, reports, blocks and migrations. Revision 2 adds Field UI, Views UI, Menu UI, Help, Configuration synchronization, Search API, and the Tours list. The two reports that crashed with a 500 on v15 (access denied and page not found) now load.

Back to the [index](index.md).

## Admin overview

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Administration | `/admin` | Admin overview: the seven main menu tiles (Content, Structure, Appearance, Extend, Configuration, People, Reports). | [png](shots/admin.png) |
| 200 | Administration | `/admin/index` | Complete list of every admin task, grouped the same way as the toolbar. | [png](shots/admin-index.png) |
| 200 | admin | `/admin/compact/on` | Admin compact-mode toggle for the current user (restored off after the tour). | [png](shots/admin-compact-on.png) |
| 200 | admin | `/admin/compact/off` | Admin compact-mode toggle for the current user (restored off after the tour). | [png](shots/admin-compact-off.png) |

## Structure

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Structure | `/admin/structure` | Structure. | [png](shots/admin-structure.png) |
| 200 | Views | `/admin/structure/views` | Views UI: every listing and dashboard view on this CMS (enabled in PR #293). | [png](shots/admin-structure-views.png) |
| 200 | Menus | `/admin/structure/menu` | Menu UI: Administration, Main, Footer, Account and Tools (enabled in PR #293). | [png](shots/admin-structure-menu.png) |
| 404 | Page not found | `/admin/structure/display-modes` | Not found on staging (Page not found). | [png](shots/admin-structure-display-modes.png) |
| 404 | Page not found | `/admin/structure/display-modes/form` | Not found on staging (Page not found). | [png](shots/admin-structure-display-modes-form.png) |
| 404 | Page not found | `/admin/structure/display-modes/view` | Not found on staging (Page not found). | [png](shots/admin-structure-display-modes-view.png) |
| 404 | Page not found | `/admin/structure/migrations` | Not found on staging (Page not found). | [png](shots/admin-structure-migrations.png) |
| 404 | Page not found | `/admin/structure/search-api` | Not found on staging (Page not found). | [png](shots/admin-structure-search-api.png) |
| 404 | Page not found | `/admin/structure/comment` | Not found on staging (Page not found). | [png](shots/admin-structure-comment.png) |
| 200 | Edit menu Administration | `/admin/structure/menu/manage/admin` | The Administration menu that drives the left sidebar. | [png](shots/admin-structure-menu-manage-admin.png) |
| 404 | Page not found | `/admin/structure/menu/manage/main` | Not found on staging (Page not found). | [png](shots/admin-structure-menu-manage-main.png) |
| 404 | Page not found | `/admin/structure/menu/manage/footer` | Not found on staging (Page not found). | [png](shots/admin-structure-menu-manage-footer.png) |
| 404 | Page not found | `/admin/structure/menu/manage/account` | Not found on staging (Page not found). | [png](shots/admin-structure-menu-manage-account.png) |
| 404 | Page not found | `/admin/structure/menu/manage/tools` | Not found on staging (Page not found). | [png](shots/admin-structure-menu-manage-tools.png) |
| 200 | Add view | `/admin/structure/views/add` | Add a new view. The walkthrough did not save a view. | [png](shots/admin-structure-views-add.png) |

## Appearance

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Appearance | `/admin/appearance` | Appearance. | [png](shots/admin-appearance.png) |
| 200 | Appearance settings | `/admin/appearance/settings` | Appearance settings. | [png](shots/admin-appearance-settings.png) |
| 200 | Global Status Admin | `/admin/appearance/settings/gs_admin` | Global Status Admin. | [png](shots/admin-appearance-settings-gs_admin.png) |
| 200 | Stark | `/admin/appearance/settings/stark` | Stark. | [png](shots/admin-appearance-settings-stark.png) |
| 404 | Page not found | `/admin/appearance/settings/olivero` | Not found on staging (Page not found). | [png](shots/admin-appearance-settings-olivero.png) |
| 404 | Page not found | `/admin/appearance/settings/claro` | Not found on staging (Page not found). | [png](shots/admin-appearance-settings-claro.png) |

## Extend

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Extend | `/admin/modules` | Extend. | [png](shots/admin-modules.png) |
| 200 | Uninstall | `/admin/modules/uninstall` | Uninstall. | [png](shots/admin-modules-uninstall.png) |
| 200 | Are you sure you want to delete all content items? | `/admin/modules/uninstall/entity/node` | Are you sure you want to delete all content items?. | [png](shots/admin-modules-uninstall-entity-node.png) |
| 200 | Are you sure you want to delete all taxonomy terms? | `/admin/modules/uninstall/entity/taxonomy_term` | Are you sure you want to delete all taxonomy terms?. | [png](shots/admin-modules-uninstall-entity-taxonomy_term.png) |

## Configuration

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Configuration | `/admin/config` | Configuration. | [png](shots/admin-config.png) |
| 200 | System | `/admin/config/system` | System. | [png](shots/admin-config-system.png) |
| 200 | Basic site settings | `/admin/config/system/site-information` | Basic site settings. | [png](shots/admin-config-system-site-information.png) |
| 200 | Cron | `/admin/config/system/cron` | Cron. | [png](shots/admin-config-system-cron.png) |
| 404 | Page not found | `/admin/config/system/maintenance` | Not found on staging (Page not found). | [png](shots/admin-config-system-maintenance.png) |
| 404 | Page not found | `/admin/config/system/actions` | Not found on staging (Page not found). | [png](shots/admin-config-system-actions.png) |
| 200 | Content authoring | `/admin/config/content` | Content authoring. | [png](shots/admin-config-content.png) |
| 200 | Text formats and editors | `/admin/config/content/formats` | Text formats and editors. | [png](shots/admin-config-content-formats.png) |
| 200 | Add text format | `/admin/config/content/formats/add` | Add text format. | [png](shots/admin-config-content-formats-add.png) |
| 200 | Development | `/admin/config/development` | Development. | [png](shots/admin-config-development.png) |
| 200 | Performance | `/admin/config/development/performance` | Performance. | [png](shots/admin-config-development-performance.png) |
| 200 | Logging and errors | `/admin/config/development/logging` | Logging and errors. | [png](shots/admin-config-development-logging.png) |
| 200 | Synchronize | `/admin/config/development/configuration` | Configuration synchronization (the Config module, enabled in PR #293). Read-only in this tour. | [png](shots/admin-config-development-configuration.png) |
| 200 | Media | `/admin/config/media` | Media. | [png](shots/admin-config-media.png) |
| 200 | File system | `/admin/config/media/file-system` | File system. | [png](shots/admin-config-media-file-system.png) |
| 200 | Image styles | `/admin/config/media/image-styles` | Image styles. | [png](shots/admin-config-media-image-styles.png) |
| 200 | Image toolkit | `/admin/config/media/image-toolkit` | Image toolkit. | [png](shots/admin-config-media-image-toolkit.png) |
| 200 | Media settings | `/admin/config/media/media-settings` | Media settings. | [png](shots/admin-config-media-media-settings.png) |
| 200 | People | `/admin/config/people` | People. | [png](shots/admin-config-people.png) |
| 200 | Account settings | `/admin/config/people/accounts` | Account settings. | [png](shots/admin-config-people-accounts.png) |
| 404 | Page not found | `/admin/config/people/simple_oauth` | Not found on staging (Page not found). | [png](shots/admin-config-people-simple_oauth.png) |
| 200 | Region and language | `/admin/config/regional` | Region and language. | [png](shots/admin-config-regional.png) |
| 200 | Regional settings | `/admin/config/regional/settings` | Regional settings. | [png](shots/admin-config-regional-settings.png) |
| 200 | Date and time formats | `/admin/config/regional/date-time` | Date and time formats. | [png](shots/admin-config-regional-date-time.png) |
| 403 | Access denied | `/admin/config/search` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-config-search.png) |
| 200 | Web services | `/admin/config/services` | Web services. | [png](shots/admin-config-services.png) |
| 404 | Page not found | `/admin/config/services/rss-publishing` | Not found on staging (Page not found). | [png](shots/admin-config-services-rss-publishing.png) |
| 200 | JSON:API | `/admin/config/services/jsonapi` | JSON:API. | [png](shots/admin-config-services-jsonapi.png) |
| 404 | Page not found | `/admin/config/services/consumer` | Not found on staging (Page not found). | [png](shots/admin-config-services-consumer.png) |
| 404 | Page not found | `/admin/config/services/jsonapi-extras` | Not found on staging (Page not found). | [png](shots/admin-config-services-jsonapi-extras.png) |
| 403 | Access denied | `/admin/config/user-interface` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-config-user-interface.png) |
| 404 | Page not found | `/admin/config/user-interface/shortcut` | Not found on staging (Page not found). | [png](shots/admin-config-user-interface-shortcut.png) |
| 403 | Access denied | `/admin/config/workflow` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-config-workflow.png) |
| 200 | Search API | `/admin/config/search/search-api` | Search API servers and indexes (search_api + search_api_db, enabled in PR #293). | [png](shots/admin-config-search-search-api.png) |
| 200 | Plain text | `/admin/config/content/formats/manage/plain_text` | Plain text. | [png](shots/admin-config-content-formats-manage-plain_text.png) |
| 200 | Development settings | `/admin/config/development/settings` | Development settings. | [png](shots/admin-config-development-settings.png) |
| 200 | Maintenance mode | `/admin/config/development/maintenance` | Maintenance mode. | [png](shots/admin-config-development-maintenance.png) |
| 200 | Media Library settings | `/admin/config/media/media-library` | Media Library settings. | [png](shots/admin-config-media-media-library.png) |
| 200 | Add image style | `/admin/config/media/image-styles/add` | Add image style. | [png](shots/admin-config-media-image-styles-add.png) |
| 200 | Edit style Large (480×480) | `/admin/config/media/image-styles/manage/large` | Edit style Large (480×480). | [png](shots/admin-config-media-image-styles-manage-large.png) |
| 200 | Are you sure you want to apply the updated Large (480×480) image effect to all images? | `/admin/config/media/image-styles/manage/large/flush` | Are you sure you want to apply the updated Large (480×480) image effect to all images?. | [png](shots/admin-config-media-image-styles-manage-large-flush.png) |
| 200 | Edit style Media Library thumbnail (220×220) | `/admin/config/media/image-styles/manage/media_library` | Edit style Media Library thumbnail (220×220). | [png](shots/admin-config-media-image-styles-manage-media_library.png) |
| 200 | Are you sure you want to apply the updated Media Library thumbnail (220×220) image effect to all images? | `/admin/config/media/image-styles/manage/media_library/flush` | Are you sure you want to apply the updated Media Library thumbnail (220×220) image effect to all images?. | [png](shots/admin-config-media-image-styles-manage-media_library-flush.png) |
| 200 | Edit style Medium (220×220) | `/admin/config/media/image-styles/manage/medium` | Edit style Medium (220×220). | [png](shots/admin-config-media-image-styles-manage-medium.png) |
| 200 | Are you sure you want to apply the updated Medium (220×220) image effect to all images? | `/admin/config/media/image-styles/manage/medium/flush` | Are you sure you want to apply the updated Medium (220×220) image effect to all images?. | [png](shots/admin-config-media-image-styles-manage-medium-flush.png) |
| 200 | Edit style Thumbnail (100×100) | `/admin/config/media/image-styles/manage/thumbnail` | Edit style Thumbnail (100×100). | [png](shots/admin-config-media-image-styles-manage-thumbnail.png) |
| 200 | Are you sure you want to apply the updated Thumbnail (100×100) image effect to all images? | `/admin/config/media/image-styles/manage/thumbnail/flush` | Are you sure you want to apply the updated Thumbnail (100×100) image effect to all images?. | [png](shots/admin-config-media-image-styles-manage-thumbnail-flush.png) |
| 200 | Edit style Wide (1090) | `/admin/config/media/image-styles/manage/wide` | Edit style Wide (1090). | [png](shots/admin-config-media-image-styles-manage-wide.png) |
| 200 | Are you sure you want to apply the updated Wide (1090) image effect to all images? | `/admin/config/media/image-styles/manage/wide/flush` | Are you sure you want to apply the updated Wide (1090) image effect to all images?. | [png](shots/admin-config-media-image-styles-manage-wide-flush.png) |
| 200 | Add date format | `/admin/config/regional/date-time/formats/add` | Add date format. | [png](shots/admin-config-regional-date-time-formats-add.png) |
| 200 | Edit date format | `/admin/config/regional/date-time/formats/manage/long` | Edit date format. | [png](shots/admin-config-regional-date-time-formats-manage-long.png) |
| 200 | Edit date format | `/admin/config/regional/date-time/formats/manage/medium` | Edit date format. | [png](shots/admin-config-regional-date-time-formats-manage-medium.png) |
| 200 | Edit date format | `/admin/config/regional/date-time/formats/manage/short` | Edit date format. | [png](shots/admin-config-regional-date-time-formats-manage-short.png) |
| 200 | Menu Linkset Settings | `/admin/config/services/linkset` | Menu Linkset Settings. | [png](shots/admin-config-services-linkset.png) |
| 200 | Tours | `/admin/config/user-interface/tour` | Tour config entities, including the 14 Global Status tours and the contrib Search API / tip-edit tours. | [png](shots/admin-config-user-interface-tour.png) |

## People

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | People | `/admin/people` | People. | [png](shots/admin-people.png) |
| 200 | Permissions | `/admin/people/permissions` | All roles and what each may do. | [png](shots/admin-people-permissions.png) |
| 200 | Roles | `/admin/people/roles` | Role list, including Global Status staff roles. | [png](shots/admin-people-roles.png) |
| 200 | Add role | `/admin/people/roles/add` | Add role. | [png](shots/admin-people-roles-add.png) |
| 200 | Add user | `/admin/people/create` | Add user. | [png](shots/admin-people-create.png) |
| 200 | Role settings | `/admin/people/role-settings` | Role settings. | [png](shots/admin-people-role-settings.png) |
| 200 | Edit role | `/admin/people/roles/manage/anonymous` | Edit role. | [png](shots/admin-people-roles-manage-anonymous.png) |
| 200 | Edit role | `/admin/people/permissions/anonymous` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-anonymous.png) |
| 200 | Edit role | `/admin/people/roles/manage/authenticated` | Edit role. | [png](shots/admin-people-roles-manage-authenticated.png) |
| 200 | Edit role | `/admin/people/permissions/authenticated` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-authenticated.png) |
| 200 | Edit role | `/admin/people/roles/manage/gs_support_agent` | Edit role. | [png](shots/admin-people-roles-manage-gs_support_agent.png) |
| 200 | Edit role | `/admin/people/permissions/gs_support_agent` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-gs_support_agent.png) |
| 200 | Edit role | `/admin/people/roles/manage/gs_crm_manager` | Edit role. | [png](shots/admin-people-roles-manage-gs_crm_manager.png) |
| 200 | Edit role | `/admin/people/permissions/gs_crm_manager` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-gs_crm_manager.png) |
| 200 | Edit role | `/admin/people/roles/manage/gs_marketer` | Edit role. | [png](shots/admin-people-roles-manage-gs_marketer.png) |
| 200 | Edit role | `/admin/people/permissions/gs_marketer` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-gs_marketer.png) |
| 200 | Edit role | `/admin/people/roles/manage/gs_billing_manager` | Edit role. | [png](shots/admin-people-roles-manage-gs_billing_manager.png) |
| 200 | Edit role | `/admin/people/permissions/gs_billing_manager` | Permissions for this bundle or role (Edit role). | [png](shots/admin-people-permissions-gs_billing_manager.png) |

## Reports

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Reports | `/admin/reports` | Reports. | [png](shots/admin-reports.png) |
| 200 | Status report | `/admin/reports/status` | Status report. | [png](shots/admin-reports-status.png) |
| 200 | Recent log messages | `/admin/reports/dblog` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog.png) |
| 404 | Page not found | `/admin/reports/fields` | Not found on staging (Page not found). | [png](shots/admin-reports-fields.png) |
| 200 | Available updates | `/admin/reports/updates` | Available updates. | [png](shots/admin-reports-updates.png) |
| 200 | Top 'access denied' errors | `/admin/reports/access-denied` | Top access-denied errors. This page returned HTTP 500 on v15; fixed in PR #293. | [png](shots/admin-reports-access-denied.png) |
| 200 | Top 'page not found' errors | `/admin/reports/page-not-found` | Top page-not-found errors. This page returned HTTP 500 on v15; fixed in PR #293. | [png](shots/admin-reports-page-not-found.png) |
| 200 | Migration messages | `/admin/reports/migration-messages` | Migration messages. | [png](shots/admin-reports-migration-messages.png) |
| 403 | Access denied | `/admin/reports/updates/check` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-reports-updates-check.png) |
| 200 | Update Status settings | `/admin/reports/updates/settings` | Update Status settings. | [png](shots/admin-reports-updates-settings.png) |
| 200 | Are you sure you want to rebuild the permissions on site content? | `/admin/reports/status/rebuild` | Are you sure you want to rebuild the permissions on site content?. | [png](shots/admin-reports-status-rebuild.png) |
| 200 | Details | `/admin/reports/dblog/event/247` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-247.png) |
| 200 | Details | `/admin/reports/dblog/event/246` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-246.png) |
| 200 | Details | `/admin/reports/dblog/event/245` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-245.png) |
| 200 | Details | `/admin/reports/dblog/event/244` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-244.png) |
| 200 | Details | `/admin/reports/dblog/event/243` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-243.png) |
| 200 | Details | `/admin/reports/dblog/event/242` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-242.png) |
| 200 | Details | `/admin/reports/dblog/event/241` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-241.png) |
| 200 | Details | `/admin/reports/dblog/event/240` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-240.png) |
| 200 | Details | `/admin/reports/dblog/event/239` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-239.png) |
| 200 | Details | `/admin/reports/dblog/event/238` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-238.png) |
| 200 | Details | `/admin/reports/dblog/event/237` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-237.png) |
| 200 | Details | `/admin/reports/dblog/event/236` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-236.png) |
| 200 | Details | `/admin/reports/dblog/event/235` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-235.png) |
| 200 | Details | `/admin/reports/dblog/event/234` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-234.png) |
| 200 | Details | `/admin/reports/dblog/event/233` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-233.png) |
| 200 | Details | `/admin/reports/dblog/event/232` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-232.png) |
| 200 | Details | `/admin/reports/dblog/event/231` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-231.png) |
| 200 | Details | `/admin/reports/dblog/event/230` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-230.png) |
| 200 | Details | `/admin/reports/dblog/event/229` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-229.png) |
| 200 | Details | `/admin/reports/dblog/event/228` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-228.png) |
| 200 | Details | `/admin/reports/dblog/event/227` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-227.png) |
| 200 | Details | `/admin/reports/dblog/event/226` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-226.png) |
| 200 | Details | `/admin/reports/dblog/event/225` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-225.png) |
| 200 | Details | `/admin/reports/dblog/event/224` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-224.png) |
| 200 | Details | `/admin/reports/dblog/event/223` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-223.png) |
| 200 | Details | `/admin/reports/dblog/event/222` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-222.png) |
| 200 | Details | `/admin/reports/dblog/event/221` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-221.png) |
| 200 | Details | `/admin/reports/dblog/event/220` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-220.png) |
| 200 | Details | `/admin/reports/dblog/event/219` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-219.png) |
| 200 | Details | `/admin/reports/dblog/event/218` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-218.png) |
| 200 | Details | `/admin/reports/dblog/event/217` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-217.png) |
| 200 | Details | `/admin/reports/dblog/event/216` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-216.png) |
| 200 | Details | `/admin/reports/dblog/event/215` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-215.png) |
| 200 | Details | `/admin/reports/dblog/event/214` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-214.png) |
| 200 | Details | `/admin/reports/dblog/event/213` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-213.png) |
| 200 | Details | `/admin/reports/dblog/event/212` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-212.png) |
| 200 | Details | `/admin/reports/dblog/event/211` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-211.png) |
| 200 | Details | `/admin/reports/dblog/event/210` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-210.png) |
| 200 | Details | `/admin/reports/dblog/event/209` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-209.png) |
| 200 | Details | `/admin/reports/dblog/event/208` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-208.png) |
| 200 | Details | `/admin/reports/dblog/event/207` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-207.png) |
| 200 | Details | `/admin/reports/dblog/event/206` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-206.png) |
| 200 | Details | `/admin/reports/dblog/event/205` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-205.png) |
| 200 | Details | `/admin/reports/dblog/event/204` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-204.png) |
| 200 | Details | `/admin/reports/dblog/event/203` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-203.png) |
| 200 | Details | `/admin/reports/dblog/event/202` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-202.png) |
| 200 | Details | `/admin/reports/dblog/event/201` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-201.png) |
| 200 | Details | `/admin/reports/dblog/event/200` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-200.png) |
| 200 | Details | `/admin/reports/dblog/event/199` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-199.png) |
| 200 | Details | `/admin/reports/dblog/event/198` | Recent log messages, or one log event. Emails and IPs were masked in the screenshot. | [png](shots/admin-reports-dblog-event-198.png) |
| 200 | Help | `/admin/help` | Drupal Help, including topics shipped with Tour and the Global Status modules (enabled in PR #293). | [png](shots/admin-help.png) |
| 404 | Page not found | `/admin/reports/help` | Not found on staging (Page not found). | [png](shots/admin-reports-help.png) |
| 404 | Page not found | `/admin/help/gs_core` | Not found on staging (Page not found). | [png](shots/admin-help-gs_core.png) |
| 404 | Page not found | `/admin/help/gs_wiring` | Not found on staging (Page not found). | [png](shots/admin-help-gs_wiring.png) |
| 404 | Page not found | `/admin/help/gs_billing` | Not found on staging (Page not found). | [png](shots/admin-help-gs_billing.png) |
| 404 | Page not found | `/admin/help/gs_crm` | Not found on staging (Page not found). | [png](shots/admin-help-gs_crm.png) |
| 404 | Page not found | `/admin/help/gs_support` | Not found on staging (Page not found). | [png](shots/admin-help-gs_support.png) |
| 404 | Page not found | `/admin/help/gs_privacy` | Not found on staging (Page not found). | [png](shots/admin-help-gs_privacy.png) |
| 404 | Page not found | `/admin/help/gs_admin_ux` | Not found on staging (Page not found). | [png](shots/admin-help-gs_admin_ux.png) |

## Structure: blocks

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Block layout | `/admin/structure/block` | Block layout or block configuration (Block layout). | [png](shots/admin-structure-block.png) |
| 200 | Block layout | `/admin/structure/block/list/gs_admin` | Block layout or block configuration (Block layout). | [png](shots/admin-structure-block-list-gs_admin.png) |
| 200 | Place block | `/admin/structure/block/library/stark` | Block layout or block configuration (Place block). | [png](shots/admin-structure-block-library-stark.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_tools` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_tools.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_tools/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_tools-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_admin` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_admin.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_admin/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_admin-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_page_title` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_page_title.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_page_title/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_page_title-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_local_tasks` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_local_tasks.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_local_tasks/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_local_tasks-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_local_actions` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_local_actions.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_local_actions/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_local_actions-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_branding` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_branding.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_branding/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_branding-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/stark_messages` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-stark_messages.png) |
| 403 | Access denied | `/admin/structure/block/manage/stark_messages/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-stark_messages-disable.png) |
| 200 | Place block | `/admin/structure/block/library/gs_admin` | Block layout or block configuration (Place block). | [png](shots/admin-structure-block-library-gs_admin.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_admin_menu` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_admin_menu.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_admin_menu/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_admin_menu-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_breadcrumbs` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_breadcrumbs.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_breadcrumbs/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_breadcrumbs-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_page_title` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_page_title.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_page_title/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_page_title-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_local_actions` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_local_actions.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_local_actions/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_local_actions-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_local_tasks` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_local_tasks.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_local_tasks/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_local_tasks-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_messages` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_messages.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_messages/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_messages-disable.png) |
| 200 | Configure block | `/admin/structure/block/manage/gs_admin_content` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-manage-gs_admin_content.png) |
| 403 | Access denied | `/admin/structure/block/manage/gs_admin_content/disable` | Access denied on staging (the link is shown but this account cannot open it, or it is a GET of a write action). | [png](shots/admin-structure-block-manage-gs_admin_content-disable.png) |
| 200 | Configure block | `/admin/structure/block/add/page_title_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-page_title_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/local_actions_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-local_actions_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/local_tasks_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-local_tasks_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/user_login_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-user_login_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/views_block%3Acontent_recent-block_1/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-views_block-3Acontent_recent-block_1-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/views_block%3Awho_s_online-who_s_online_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-views_block-3Awho_s_online-who_s_online_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_menu_block%3Aadmin/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_menu_block-3Aadmin-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_menu_block%3Afooter/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_menu_block-3Afooter-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_menu_block%3Amain/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_menu_block-3Amain-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_menu_block%3Atools/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_menu_block-3Atools-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_menu_block%3Aaccount/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_menu_block-3Aaccount-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_breadcrumb_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_breadcrumb_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_clear_cache_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_clear_cache_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_main_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_main_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_messages_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_messages_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_powered_by_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_powered_by_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/system_branding_block/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-system_branding_block-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/views_block%3Awho_s_new-block_1/stark` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-views_block-3Awho_s_new-block_1-stark.png) |
| 200 | Configure block | `/admin/structure/block/add/page_title_block/gs_admin` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-page_title_block-gs_admin.png) |
| 200 | Configure block | `/admin/structure/block/add/local_actions_block/gs_admin` | Block layout or block configuration (Configure block). | [png](shots/admin-structure-block-add-local_actions_block-gs_admin.png) |

## Structure: migrations

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Migration groups | `/admin/structure/migrate` | Migration groups used to seed catalog data. | [png](shots/admin-structure-migrate.png) |
| 200 | Add migration group | `/admin/structure/migrate/add` | Add migration group. | [png](shots/admin-structure-migrate-add.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_billing/migrations` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_billing-migrations.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_billing` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_billing.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_seed/migrations` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_seed-migrations.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_seed` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_seed.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_support/migrations` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_support-migrations.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_support` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_support.png) |
| 200 | Global Status CMS | `/admin/structure/migrate/manage/gs_wiring/migrations` | Global Status CMS. | [png](shots/admin-structure-migrate-manage-gs_wiring-migrations.png) |

## Home and account

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | admin | `/` | Front page of the staging CMS, with the admin toolbar visible. | [png](shots/root.png) |
| 200 | admin | `/user` | The signed-in account page. | [png](shots/user.png) |
| 200 | admin | `/user/1` | admin. | [png](shots/user-1.png) |
| 200 | admin | `/user/1/edit` | admin. | [png](shots/user-1-edit.png) |

## Other

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Edit Basemap / imagery Natural | `/node/8547/edit` | Edit form: Edit Basemap / imagery Natural. Opened only; nothing was saved. | [png](shots/node-8547-edit.png) |
| 200 | Edit Basemap / imagery Plain | `/node/8548/edit` | Edit form: Edit Basemap / imagery Plain. Opened only; nothing was saved. | [png](shots/node-8548-edit.png) |
| 200 | Edit Basemap / imagery Osm | `/node/8549/edit` | Edit form: Edit Basemap / imagery Osm. Opened only; nothing was saved. | [png](shots/node-8549-edit.png) |
| 200 | Edit Basemap / imagery Streets | `/node/8550/edit` | Edit form: Edit Basemap / imagery Streets. Opened only; nothing was saved. | [png](shots/node-8550-edit.png) |
| 200 | Edit Basemap / imagery Satellite | `/node/8551/edit` | Edit form: Edit Basemap / imagery Satellite. Opened only; nothing was saved. | [png](shots/node-8551-edit.png) |
| 200 | Edit Plan Free (test) | `/node/8761/edit` | Edit form: Edit Plan Free (test). Opened only; nothing was saved. | [png](shots/node-8761-edit.png) |
| 200 | Edit Plan Supporter (test) — monthly | `/node/8762/edit` | Edit form: Edit Plan Supporter (test) — monthly. Opened only; nothing was saved. | [png](shots/node-8762-edit.png) |
| 200 | Edit Plan Supporter (test) — yearly | `/node/8763/edit` | Edit form: Edit Plan Supporter (test) — yearly. Opened only; nothing was saved. | [png](shots/node-8763-edit.png) |
| 200 | Edit Plan Pro (test) — monthly | `/node/8764/edit` | Edit form: Edit Plan Pro (test) — monthly. Opened only; nothing was saved. | [png](shots/node-8764-edit.png) |
| 200 | Edit Plan Pro (test) — yearly | `/node/8765/edit` | Edit form: Edit Plan Pro (test) — yearly. Opened only; nothing was saved. | [png](shots/node-8765-edit.png) |
| 200 | Edit Help article What is Global Status? | `/node/8724/edit` | Edit form: Edit Help article What is Global Status?. Opened only; nothing was saved. | [png](shots/node-8724-edit.png) |
| 200 | Edit Help article How do I turn layers on and off? | `/node/8725/edit` | Edit form: Edit Help article How do I turn layers on and off?. Opened only; nothing was saved. | [png](shots/node-8725-edit.png) |
| 200 | Edit Help article How fresh is the data? | `/node/8726/edit` | Edit form: Edit Help article How fresh is the data?. Opened only; nothing was saved. | [png](shots/node-8726-edit.png) |
| 200 | Edit Help article A layer looks wrong. How do I report it? | `/node/8727/edit` | Edit form: Edit Help article A layer looks wrong. How do I report it?. Opened only; nothing was saved. | [png](shots/node-8727-edit.png) |
| 200 | Edit Help article Are the simulators real predictions? | `/node/8728/edit` | Edit form: Edit Help article Are the simulators real predictions?. Opened only; nothing was saved. | [png](shots/node-8728-edit.png) |
| 200 | Edit Plan Org (test) — yearly | `/node/8767/edit` | Edit form: Edit Plan Org (test) — yearly. Opened only; nothing was saved. | [png](shots/node-8767-edit.png) |
| 200 | Edit Plan Org (test) — monthly | `/node/8766/edit` | Edit form: Edit Plan Org (test) — monthly. Opened only; nothing was saved. | [png](shots/node-8766-edit.png) |
