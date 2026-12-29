# SDR workbench globe Aerial default (`gs_web_app:sdr-globe-aerial`)

Single Directory Component that opens the 3D globe beside the sdr-mesh.app one-page
SDR / Mesh Workbench on Aerial (satellite imagery) by default, on desktop and phone.
It renders no markup. Its script is attached through the explicit `sdr_globe_aerial`
library in `gs_web_app.libraries.yml`, which `app_sdr_mesh` depends on.

It switches the globe's own "Aerial photo" basemap (`satellite`) through the globe's
own basemap menu, so the globe keeps its imagery and Cesium ion token handling. It is
applied once per loaded frame; if the user picks another basemap afterwards, that
choice stays.
