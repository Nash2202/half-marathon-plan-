'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), P = require('../plan.js');
const of = n => P.SESSIONS.filter(s => s.week === n);
test('starts on a Monday, and week 15 ends on race day, a Sunday', () => {
  assert.equal(P.toDate(P.START).getDay(), 1); assert.equal(P.toDate(P.RACE).getDay(), 0);
  assert.equal(P.daysBetween(P.START, P.RACE), 104); assert.equal(P.dateOf(P.SESSIONS.at(-1), {}), P.RACE);
  assert.equal(P.weekOf('2027-03-28'), 13); assert.equal(P.weekOf('2027-03-29'), 14);
});
test('every week has three runs and at least two rides', () => {
  for (let n = 1; n <= 15; n++) { assert.equal(of(n).filter(s => ['run', 'race'].includes(s.type)).length, 3); assert.ok(of(n).filter(s => s.type === 'bike').length >= 2); }
});
test('no planned runs on back-to-back days', () => {
  const d = P.SESSIONS.filter(s => ['run', 'race'].includes(s.type)).map(s => P.dateOf(s, {})).sort();
  for (let i = 1; i < d.length; i++) assert.ok(P.daysBetween(d[i - 1], d[i]) >= 2, d[i]);
});
test('someone following the plan is never told to cut a long run', () => {
  const log = {};
  for (const s of P.SESSIONS) { assert.equal(P.saferLong(s, log), null, s.id); if (s.long) log[s.id] = { done: true, km: s.km }; }
});
test('missed long runs bring the distance down', () => {
  const s = P.SESSIONS.find(x => x.id === 'w9-sun');
  assert.deepEqual(P.saferLong(s, { 'w7-sun': { done: true, km: 6 } }), { km: 7.5, best: 6 });
  assert.equal(P.saferLong(s, {}).best, 0);
});
test('knee advice', () => {
  const k = v => ({ done: true, knee: v });
  assert.equal(P.kneeAdvice({ 'w1-wed': k('sore') }).level, 2);
  assert.equal(P.kneeAdvice({ 'w1-wed': k('niggle'), 'w1-fri': k('niggle') }).level, 1);
  assert.equal(P.kneeAdvice({ 'w1-wed': k('sore'), 'w1-fri': k('fine') }), null);
});
test('estimate', () => { const [a, b] = P.estimate(27); assert.ok(a > 125 && b < 142, `${a} ${b}`); });
test('strength follows a ride, twice a week from week 2 until race week, with leg work only on Mondays', () => {
  for (let n = 1; n <= 15; n++) { const s = of(n).filter(x => x.type === 'strength'); assert.equal(s.length, n === 1 ? 1 : n < 15 ? 2 : 0); assert.ok(s.every(x => of(n).some(b => b.type === 'bike' && b.day === x.day))); assert.ok(s.filter(x => x.legs).every(x => x.day === 0)); }
});
