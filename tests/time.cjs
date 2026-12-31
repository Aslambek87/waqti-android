const assert = require('node:assert/strict');
const ctx = require('../src/time.ts');
for (const [ms, label] of [
  [-1, '0 мин'],
  [0, '0 мин'],
  [3540000, '59 мин'],
  [3600000, '1 ч'],
  [3660000, '1 ч 1 мин'],
])
  assert.equal(ctx.formatDuration(ms), label);
for (const [period, days, title] of [
  ['day', 0, 'Сегодня'],
  ['week', 6, '7 дней'],
  ['month', 29, '30 дней'],
]) {
  const d = new Date();
  assert.equal(
    ctx.periodStart(period),
    new Date(d.getFullYear(), d.getMonth(), d.getDate() - days).getTime(),
  );
  assert.equal(ctx.periodTitle(period), title);
}
console.log('11 checks passed', process.env.TZ || 'local');
assert.equal(ctx.completedWindows([1, 2]), null);
assert.deepEqual(ctx.completedWindows([1, 2, 3, 4, 5, 6, 7]), {
  previous: [1, 2, 3],
  current: [4, 5, 6],
  size: 3,
});
const month = ctx.completedWindows(Array.from({ length: 30 }, (_, i) => i + 1));
assert.equal(month.previous.length, 14);
assert.equal(month.current.length, 14);
assert.equal(month.current.at(-1), 29);
console.log('5 comparison checks passed');
