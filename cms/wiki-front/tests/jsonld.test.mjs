import test from 'node:test';
import assert from 'node:assert/strict';
import { jsonLdSafe } from '../src/lib/jsonld.mjs';

test('jsonLdSafe escapes characters that can break out of a script tag', () => {
  const encoded = jsonLdSafe({ title: '</script><b>&\'"' });
  assert.equal(encoded.includes('</script>'), false);
  assert.equal(encoded.includes('<'), false);
  assert.equal(encoded.includes('>'), false);
  assert.match(encoded, /\\u003c/);
  assert.match(encoded, /\\u003e/);
  assert.match(encoded, /\\u0026/);
  assert.match(encoded, /\\u0027/);
});
