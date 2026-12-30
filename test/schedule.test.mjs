import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8');
let loaded;
vm.runInNewContext(source, {
  window: { __ModuleLoader__: { load(definition) { loaded = definition; } } },
  Intl,
  Date,
  Math,
  Number,
  String,
  Object,
  Set,
  Array,
});
const plugin = loaded.factory(name => {
  if (name === 'react') return {};
  throw new Error(`Unexpected require: ${name}`);
});
const { getPeak, formatRemaining } = plugin.__schedule;

const at = value => new Date(value).getTime();

{
  const peak = getPeak(at('2026-12-30T09:41:47+08:00'));
  assert.equal(peak.endLabel, '12:00');
  assert.equal(peak.part, 'morning');
  assert.equal(formatRemaining(peak.remainingMs), '02:18:13');
}
{
  const peak = getPeak(at('2026-12-30T17:41:47+08:00'));
  assert.equal(peak.endLabel, '18:00');
  assert.equal(peak.part, 'afternoon');
  assert.equal(formatRemaining(peak.remainingMs), '00:18:13');
}
assert.equal(getPeak(at('2026-12-30T08:59:59+08:00')), null);
assert.equal(getPeak(at('2026-12-30T12:00:00+08:00')), null);
assert.equal(getPeak(at('2026-12-30T13:59:59+08:00')), null);
assert.equal(getPeak(at('2026-12-30T14:00:00+08:00')).endLabel, '18:00');
assert.equal(getPeak(at('2026-12-30T18:00:00+08:00')), null);
assert.equal(formatRemaining(getPeak(at('2026-12-30T17:59:59.500+08:00')).remainingMs), '00:00:01');

assert.equal(getPeak(at('2026-12-26T10:00:00+08:00')), null); // Saturday
assert.equal(getPeak(at('2026-10-01T10:00:00+08:00')), null); // National Day holiday
assert.equal(getPeak(at('2026-02-22T10:00:00+08:00')), null); // Spring Festival holiday
assert.equal(getPeak(at('2027-01-01T10:00:00+08:00')), null); // New Year holiday
assert.equal(getPeak(at('2027-01-04T09:00:00+08:00')).endLabel, '12:00'); // first workday after
assert.equal(getPeak(at('2027-02-05T10:00:00+08:00')), null); // Spring Festival holiday
assert.equal(getPeak(at('2027-02-14T10:00:00+08:00')), null); // adjusted working Sunday stays off-peak
assert.equal(getPeak(at('2027-04-03T10:00:00+08:00')), null); // Qingming holiday
assert.equal(getPeak(at('2027-06-09T10:00:00+08:00')), null); // Dragon Boat holiday
assert.equal(getPeak(at('2027-09-15T10:00:00+08:00')), null); // Mid-Autumn holiday
assert.equal(getPeak(at('2027-10-01T10:00:00+08:00')), null); // National Day holiday

console.log('schedule tests passed');
