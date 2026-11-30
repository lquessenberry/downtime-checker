/**
 * @file
 * gs_admin_ux gesture math. Pure functions, no DOM, so they are unit tested
 * with node:test (cms/tests/admin-theme/unit) and shared by gestures.js.
 *
 * Loaded in the browser as window.gsGesture; required in Node via
 * module.exports.
 */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.gsGesture = api;
  }
})(typeof self !== 'undefined' ? self : this, () => {
  const DEFAULTS = Object.freeze({
    // Movement before we commit to an axis (px). Below this it is a tap.
    slop: 10,
    // The dominant axis must beat the other by this ratio.
    axisRatio: 1.4,
    // A swipe needs this much distance, or a flick above flickVelocity.
    swipeMin: 64,
    flickMin: 28,
    flickVelocity: 0.45, // px per ms
    // Edge-swipe start zone for the nav drawer (px from the edge).
    edge: 24,
    // Pull-to-refresh: rubber-banded distance needed, and the cap.
    pullThreshold: 72,
    pullMax: 128,
  });

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /**
   * Returns 'x', 'y' or null once movement passes the slop.
   */
  function lockAxis(dx, dy, opts = {}) {
    const { slop, axisRatio } = { ...DEFAULTS, ...opts };
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (Math.max(ax, ay) < slop) {
      return null;
    }
    if (ax >= ay * axisRatio) {
      return 'x';
    }
    if (ay >= ax * axisRatio) {
      return 'y';
    }
    // Diagonal: not a gesture we own; let the browser scroll.
    return 'none';
  }

  /**
   * Classifies a finished movement as 'left' | 'right' | 'up' | 'down' | null.
   */
  function classifySwipe({ dx, dy, dt }, opts = {}) {
    const o = { ...DEFAULTS, ...opts };
    const axis = lockAxis(dx, dy, o);
    if (axis !== 'x' && axis !== 'y') {
      return null;
    }
    const d = axis === 'x' ? dx : dy;
    const dist = Math.abs(d);
    const velocity = dist / Math.max(1, dt || 1);
    const passes = dist >= o.swipeMin || (dist >= o.flickMin && velocity >= o.flickVelocity);
    if (!passes) {
      return null;
    }
    if (axis === 'x') {
      return d < 0 ? 'left' : 'right';
    }
    return d < 0 ? 'up' : 'down';
  }

  /**
   * Next tab index for a horizontal swipe. Swiping left moves forward
   * (like turning a page); RTL documents mirror that. -1 when there is none.
   */
  function adjacentIndex(count, active, direction, rtl = false) {
    if (count < 2 || active < 0 || active >= count) {
      return -1;
    }
    let step = 0;
    if (direction === 'left') {
      step = 1;
    } else if (direction === 'right') {
      step = -1;
    }
    if (rtl) {
      step = -step;
    }
    const next = active + step;
    return step !== 0 && next >= 0 && next < count ? next : -1;
  }

  /**
   * Rubber-banded pull distance: 1:1 at first, then resisting up to max.
   */
  function pullDistance(dy, opts = {}) {
    const { pullMax } = { ...DEFAULTS, ...opts };
    if (dy <= 0) {
      return 0;
    }
    return Math.round(pullMax * (1 - Math.exp(-dy / pullMax)));
  }

  function pullReady(distance, opts = {}) {
    const { pullThreshold } = { ...DEFAULTS, ...opts };
    return distance >= pullThreshold;
  }

  /**
   * Row tray offset while dragging (always between -trayWidth and 0).
   */
  function revealOffset(dx, trayWidth, start = 0) {
    const raw = start + dx;
    // Light resistance past fully open.
    if (raw < -trayWidth) {
      return Math.round(-trayWidth + (raw + trayWidth) * 0.2);
    }
    return Math.round(clamp(raw, -trayWidth, 0));
  }

  /**
   * Whether a released row should stay open.
   */
  function settleReveal(offset, trayWidth, velocityX = 0) {
    if (velocityX <= -0.35) {
      return true;
    }
    if (velocityX >= 0.35) {
      return false;
    }
    return offset <= -trayWidth / 2;
  }

  /**
   * Drawer translateX while dragging. fromOpen: drag starts with it open.
   */
  function drawerOffset(dx, width, fromOpen, rtl = false) {
    const d = rtl ? -dx : dx;
    const raw = fromOpen ? d : d - width;
    return Math.round(clamp(raw, -width, 0));
  }

  function settleDrawer(offset, width, velocityX = 0, rtl = false) {
    const v = rtl ? -velocityX : velocityX;
    if (v >= 0.35) {
      return true;
    }
    if (v <= -0.35) {
      return false;
    }
    return offset > -width / 2;
  }

  function isEdgeStart(x, viewportWidth, opts = {}, rtl = false) {
    const { edge } = { ...DEFAULTS, ...opts };
    return rtl ? x >= viewportWidth - edge : x <= edge;
  }

  return {
    DEFAULTS,
    clamp,
    lockAxis,
    classifySwipe,
    adjacentIndex,
    pullDistance,
    pullReady,
    revealOffset,
    settleReveal,
    drawerOffset,
    settleDrawer,
    isEdgeStart,
  };
});
