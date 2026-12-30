import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const layout = readFileSync(new URL('../src/layouts/WikiLayout.astro', import.meta.url), 'utf8');
const brands = readFileSync(new URL('../src/brands.mjs', import.meta.url), 'utf8');
const visual = readFileSync(new URL('../src/styles/visual.css', import.meta.url), 'utf8');
const wiki = readFileSync(new URL('../src/styles/wiki.css', import.meta.url), 'utf8');

test('wiki layout loads the visual system and a click-to-open demo modal', () => {
  assert.match(layout, /visual\.css/);
  assert.match(layout, /data-gs-demo-modal/);
  assert.match(layout, /preload="none"/);
  assert.doesNotMatch(layout, /<video[^>]*autoplay/);
  assert.match(layout, /removeAttribute\('autoplay'\)/);
  assert.doesNotMatch(layout, /cesium/i);
});

test('visual CSS uses full-width heroes and section patterns', () => {
  assert.match(visual, /width:\s*100vw/);
  assert.match(visual, /gs-hero__copy/);
  assert.match(visual, /data-crop="sim"/);
  assert.match(visual, /data-crop="globe-fill"/);
  assert.match(visual, /wiki-card/);
  assert.match(visual, /repeat\(auto-fill/);
  assert.match(visual, /data-gs-section="wiki-index"/);
  assert.match(visual, /data-gs-section="place"/);
  assert.match(visual, /data-gs-section="person"/);
  assert.match(visual, /data-gs-section="layer"/);
  assert.match(visual, /data-gs-section="simulation"/);
  assert.match(visual, /data-gs-section="news"/);
  assert.match(visual, /color-scheme:\s*dark/);
  assert.match(visual, /var\(--gs-canvas\)/);
  assert.match(readFileSync(new URL('../src/styles/brands.css', import.meta.url), 'utf8'), /--gs-canvas:\s*#05070d/);
  assert.match(visual, /clamp\(2\.6rem/);
  assert.match(brands, /Live layers/);
  assert.match(brands, /Tools and sims/);
  assert.match(brands, /Radio and mesh/);
  assert.match(brands, /Launch the globe/);
  assert.match(layout, /brand\.liveLinks/);
  assert.match(layout, /brand\.mapCta/);
  assert.match(layout, /og:image:alt/);
  assert.match(wiki, /gsb-shell--visual/);
});
