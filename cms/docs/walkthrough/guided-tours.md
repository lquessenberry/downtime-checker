# Guided tours

The staging CMS ships fourteen [Tour](https://www.drupal.org/project/tour) walk-throughs in the `gs_tours` module, plus the App preview tour (the 15th, added in revision 5) in `gs_preview`. Both are config, so a redeploy keeps the wording and the selectors. See [../GUIDED-TOURS.md](../GUIDED-TOURS.md) for the editor-facing instructions and the test list.

## How to start a tour

On any admin page that has a tour, click the help button in the top bar (it sits to the left of the color-scheme toggle). You can also press **Alt+T**, or add `?tour=1` to the URL. **Next** walks every tip; **End tour** closes it. Public pages such as `/attributions` do not use the `gs_admin` top bar, so the tour is started from the Tour JavaScript API (or `?tour=1`).

Staff roles that can view the administration theme also get the **Access tour** permission. User 1 already has every permission.

The screenshots below were taken on staging CMS v17 (`cms-a0a28b7`) on 30 November 2026, after the PR #295 selector fixes. Each tour was started and stepped through to the end.

## Admin dashboard and toolbar

Starts on `/admin`.

### Tip 1. Welcome to the Global Status CMS

![Welcome to the Global Status CMS](shots/tours/gs_admin-tip01.png)

### Tip 2. Back to this overview

![Back to this overview](shots/tours/gs_admin-tip02.png)

### Tip 3. Administration navigation

![Administration navigation](shots/tours/gs_admin-tip03.png)

### Tip 4. Color scheme

![Color scheme](shots/tours/gs_admin-tip04.png)

### Tip 5. Your account

![Your account](shots/tours/gs_admin-tip05.png)

### Tip 6. The same tools, listed out

![The same tools, listed out](shots/tours/gs_admin-tip06.png)

### Tip 7. Guided tours

![Guided tours](shots/tours/gs_admin-tip07.png)

## Content listing

Starts on `/admin/content`.

### Tip 1. All content, every type

![All content, every type](shots/tours/gs_content-tip01.png)

### Tip 2. Type-specific lists

![Type-specific lists](shots/tours/gs_content-tip02.png)

### Tip 3. Filter the list

![Filter the list](shots/tours/gs_content-tip03.png)

### Tip 4. The results table

![The results table](shots/tours/gs_content-tip04.png)

### Tip 5. Add content

![Add content](shots/tours/gs_content-tip05.png)

## Layers and wiring

Starts on `/admin/content/layers`.

### Tip 1. Layers are what the globe draws

![Layers are what the globe draws](shots/tours/gs_layers-tip01.png)

### Tip 2. Related lists

![Related lists](shots/tours/gs_layers-tip02.png)

### Tip 3. Find a layer

![Find a layer](shots/tours/gs_layers-tip03.png)

### Tip 4. Edit from the table

![Edit from the table](shots/tours/gs_layers-tip04.png)

## Data sources

Starts on `/admin/content/sources`.

### Tip 1. Sources feed the layers

![Sources feed the layers](shots/tours/gs_sources-tip01.png)

### Tip 2. Layers sit next door

![Layers sit next door](shots/tours/gs_sources-tip02.png)

### Tip 3. Find a source

![Find a source](shots/tours/gs_sources-tip03.png)

### Tip 4. Open a source to edit it

![Open a source to edit it](shots/tours/gs_sources-tip04.png)

## Pins

Starts on `/admin/content/pins`.

### Tip 1. Pins mark events on the globe

![Pins mark events on the globe](shots/tours/gs_pins-tip01.png)

### Tip 2. Layers, sources and more

![Layers, sources and more](shots/tours/gs_pins-tip02.png)

### Tip 3. Find a pin

![Find a pin](shots/tours/gs_pins-tip03.png)

### Tip 4. Edit a pin

![Edit a pin](shots/tours/gs_pins-tip04.png)

## Runtime, flags and labels

Starts on `/admin/content/wiring`.

### Tip 1. Wiring is the runtime plumbing

![Wiring is the runtime plumbing](shots/tours/gs_runtime-tip01.png)

### Tip 2. Beside the layer lists

![Beside the layer lists](shots/tours/gs_runtime-tip02.png)

### Tip 3. Filter by type

![Filter by type](shots/tours/gs_runtime-tip03.png)

### Tip 4. Flags, labels and endpoints

![Flags, labels and endpoints](shots/tours/gs_runtime-tip04.png)

## CRM and funnel

Starts on `/admin/content/contacts`.

### Tip 1. Contacts and the inbound funnel

![Contacts and the inbound funnel](shots/tours/gs_crm-tip01.png)

### Tip 2. The rest of the CRM lists

![The rest of the CRM lists](shots/tours/gs_crm-tip02.png)

### Tip 3. Filter contacts or campaigns

![Filter contacts or campaigns](shots/tours/gs_crm-tip03.png)

### Tip 4. Open a record

![Open a record](shots/tours/gs_crm-tip04.png)

### Tip 5. Campaign attribution and ABM

![Campaign attribution and ABM](shots/tours/gs_crm-tip05.png)

## Billing and pricing

Starts on `/admin/content/plans`.

### Tip 1. Plans, coupons and what /pricing shows

![Plans, coupons and what /pricing shows](shots/tours/gs_billing-tip01.png)

### Tip 2. Subscriptions and invoices

![Subscriptions and invoices](shots/tours/gs_billing-tip02.png)

### Tip 3. Filter plans and coupons

![Filter plans and coupons](shots/tours/gs_billing-tip03.png)

### Tip 4. Edit a plan or coupon

![Edit a plan or coupon](shots/tours/gs_billing-tip04.png)

### Tip 5. Subscriptions and revenue

![Subscriptions and revenue](shots/tours/gs_billing-tip05.png)

## Billing settings

Starts on `/admin/config/services/gs-billing`.

### Tip 1. Billing settings

![Billing settings](shots/tours/gs_billing_settings-tip01.png)

### Tip 2. Grace period

![Grace period](shots/tours/gs_billing_settings-tip02.png)

## Marketing

Starts on `/admin/content/marketing`.

### Tip 1. Campaigns, forms and landing pages

![Campaigns, forms and landing pages](shots/tours/gs_marketing-tip01.png)

### Tip 2. Related marketing lists

![Related marketing lists](shots/tours/gs_marketing-tip02.png)

### Tip 3. Filter campaigns and forms

![Filter campaigns and forms](shots/tours/gs_marketing-tip03.png)

### Tip 4. Edit a campaign or form

![Edit a campaign or form](shots/tours/gs_marketing-tip04.png)

### Tip 5. Funnel and calendar

![Funnel and calendar](shots/tours/gs_marketing-tip05.png)

## Mail settings

Starts on `/admin/config/services/gs-mail`.

### Tip 1. Mail goes out through Resend

![Mail goes out through Resend](shots/tours/gs_mail-tip01.png)

### Tip 2. From name

![From name](shots/tours/gs_mail-tip02.png)

### Tip 3. From email

![From email](shots/tours/gs_mail-tip03.png)

### Tip 4. Save, but do not send a test to a real person

![Save, but do not send a test to a real person](shots/tours/gs_mail-tip04.png)

## Support and wiki

Starts on `/admin/content/pages`.

### Tip 1. Wiki, help and tickets

![Wiki, help and tickets](shots/tours/gs_support-tip01.png)

### Tip 2. Switch between pages and tickets

![Switch between pages and tickets](shots/tours/gs_support-tip02.png)

### Tip 3. Filter pages or tickets

![Filter pages or tickets](shots/tours/gs_support-tip03.png)

### Tip 4. Edit a page or a ticket

![Edit a page or a ticket](shots/tours/gs_support-tip04.png)

## Licences (attributions)

Starts on `/attributions`.

### Tip 1. Third-party licences, in one place

![Third-party licences, in one place](shots/tours/gs_licences_attr-tip01.png)

### Tip 2. The attributions table

![The attributions table](shots/tours/gs_licences_attr-tip02.png)

## Licences (vocabulary)

Starts on `/admin/structure/taxonomy/manage/gs_license/overview`.

### Tip 1. Third-party licences, in one place

![Third-party licences, in one place](shots/tours/gs_licences_vocab-tip01.png)

### Tip 2. Edit the licence terms

![Edit the licence terms](shots/tours/gs_licences_vocab-tip02.png)

## People and roles

Starts on `/admin/people`.

### Tip 1. Accounts on this CMS

![Accounts on this CMS](shots/tours/gs_people-tip01.png)

### Tip 2. People, roles and permissions

![People, roles and permissions](shots/tours/gs_people-tip02.png)

### Tip 3. The account list

![The account list](shots/tours/gs_people-tip03.png)

### Tip 4. Add a person

![Add a person](shots/tours/gs_people-tip04.png)

### Tip 5. Roles and permissions

![Roles and permissions](shots/tours/gs_people-tip05.png)

## Reports

Starts on `/admin/reports`.

### Tip 1. Status, logs and Global Status reports

![Status, logs and Global Status reports](shots/tours/gs_reports-tip01.png)

### Tip 2. Pick a report

![Pick a report](shots/tours/gs_reports-tip02.png)

## App preview

Starts on `/admin/gs/preview`. Added in revision 5 (WOR-33), with screenshots from staging CMS v21 (`cms-2afdb6b`). The tour ships with the `gs_preview` module (`config/optional/tour.tour.gs_preview.yml`). See [App preview](app-preview.md).

### Tip 1. See the app with your edits

![See the app with your edits](shots/app-preview/tour-tip01.png)

### Tip 2. Desktop, tablet or phone

![Desktop, tablet or phone](shots/app-preview/tour-tip02.png)

### Tip 3. Live and Drafts

![Live and Drafts](shots/app-preview/tour-tip03.png)

### Tip 4. Reload or open in a tab

![Reload or open in a tab](shots/app-preview/tour-tip04.png)

### Tip 5. What changed, and when

![What changed, and when](shots/app-preview/tour-tip05.png)

### Tip 6. The app frame

![The app frame](shots/app-preview/tour-tip06.png)

### Tip 7. Preview next to a form

![Preview next to a form](shots/app-preview/tour-tip07.png)
