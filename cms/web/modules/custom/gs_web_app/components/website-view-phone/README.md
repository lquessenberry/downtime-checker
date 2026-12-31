# Website View phone layout

Drupal 11 Single Directory Component for the phone layout (768px and below) of
the Website View on all nine sites. templates/gs-web-app.html.twig includes it
inside gs_web_app:website-view-shell.

Its stylesheet and script live in this directory and load through the explicit
gs_web_app/mobile_website_view library in gs_web_app.libraries.yml. All CSS is
scoped to .gs-web-app-shell at phone widths. This component has no configuration
to export.
