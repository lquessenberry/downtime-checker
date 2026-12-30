import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractDigestItem, toCentralDate } from '../lib/digest.mjs';

const REPO = '/workspace/dc-franken-live';

test('toCentralDate uses America/Chicago calendar day', () => {
  assert.equal(toCentralDate('2026-12-26T04:00:00Z'), '2026-12-25');
  assert.equal(toCentralDate('2026-12-26T06:00:00Z'), '2026-12-26');
});

test('PR #777 (Daniel 9:27 content update) is captured with neutral framing and verified layer link', () => {
  const it = extractDigestItem(REPO, '08c1deb736876691ac0bedc793644e48830e4247');
  assert.ok(it, 'PR #777 must not be skipped');
  assert.equal(it.pr, 777);
  assert.equal(it.digest_date, '2026-12-26');
  assert.equal(it.kind, 'content_update');
  assert.ok(it.apps.includes('globalbiblehistory.app'));
  assert.ok(it.framing_note.includes('what the app displays'));
  assert.ok(it.layer_keys.includes('x:bp-daniel-70-weeks'));
  assert.ok(it.globe_links[0].uri.includes('on=x:bp-daniel-70-weeks'));
});

test('PR #776 (pin card beside docked Layers panel) is skipped as pure UI layout', () => {
  const it = extractDigestItem(REPO, '94e3f223455232957f04fa4c5c2e8d5c8351cc34');
  assert.equal(it, null);
});

test('PR #778 (Revelation & Patmos) extracts coords, layer key, and framing note', () => {
  const it = extractDigestItem(REPO, '97d372ac00793c799c753cc47b0681ce56626f3b');
  assert.ok(it);
  assert.equal(it.pr, 778);
  assert.ok(it.layer_keys.includes('x:brc-revelation-context'));
  assert.ok(it.wiki_entries.some((w) => w.label === 'Patmos' && w.entry_type === 'place' && w.lat != null));
  assert.ok(it.framing_note.includes('what the app displays'));
});

test('PR #769 (Ancient DNA pins) is captured despite ui_ux commit classification', () => {
  const it = extractDigestItem(REPO, '6b217c58824df6b68ef782d25d11c465cf7fb843');
  assert.ok(it);
  assert.equal(it.pr, 769);
  assert.ok(it.framing_note.includes('what the app displays'));
  assert.ok(it.wiki_entries.some((w) => w.label === 'Ancient DNA'));
});

test('noglobe.app deep links include flat=1', () => {
  const it = extractDigestItem(REPO, '45829959');
  if (it) {
    const ng = it.globe_links.find((l) => l.uri.includes('noglobe.app'));
    assert.ok(ng && ng.uri.includes('flat=1'), 'noglobe link must include flat=1');
  }
});
