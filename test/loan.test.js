const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../loan.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) < (e || 0.01), a + ' vs ' + b);

test('known EMI values', () => {
  near(L.emi(10000, 12, 12), 888.49);
  near(L.emi(100000, 8, 60), 2027.64);
  near(L.emi(1200, 0, 12), 100);
  assert.throws(() => L.emi(1000, 5, 0));
});

test('schedule balances to zero and interest adds up', () => {
  const s = L.schedule(10000, 12, 12);
  assert.equal(s.rows.length, 12);
  near(s.rows[11].balance, 0, 1e-6);
  near(s.totalPaid, 888.49 * 12, 0.1);
  near(s.rows[0].interest, 100);
});

test('extra payments shorten the loan and cut interest', () => {
  const a = L.schedule(10000, 12, 24), b = L.schedule(10000, 12, 24, 200);
  assert.ok(b.months < a.months);
  assert.ok(b.totalInterest < a.totalInterest);
});

test('flat rate is much more expensive than it looks', () => {
  const f = L.flat(10000, 5, 60);
  near(f.totalInterest, 2500);
  const real = L.flatToReducing(5, 60);
  assert.ok(real > 9 && real < 9.5, String(real)); // about 9.2%
  near(L.emi(10000, real, 60), f.emi, 0.001);
});
