# URL appendix

Every path captured for this walkthrough, grouped the same way as the section pages. Status codes are as of revision 2 on staging CMS v17 (`cms-a0a28b7`) for recaptured pages, and as of revision 1 (v15) for pages that were not recaptured and are not known to have changed. `/admin/reports/status/php` is omitted on purpose.

Back to the [index](index.md).

## Admin overview

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Administration | `/admin` | Admin overview: the seven main menu tiles (Content, Structure, Appearance, Extend, Configuration, People, Reports). | [png](shots/admin.png) |
| 200 | Administration | `/admin/index` | Complete list of every admin task, grouped the same way as the toolbar. | [png](shots/admin-index.png) |
| 200 | admin | `/admin/compact/on` | Admin compact-mode toggle for the current user (restored off after the tour). | [png](shots/admin-compact-on.png) |
| 200 | admin | `/admin/compact/off` | Admin compact-mode toggle for the current user (restored off after the tour). | [png](shots/admin-compact-off.png) |

## Content overview and media

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Content | `/admin/content` | All content, with tabs into the Global Status lists. | [png](shots/admin-content.png) |
| 200 | Files | `/admin/content/files` | Files. | [png](shots/admin-content-files.png) |
| 200 | Media | `/admin/content/media` | Media. | [png](shots/admin-content-media.png) |
| 200 | Media | `/admin/content/media-grid` | Media. | [png](shots/admin-content-media-grid.png) |
| 200 | Media | `/admin/content/media?type=All&status=All` | Media. | [png](shots/admin-content-media-type-All-status-All.png) |
| 404 | Page not found | `/admin/content/files/register` | Not found on staging (Page not found). | [png](shots/admin-content-files-register.png) |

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

## CRM and ABM

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Contacts | `/admin/content/contacts` | CRM contacts (empty on staging until someone signs up or is added). | [png](shots/admin-content-contacts.png) |
| 200 | Organizations | `/admin/content/organizations` | CRM organizations / accounts. | [png](shots/admin-content-organizations.png) |
| 200 | Opportunities | `/admin/content/opportunities` | Sales opportunities. | [png](shots/admin-content-opportunities.png) |
| 200 | Touchpoints | `/admin/content/touchpoints` | Recorded marketing or sales interactions. | [png](shots/admin-content-touchpoints.png) |
| 200 | Campaign attribution and ABM focus | `/admin/reports/gs-attribution` | Campaign attribution and ABM focus report. | [png](shots/admin-reports-gs-attribution.png) |
| 200 | Edit ABM list content type | `/admin/structure/types/manage/gs_abm_list` | Content type settings: Edit ABM list content type. | [png](shots/admin-structure-types-manage-gs_abm_list.png) |
| 200 | Edit Contact content type | `/admin/structure/types/manage/gs_contact` | Content type settings: Edit Contact content type. | [png](shots/admin-structure-types-manage-gs_contact.png) |
| 200 | Edit Opportunity content type | `/admin/structure/types/manage/gs_opportunity` | Content type settings: Edit Opportunity content type. | [png](shots/admin-structure-types-manage-gs_opportunity.png) |
| 200 | Edit Organization content type | `/admin/structure/types/manage/gs_organization` | Content type settings: Edit Organization content type. | [png](shots/admin-structure-types-manage-gs_organization.png) |
| 200 | Edit Touchpoint content type | `/admin/structure/types/manage/gs_touchpoint` | Content type settings: Edit Touchpoint content type. | [png](shots/admin-structure-types-manage-gs_touchpoint.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_abm_list/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_abm_list-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_contact/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_contact-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_opportunity/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_opportunity-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_organization/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_organization-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_touchpoint/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_touchpoint-permissions.png) |
| 200 | Create ABM list | `/node/add/gs_abm_list` | Add form for Create ABM list. Opened only; nothing was saved. | [png](shots/node-add-gs_abm_list.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_abm_list/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_abm_list-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_abm_list/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_abm_list-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_abm_list/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_abm_list-display.png) |
| 200 | Create Contact | `/node/add/gs_contact` | Add form for Create Contact. Opened only; nothing was saved. | [png](shots/node-add-gs_contact.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_contact/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_contact-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_contact/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_contact-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_contact/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_contact-display.png) |
| 200 | Create Opportunity | `/node/add/gs_opportunity` | Add form for Create Opportunity. Opened only; nothing was saved. | [png](shots/node-add-gs_opportunity.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_opportunity/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_opportunity-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_opportunity/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_opportunity-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_opportunity/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_opportunity-display.png) |
| 200 | Create Organization | `/node/add/gs_organization` | Add form for Create Organization. Opened only; nothing was saved. | [png](shots/node-add-gs_organization.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_organization/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_organization-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_organization/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_organization-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_organization/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_organization-display.png) |
| 200 | Create Touchpoint | `/node/add/gs_touchpoint` | Add form for Create Touchpoint. Opened only; nothing was saved. | [png](shots/node-add-gs_touchpoint.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_touchpoint/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_touchpoint-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_touchpoint/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_touchpoint-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_touchpoint/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_touchpoint-display.png) |

## Marketing

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Campaigns and forms | `/admin/content/marketing` | Campaigns and inbound forms. | [png](shots/admin-content-marketing.png) |
| 200 | Landing pages | `/admin/content/landing-pages` | Public campaign landing pages (none yet). | [png](shots/admin-content-landing-pages.png) |
| 200 | Content calendar | `/admin/content/calendar` | Marketing content calendar (none yet). | [png](shots/admin-content-calendar.png) |
| 200 | Marketing funnel and calendar | `/admin/reports/gs-marketing` | Marketing funnel and content calendar report. | [png](shots/admin-reports-gs-marketing.png) |
| 200 | Edit Campaign content type | `/admin/structure/types/manage/gs_campaign` | Content type settings: Edit Campaign content type. | [png](shots/admin-structure-types-manage-gs_campaign.png) |
| 200 | Edit Inbound form content type | `/admin/structure/types/manage/gs_inbound_form` | Content type settings: Edit Inbound form content type. | [png](shots/admin-structure-types-manage-gs_inbound_form.png) |
| 200 | Edit Content calendar item content type | `/admin/structure/types/manage/gs_content_item` | Content type settings: Edit Content calendar item content type. | [png](shots/admin-structure-types-manage-gs_content_item.png) |
| 200 | Edit Landing page content type | `/admin/structure/types/manage/gs_landing_page` | Content type settings: Edit Landing page content type. | [png](shots/admin-structure-types-manage-gs_landing_page.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_campaign/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_campaign-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_content_item/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_content_item-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_inbound_form/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_inbound_form-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_landing_page/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_landing_page-permissions.png) |
| 404 | Page not found | `/admin/help/gs_marketing` | Not found on staging (Page not found). | [png](shots/admin-help-gs_marketing.png) |
| 200 | Create Campaign | `/node/add/gs_campaign` | Add form for Create Campaign. Opened only; nothing was saved. | [png](shots/node-add-gs_campaign.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_campaign/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_campaign-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_campaign/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_campaign-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_campaign/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_campaign-display.png) |
| 200 | Create Inbound form | `/node/add/gs_inbound_form` | Add form for Create Inbound form. Opened only; nothing was saved. | [png](shots/node-add-gs_inbound_form.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_inbound_form/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_inbound_form-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_inbound_form/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_inbound_form-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_inbound_form/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_inbound_form-display.png) |
| 200 | Create Content calendar item | `/node/add/gs_content_item` | Add form for Create Content calendar item. Opened only; nothing was saved. | [png](shots/node-add-gs_content_item.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_content_item/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_content_item-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_content_item/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_content_item-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_content_item/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_content_item-display.png) |
| 200 | Create Landing page | `/node/add/gs_landing_page` | Add form for Create Landing page. Opened only; nothing was saved. | [png](shots/node-add-gs_landing_page.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_landing_page/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_landing_page-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_landing_page/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_landing_page-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_landing_page/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_landing_page-display.png) |

## Billing and pricing

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Plans and coupons | `/admin/content/plans` | Subscription plans and coupons (test-mode drafts). | [png](shots/admin-content-plans.png) |
| 200 | Subscriptions | `/admin/content/subscriptions` | Customer subscriptions (none yet). | [png](shots/admin-content-subscriptions.png) |
| 200 | Invoices and payments | `/admin/content/invoices` | Invoices and payments (none yet). | [png](shots/admin-content-invoices.png) |
| 200 | Billing settings | `/admin/config/services/gs-billing` | Billing settings: test or manual payments, Stripe test-key status, grace period. | [png](shots/admin-config-services-gs-billing.png) |
| 200 | Subscriptions and revenue | `/admin/reports/gs-revenue` | Subscriptions and revenue report. | [png](shots/admin-reports-gs-revenue.png) |
| 200 | Edit Coupon content type | `/admin/structure/types/manage/gs_coupon` | Content type settings: Edit Coupon content type. | [png](shots/admin-structure-types-manage-gs_coupon.png) |
| 200 | Edit Invoice content type | `/admin/structure/types/manage/gs_invoice` | Content type settings: Edit Invoice content type. | [png](shots/admin-structure-types-manage-gs_invoice.png) |
| 200 | Edit Payment content type | `/admin/structure/types/manage/gs_payment` | Content type settings: Edit Payment content type. | [png](shots/admin-structure-types-manage-gs_payment.png) |
| 200 | Edit Plan content type | `/admin/structure/types/manage/gs_plan` | Content type settings: Edit Plan content type. | [png](shots/admin-structure-types-manage-gs_plan.png) |
| 200 | Edit Subscription content type | `/admin/structure/types/manage/gs_subscription` | Content type settings: Edit Subscription content type. | [png](shots/admin-structure-types-manage-gs_subscription.png) |
| 200 | Plan tier | `/admin/structure/taxonomy/manage/gs_plan_tier/overview` | Vocabulary: Plan tier. | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview.png) |
| 200 | Edit vocabulary | `/admin/structure/taxonomy/manage/gs_plan_tier` | Vocabulary: Edit vocabulary. | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_plan_tier/overview/add` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview-add.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_coupon/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_coupon-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_invoice/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_invoice-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_payment/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_payment-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_plan/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_plan-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_subscription/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_subscription-permissions.png) |
| 200 | Add term | `/admin/structure/taxonomy/manage/gs_plan_tier/add` | Vocabulary: Add term. | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-add.png) |
| 200 | Manage permissions | `/admin/structure/taxonomy/manage/gs_plan_tier/overview/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview-permissions.png) |
| 200 | Create Coupon | `/node/add/gs_coupon` | Add form for Create Coupon. Opened only; nothing was saved. | [png](shots/node-add-gs_coupon.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_coupon/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_coupon-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_coupon/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_coupon-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_coupon/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_coupon-display.png) |
| 200 | Create Invoice | `/node/add/gs_invoice` | Add form for Create Invoice. Opened only; nothing was saved. | [png](shots/node-add-gs_invoice.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_invoice/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_invoice-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_invoice/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_invoice-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_invoice/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_invoice-display.png) |
| 200 | Create Payment | `/node/add/gs_payment` | Add form for Create Payment. Opened only; nothing was saved. | [png](shots/node-add-gs_payment.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_payment/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_payment-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_payment/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_payment-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_payment/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_payment-display.png) |
| 200 | Create Plan | `/node/add/gs_plan` | Add form for Create Plan. Opened only; nothing was saved. | [png](shots/node-add-gs_plan.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_plan/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_plan-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_plan/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_plan-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_plan/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_plan-display.png) |
| 200 | Create Subscription | `/node/add/gs_subscription` | Add form for Create Subscription. Opened only; nothing was saved. | [png](shots/node-add-gs_subscription.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_subscription/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_subscription-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_subscription/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_subscription-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_subscription/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_subscription-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_plan_tier/overview/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview-form-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_plan_tier/overview/display` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview-display.png) |
| 404 | Page not found | `/admin/structure/taxonomy/manage/gs_plan_tier/overview/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-taxonomy-manage-gs_plan_tier-overview-fields.png) |

## Support, wiki and mail

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Wiki and help | `/admin/content/pages` | Wiki pages and help articles. | [png](shots/admin-content-pages.png) |
| 200 | Support tickets | `/admin/content/tickets` | Support tickets (none yet). | [png](shots/admin-content-tickets.png) |
| 200 | Mail (Resend) | `/admin/config/services/gs-mail` | Mail settings for Resend: from-name and from-address. The API key is not stored here. | [png](shots/admin-config-services-gs-mail.png) |
| 200 | Edit Help article content type | `/admin/structure/types/manage/gs_kb_article` | Content type settings: Edit Help article content type. | [png](shots/admin-structure-types-manage-gs_kb_article.png) |
| 200 | Edit Support ticket content type | `/admin/structure/types/manage/gs_ticket` | Content type settings: Edit Support ticket content type. | [png](shots/admin-structure-types-manage-gs_ticket.png) |
| 200 | Edit Wiki page content type | `/admin/structure/types/manage/gs_wiki_page` | Content type settings: Edit Wiki page content type. | [png](shots/admin-structure-types-manage-gs_wiki_page.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_kb_article/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_kb_article-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_ticket/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_ticket-permissions.png) |
| 200 | Manage permissions | `/admin/structure/types/manage/gs_wiki_page/permissions` | Permissions for this bundle or role (Manage permissions). | [png](shots/admin-structure-types-manage-gs_wiki_page-permissions.png) |
| 404 | Page not found | `/admin/config/search/pages` | Not found on staging (Page not found). | [png](shots/admin-config-search-pages.png) |
| 200 | Create Help article | `/node/add/gs_kb_article` | Add form for Create Help article. Opened only; nothing was saved. | [png](shots/node-add-gs_kb_article.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_kb_article/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_kb_article-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_kb_article/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_kb_article-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_kb_article/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_kb_article-display.png) |
| 200 | Create Support ticket | `/node/add/gs_ticket` | Add form for Create Support ticket. Opened only; nothing was saved. | [png](shots/node-add-gs_ticket.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ticket/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ticket-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ticket/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ticket-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_ticket/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_ticket-display.png) |
| 200 | Create Wiki page | `/node/add/gs_wiki_page` | Add form for Create Wiki page. Opened only; nothing was saved. | [png](shots/node-add-gs_wiki_page.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_wiki_page/fields` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_wiki_page-fields.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_wiki_page/form-display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_wiki_page-form-display.png) |
| 404 | Page not found | `/admin/structure/types/manage/gs_wiki_page/display` | Not found on staging (Page not found). | [png](shots/admin-structure-types-manage-gs_wiki_page-display.png) |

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

## Home and account

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | admin | `/` | Front page of the staging CMS, with the admin toolbar visible. | [png](shots/root.png) |
| 200 | admin | `/user` | The signed-in account page. | [png](shots/user.png) |
| 200 | admin | `/user/1` | admin. | [png](shots/user-1.png) |
| 200 | admin | `/user/1/edit` | admin. | [png](shots/user-1-edit.png) |

## Public: pricing

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Plans and pricing | `/pricing` | Public plans and pricing page (Free, Supporter, Pro, Org). | [png](shots/pricing.png) |

## Public: licences

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Third-party licences | `/legal/licences` | The single acknowledgement form covering every third-party licence. Ampersands and apostrophes render normally (PR #293). | [png](shots/legal-licences.png) |
| 200 | Attributions | `/attributions` | Public attributions list for all third-party sources. Entity escaping was fixed in PR #293. | [png](shots/attributions.png) |

## Public: help, wiki and support

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Help | `/help` | Public help centre index. | [png](shots/help.png) |
| 200 | Wiki | `/wiki` | Public wiki index. | [png](shots/wiki.png) |
| 200 | Contact support | `/support/new` | Public contact-support form (not submitted on this tour). | [png](shots/support-new.png) |
| 200 | What is Global Status? | `/help/what-is-global-status` | Public help article: What is Global Status?. | [png](shots/help-what-is-global-status.png) |
| 200 | How do I turn layers on and off? | `/help/turn-layers-on` | Public help article: How do I turn layers on and off?. | [png](shots/help-turn-layers-on.png) |
| 200 | How fresh is the data? | `/help/how-fresh-is-the-data` | Public help article: How fresh is the data?. | [png](shots/help-how-fresh-is-the-data.png) |
| 200 | A layer looks wrong. How do I report it? | `/help/report-a-data-problem` | Public help article: A layer looks wrong. How do I report it?. | [png](shots/help-report-a-data-problem.png) |
| 200 | Are the simulators real predictions? | `/help/are-simulators-real` | Public help article: Are the simulators real predictions?. | [png](shots/help-are-simulators-real.png) |
| 200 | Plans and billing | `/help/plans-and-billing` | Public help article: Plans and billing. | [png](shots/help-plans-and-billing.png) |
| 200 | What do you collect about me? | `/help/privacy-basics` | Public help article: What do you collect about me?. | [png](shots/help-privacy-basics.png) |
| 200 | The globe is slow or blank | `/help/globe-is-slow-or-blank` | Public help article: The globe is slow or blank. | [png](shots/help-globe-is-slow-or-blank.png) |
| 200 | Home | `/wiki/pyrateradio-home` | Public wiki page: Home. | [png](shots/wiki-pyrateradio-home.png) |
| 200 | P2P / FTA Basics | `/wiki/pyrateradio-p2p-fta` | Public wiki page: P2P / FTA Basics. | [png](shots/wiki-pyrateradio-p2p-fta.png) |
| 200 | Key Bands for Analog Failover | `/wiki/pyrateradio-bands` | Public wiki page: Key Bands for Analog Failover. | [png](shots/wiki-pyrateradio-bands.png) |
| 200 | Gulf Coast & Caribbean Monitoring | `/wiki/pyrateradio-gulf-caribbean` | Public wiki page: Gulf Coast & Caribbean Monitoring. | [png](shots/wiki-pyrateradio-gulf-caribbean.png) |
| 200 | QuietEarth | `/wiki/pyrateradio-quietearth` | Public wiki page: QuietEarth. | [png](shots/wiki-pyrateradio-quietearth.png) |
| 200 | CMS data model | `/wiki/ops-data-model` | Public wiki page: CMS data model. | [png](shots/wiki-ops-data-model.png) |
| 200 | Data sources the app polls | `/wiki/ops-data-sources` | Public wiki page: Data sources the app polls. | [png](shots/wiki-ops-data-sources.png) |
| 200 | App API (/api/v1 export) | `/wiki/ops-app-api` | Public wiki page: App API (/api/v1 export). | [png](shots/wiki-ops-app-api.png) |
| 200 | Load and freshness budget | `/wiki/ops-load-and-freshness` | Public wiki page: Load and freshness budget. | [png](shots/wiki-ops-load-and-freshness.png) |
| 200 | No paid licenses policy | `/wiki/ops-no-paid-licenses` | Public wiki page: No paid licenses policy. | [png](shots/wiki-ops-no-paid-licenses.png) |
| 200 | Wiring inventory: what Drupal manages | `/wiki/ops-wiring-inventory` | Public wiki page: Wiring inventory: what Drupal manages. | [png](shots/wiki-ops-wiring-inventory.png) |
| 200 | Automation and CI | `/wiki/ops-automation` | Public wiki page: Automation and CI. | [png](shots/wiki-ops-automation.png) |
| 200 | Deploying the CMS on Fly | `/wiki/ops-fly-deploy` | Public wiki page: Deploying the CMS on Fly. | [png](shots/wiki-ops-fly-deploy.png) |
| 200 | Admin theme | `/wiki/ops-admin-theme` | Public wiki page: Admin theme. | [png](shots/wiki-ops-admin-theme.png) |
| 200 | Global Status Agent cycle | `/wiki/ops-gsa-cycle` | Public wiki page: Global Status Agent cycle. | [png](shots/wiki-ops-gsa-cycle.png) |
| 200 | Rust globe and tools | `/wiki/ops-rust-arsenal` | Public wiki page: Rust globe and tools. | [png](shots/wiki-ops-rust-arsenal.png) |
| 200 | Contributing guide (Will's branches) | `/wiki/ops-contributing-will` | Public wiki page: Contributing guide (Will's branches). | [png](shots/wiki-ops-contributing-will.png) |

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

## Structure: media

| Status | Title | Path | Description | Screenshot |
| --- | --- | --- | --- | --- |
| 200 | Media types | `/admin/structure/media` | Media types. | [png](shots/admin-structure-media.png) |
| 200 | Add media type | `/admin/structure/media/add` | Add media type. | [png](shots/admin-structure-media-add.png) |
| 200 | Add media item | `/media/add` | Add media item. | [png](shots/media-add.png) |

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
