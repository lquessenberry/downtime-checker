# SDR CB Scanner (`gs_web_app:sdr-cb-scanner`)

Receive-only CB scanner for sdr-mesh.app, shown inside the one-page SDR Workbench.
A **CB Scanner** button in the workbench header opens the scanner panel on the page
(no popups).

- 40 US CB channels, 26.965 to 27.405 MHz, using the standard channel table
  (channel 23 is 27.255, channel 24 is 27.235, channel 25 is 27.245).
  Channel 9 (Emergency) and channel 19 (Highway) are marked.
- Scan with hold, skip and lockout, squelch, dwell time, priority channel, and a
  hit log (channel, time, signal level).
- AM, USB and LSB are demodulated to audio in the browser from the IQ samples of the
  user's own radio, through the existing workbench driver (`GsaSdrDriver`, WebUSB) and
  the radio the workbench already connected (`GsaSdrTxHost`). No second USB driver.
- Chrome or Edge on a computer or Android. iPhone, iPad and Safari cannot use WebUSB;
  the panel says so. RTL-SDR: 27 MHz may need direct sampling or an upconverter.
- A **Use test signal** button feeds a synthetic IQ signal (AM tone on channel 9,
  USB tone on channel 36) so the scanner and demodulator can be tried without a radio.
- No transmit controls.

## Libraries

Explicit `sdr_cb_scanner` library in `gs_web_app.libraries.yml`; `app_sdr_mesh` depends on it.

## Settings and text

Visible names (title, Receive only, Emergency, Highway) read the CMS site catalog
labels (`sdr_cb_scanner`, `sdr_cb_receive_only`, `sdr_cb_emergency`, `sdr_cb_highway`)
through `data-cb-*` attributes on `#sdr-onepage-labels` in the sdr-mesh mount, with the
current text as fallback. Drupal wins.
