const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {stripTypeScriptTypes} = require('node:module');
const src = fs.readFileSync(require.resolve('../App.tsx'),'utf8');
const code = src.split('\n').filter(line => /^function (periodStart|formatDuration|periodTitle)\(/.test(line)).join('\n');
const ctx = {};
vm.runInNewContext(stripTypeScriptTypes(code),ctx);
for (const [ms, label] of [[-1,'0 мин'],[0,'0 мин'],[3540000,'59 мин'],[3600000,'1 ч'],[3660000,'1 ч 1 мин']]) assert.equal(ctx.formatDuration(ms),label);
for (const [period,days,title] of [['day',0,'Сегодня'],['week',6,'7 дней'],['month',29,'30 дней']]) {
  const d = new Date();
  assert.equal(ctx.periodStart(period),new Date(d.getFullYear(),d.getMonth(),d.getDate()-days).getTime());
  assert.equal(ctx.periodTitle(period),title);
}
console.log('11 checks passed',process.env.TZ);
