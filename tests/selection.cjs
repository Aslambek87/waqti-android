const assert = require('node:assert/strict');
const { comparisons, restoreComparisons } = require('../src/selection.ts');
const original = ['reader', 'video', 'reader', 'video', 'audio'];
assert.deepEqual(comparisons(original, 'reader'), ['video', 'audio']);
assert.deepEqual(comparisons(original, null), ['reader', 'video', 'audio']);
assert.deepEqual(restoreComparisons(JSON.stringify(original), 'video'), [
  'reader',
  'audio',
]);
assert.deepEqual(restoreComparisons('[null, 1, "", " ", "reader"]', null), [
  'reader',
]);
for (const raw of [null, '{}', 'true', 'corrupted']) {
  assert.deepEqual(restoreComparisons(raw, null), []);
}
assert.equal(original.length, 5);
console.log('Selection checks passed');
