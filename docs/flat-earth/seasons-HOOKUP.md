# Hooking seasons into the Flat Earth view

Draft only. Do not add this on a visit to the globe view. The player stays off until someone turns it on, and it draws only while FLAT is on.

The read-only contract this draft was written against is `feat/flat-earth-m2` in lquessenberry/downtime-checker:

- `globalstatus/flat-earth-boot.js` lazy-loads the flat scripts.
- `globalstatus/flat-earth-mode.js` owns `window.GsaFlatEarth` and the disc night mesh.
- `globalstatus/cesium.js` `applyDayNight` keeps the clock on real time.
- `globalstatus/flat-earth-proj.js` is the projection. Seasons uses that same formula and does not import the file.

Copy these two files into the site's `globalstatus/` directory so they are served as `/flat-earth-seasons.js` and `/flat-earth-seasons.css`:

- `flat-earth-seasons.js`
- `flat-earth-seasons.css`

Do not add a script tag to `index.html`. Do not edit `cesium.css`. The JSON files under `seasons-data/` are the research tables and the node test. The module computes the same sun series itself and does not fetch them.

## 1. Lazy-load with the other flat files

In `flat-earth-boot.js` the file list is:

```js
var V = "20261214fe2";
var FILES = ["flat-earth.js", "flat-earth-tiles.js", "flat-earth-proj.js", "flat-earth-geom.js", "flat-earth-mode.js"];
```

Append the seasons script and bump `V`:

```js
var V = "20261214se1";
var FILES = ["flat-earth.js", "flat-earth-tiles.js", "flat-earth-proj.js", "flat-earth-geom.js", "flat-earth-mode.js", "flat-earth-seasons.js"];
```

`flat-earth-seasons.js` inserts `/flat-earth-seasons.css?v=20261214se1`. Bump that query in the script when the CSS changes. `index.html` already loads `flat-earth-boot.js` before `cesium.js` (around lines 1849 and 1851). Leave that order.

On load the script only publishes `window.GsaFlatEarthSeasons`. If a viewer already exists it calls `attach`. `attach` adds a Seasons button and a `preRender` listener. It does not show the timeline and it does not draw.

## 2. Attach when FLAT is entered

In `flat-earth-mode.js`, `enter()` sets `S.active = true` and calls `setButtons(true)` (around line 884). After that line:

```js
if (window.GsaFlatEarthSeasons) window.GsaFlatEarthSeasons.attach(v);
```

`exit()` needs no seasons call. The listener sees `GsaFlatEarth.isActive()` go false, hides the button and the bar, drops its primitives, and puts `viewer.clock.currentTime` back to now.

The Seasons button is inserted into `.stage` (the map cell). It is hidden until FLAT is on. The timeline stays hidden until the button, `enable()`, or `play()`.

## 3. Do not let the 15-second clock reset fight the date

`applyDayNight` in `cesium.js` (the function starts at line 7078) sets the clock to now and repeats that every 15 seconds:

```js
viewer.clock.currentTime = Cesium.JulianDate.now();
// ...
dayNightTimer = setInterval(() => {
  if (state.viewer) state.viewer.clock.currentTime = Cesium.JulianDate.now();
}, 15000);
```

Keep the function. Skip those two writes while seasons is holding a date:

```js
if (!(window.GsaFlatEarthSeasons && window.GsaFlatEarthSeasons.holdingClock())) {
  viewer.clock.currentTime = Cesium.JulianDate.now();
}
syncGlobeLighting();
if (!dayNightTimer) {
  dayNightTimer = setInterval(() => {
    if (window.GsaFlatEarthSeasons && window.GsaFlatEarthSeasons.holdingClock()) return;
    if (state.viewer) state.viewer.clock.currentTime = Cesium.JulianDate.now();
  }, 15000);
}
```

`holdingClock()` is true only when Seasons is enabled and FLAT is on. The day/night switch still owns the sky box, the sun, the moon, and globe lighting. While the patch is missing, the module also writes the season time on each frame, so the 15-second snap lasts one frame.

## 4. Do not stack a second night mesh

`syncNight` in `flat-earth-mode.js` (line 732) builds the disc night from `viewer.clock.currentTime` when `opts.dayNight()` is true. That callback is the one `cesium.js` passed in:

```js
window.GsaFlatBoot.attach(viewer, { dayNight: () => Boolean(state.layers.daynight || state.layers.sky) });
```

While Seasons is on, it draws the shade for the selected mode. Add this at the top of `syncNight` so the stock mesh is not drawn on top:

```js
function syncNight() {
  if (window.GsaFlatEarthSeasons && window.GsaFlatEarthSeasons.drawingOwnNight()) {
    if (S.night) { dropGroup(S.night); S.night = null; S.stats.night = false; }
    S.nightKey = "seasons";
    return;
  }
  // existing body
}
```

`drawingOwnNight()` is the same condition as `holdingClock()`: Seasons enabled and FLAT active. It is false on the globe, in 2D, and while the Seasons button is off, so `syncNight` then behaves as it does now.

Until that return is added, the module hides `GsaFlatEarth._state().night` and pins `nightKey` so the next tick does not rebuild. That uses the internal `_state()` helper. The return above is the hook to keep. Without it, the stock builder can also drop a sun dot for one tick. Seasons always draws its own sun marker, so the two dots can overlap until the return is in.

## What the module draws

Positions go through `Cartesian3.fromDegrees`, which the flat projection (SCENE2D, R = 6378137) maps onto the disc. The module flags its primitives `__gsFlatOwn` so `walkRaw` does not mirror them.

- Tropic of Cancer 23.44°N, equator, Tropic of Capricorn 23.44°S, Arctic Circle 66.56°N. Fixed thin rings.
- Gold ring: sun center stays above −0.833° all day. Dark blue ring: sun center stays below −0.833° all day.
- Observed: geometric elevation. Clear at 0°, full night by −12°, smooth between. That is the same ramp as `buildNight`. The gold and blue rings use −0.833°, so they are not the same line as the shade.
- Flat model: points farther than 10,000 km, in disc meters, from the subsolar point are shaded. The circle is clipped to the rim. An 80 km fade is there so the edge is not a jagged pixel; it is not a twilight claim. The legend says the circle is 10,000 km and the height label is 3,000 mi.
- Sun marker at the subsolar point for that UTC time. Longitude moves west as the clock runs, which is clockwise on this disc.

The bar sits at the bottom-left of `.stage`, 64px up (plus the phone safe-area inset under 800px), at most 560px wide. On a 1440×900 desktop the map cell is the center column; 64px clears the Cesium credit at the bottom of the widget and the FLAT EARTH badge (fixed at 56px from the viewport bottom). On a 390×844 phone the bar uses the map width minus 16px and wraps. It stays inside `.stage`, so it does not cover the header or the bottom status row, and it sits above the credit.

## API

`window.GsaFlatEarthSeasons`:

| Method | Behavior |
| --- | --- |
| `attach(viewer)` | Listen and build the hidden UI. Does not enable. |
| `enable()` / `disable()` | Show or hide the timeline. Disable restores the clock to now. |
| `setDate(date)` | A `Date` (UTC fields), `"YYYY-MM-DD"`, `"YYYY-MM-DDTHH:MM"`, or a day-of-year number 1–365. 29 Feb is clamped to 28 Feb. The year is the 365-day table (2027). |
| `play()` / `pause()` | Play enables the player and advances UTC time. The rate is days per second. |
| `setSpeed(daysPerSecond)` | Any positive number. The buttons are 1, 7, and 30. |
| `setMode("observed" or "flat")` | Switch the shade. Rings, outlines, and the sun marker stay. |
| `holdingClock()` | True while Seasons is on and FLAT is on. |
| `drawingOwnNight()` | Same, for the `syncNight` skip. |
| `destroy()` | Remove the listener, the DOM, and the primitives, and restore the clock. |

Scrubbing the slider keeps the time of day and changes the date. Play then carries the sun around the disc as the date advances. The slider ticks are the 2027 equinoxes and solstices: 20 Mar, 21 Jun, 23 Sep, 22 Dec.
