/* Prophecy visuals for the globalbiblehistory.app Website View (Single Directory Component gbh-prophecy-visuals).
 * The Fall of Tyre, Cyrus Named in Advance and the Fall of Nineveh are drawn by the shared Bible
 * study visual engine (GsBibleStudyVisuals, loaded first through this library's dependency on
 * gs_web_app/gbh_parable_visuals). This component marks the prophecy studies it presents and
 * records that the prophecy visuals are available, so other scripts can check for them. */
(function () {
'use strict';
var IDS = ['bp-fall-of-tyre', 'bp-cyrus-named', 'bp-fall-of-nineveh'];
function owns(id) {
  var V = window.GsBibleStudyVisuals;
  return IDS.indexOf(id) >= 0 && !!(V && V.owns && V.owns(id));
}
window.GsProphecyVisuals = { ids: IDS.slice(), owns: owns, ready: !!(window.GsBibleStudyVisuals && window.GsBibleStudyVisuals.owns) };
})();
