# Guided tours

The staging CMS ships a set of [Tour](https://www.drupal.org/project/tour)
walk-throughs for editors. They are config entities in the `gs_tours` module,
so a redeploy keeps the wording and the selectors.

## How to start a tour

On any admin page that has a tour, use the help button in the top bar (it sits
to the left of the color-scheme toggle). You can also press **Alt+T**, or add
`?tour=1` to the URL. Click **Next** to walk every tip; **End tour** closes it.

The `gs_admin` theme does not use the core toolbar, which is why the start
button lives in the top bar rather than in a toolbar tab.

## Tours

| Tour | Starts on |
| --- | --- |
| Admin dashboard and toolbar | `/admin` |
| Content listing | `/admin/content` |
| Layers and wiring | `/admin/content/layers` |
| Data sources | `/admin/content/sources` |
| Pins | `/admin/content/pins` |
| Runtime, flags and labels | `/admin/content/wiring` |
| CRM and funnel | `/admin/content/contacts` (also campaigns and the attribution report) |
| Billing and pricing | `/admin/content/plans`, billing settings, the revenue report, `/pricing` |
| Marketing | `/admin/content/marketing` and the funnel dashboard |
| Mail settings | `/admin/config/services/gs-mail` |
| Support and wiki | `/admin/content/pages` and tickets |
| Licences | `/attributions`, `/legal/licences`, and the License vocabulary |
| People and roles | `/admin/people`, roles, and permissions |
| Reports | `/admin/reports` and the log / Global Status dashboards |

Staff roles that can view the administration theme also get the **Access tour**
permission (Support agent, CRM manager, Marketer, Billing manager). User 1
already has every permission.

## Tests

- `php tests/tours/tours-config.test.php` — structure of the shipped YAML
- Playwright `tests/admin-theme/e2e/tours.spec.mjs` — starts each tour and
  steps through every tip (run via `scripts/admin-theme-test.sh`)
