// Unit tests for gs_admin_ux/js/gesture-core.js (node:test, no deps).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const g = require('../../../web/modules/custom/gs_admin_ux/js/gesture-core.js');

test('lockAxis waits for the slop, then picks the dominant axis', () => {
  assert.equal(g.lockAxis(5, 3), null);
  assert.equal(g.lockAxis(30, 4), 'x');
  assert.equal(g.lockAxis(-4, -30), 'y');
  assert.equal(g.lockAxis(20, 18), 'none');
});

test('classifySwipe needs distance or a fast flick', () => {
  assert.equal(g.classifySwipe({ dx: -100, dy: 6, dt: 300 }), 'left');
  assert.equal(g.classifySwipe({ dx: 90, dy: -10, dt: 300 }), 'right');
  assert.equal(g.classifySwipe({ dx: 3, dy: 120, dt: 300 }), 'down');
  assert.equal(g.classifySwipe({ dx: -40, dy: 2, dt: 400 }), null, 'slow and short');
  assert.equal(g.classifySwipe({ dx: -40, dy: 2, dt: 60 }), 'left', 'short but fast flick');
  assert.equal(g.classifySwipe({ dx: -80, dy: 70, dt: 100 }), null, 'diagonal');
});

test('adjacentIndex moves like turning pages and mirrors in RTL', () => {
  assert.equal(g.adjacentIndex(5, 1, 'left'), 2);
  assert.equal(g.adjacentIndex(5, 1, 'right'), 0);
  assert.equal(g.adjacentIndex(5, 0, 'right'), -1);
  assert.equal(g.adjacentIndex(5, 4, 'left'), -1);
  assert.equal(g.adjacentIndex(5, 1, 'left', true), 0);
  assert.equal(g.adjacentIndex(1, 0, 'left'), -1);
  assert.equal(g.adjacentIndex(5, -1, 'left'), -1);
  assert.equal(g.adjacentIndex(5, 2, null), -1);
});

test('pullDistance rubber-bands and pullReady uses the threshold', () => {
  assert.equal(g.pullDistance(-20), 0);
  assert.ok(g.pullDistance(40) > 30 && g.pullDistance(40) <= 40);
  assert.ok(g.pullDistance(1000) <= g.DEFAULTS.pullMax);
  assert.equal(g.pullReady(g.pullDistance(60)), false);
  assert.equal(g.pullReady(g.pullDistance(160)), true);
});

test('revealOffset clamps and resists past fully open', () => {
  assert.equal(g.revealOffset(30, 160), 0);
  assert.equal(g.revealOffset(-80, 160), -80);
  assert.ok(g.revealOffset(-300, 160) < -160 && g.revealOffset(-300, 160) > -200);
  assert.equal(g.revealOffset(40, 160, -160), -120);
});

test('settleReveal uses position, then velocity wins', () => {
  assert.equal(g.settleReveal(-100, 160), true);
  assert.equal(g.settleReveal(-50, 160), false);
  assert.equal(g.settleReveal(-50, 160, -0.6), true);
  assert.equal(g.settleReveal(-150, 160, 0.6), false);
});

test('drawer offset and settle', () => {
  assert.equal(g.drawerOffset(0, 300, false), -300);
  assert.equal(g.drawerOffset(200, 300, false), -100);
  assert.equal(g.drawerOffset(500, 300, false), 0);
  assert.equal(g.drawerOffset(-120, 300, true), -120);
  assert.equal(g.drawerOffset(120, 300, true), 0);
  assert.equal(g.drawerOffset(-200, 300, false, true), -100);
  assert.equal(g.settleDrawer(-100, 300), true);
  assert.equal(g.settleDrawer(-200, 300), false);
  assert.equal(g.settleDrawer(-250, 300, 0.5), true);
  assert.equal(g.settleDrawer(-20, 300, -0.5), false);
});

test('isEdgeStart respects the edge zone and RTL', () => {
  assert.equal(g.isEdgeStart(10, 400), true);
  assert.equal(g.isEdgeStart(40, 400), false);
  assert.equal(g.isEdgeStart(390, 400, {}, true), true);
  assert.equal(g.isEdgeStart(10, 400, {}, true), false);
});
