# SDR phone globe layout (`gs_web_app:sdr-phone-globe`)

Single Directory Component that holds the phone layout fix for the 3D globe beside
the sdr-mesh.app one-page SDR / Mesh Workbench. It renders no markup. Its script is
attached through the explicit `sdr_phone_globe` library in `gs_web_app.libraries.yml`,
which `app_sdr_mesh` depends on, so it loads only on the sdr-mesh.app Website View.

On phones the globe frame is narrow, so the globe page uses its phone layout: a shaded
header band covers the top controls, and the start view is zoomed in so the location
pin label runs off the left edge. On frames narrower than 480px the script:

- pulls the view back to the globe's own overview height, centred on the pins, so the
  whole globe and the full pin label are in view;
- removes the grey header band, leaving the top controls usable.

Wider frames (desktop) are not changed. The camera is set once per loaded frame, after the startup location pin and the SDR/Mesh pins have had time to load (bounded wait), so
the user can still move and zoom the globe afterwards.

It works with the `/app/globe/` to `/globe/` redirect because it only reads the frame
after it has loaded. `onepage.js`, `/app/globe/`, `cesium.css` and `sky.js` are unchanged.
