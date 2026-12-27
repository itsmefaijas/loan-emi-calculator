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

test('max loan for a budget is the inverse of the EMI', () => {
  near(L.maxPrincipal(L.emi(10000, 6, 48), 6, 48), 10000, 1e-6);
  near(L.maxPrincipal(100, 0, 12), 1200);
});

test('APR with a fee is above the quoted rate', () => {
  const a = L.apr(10000, 200, 6, 60);
  assert.ok(a > 6.7 && a < 7, String(a));
  near(L.apr(10000, 0, 6, 60), 6, 1e-6);
  assert.throws(() => L.apr(100, 100, 5, 12));
});

test('lump sum payment shortens the schedule, yearly totals add up', () => {
  const a = L.schedule(10000, 12, 24), b = L.schedule(10000, 12, 24, 0, { month: 6, amount: 3000 });
  assert.ok(b.months < a.months && b.totalInterest < a.totalInterest);
  const y = L.yearly(a.rows);
  assert.equal(y.length, 2);
  near(y[0].principal + y[1].principal, 10000, 1e-6);
  near(y[1].balance, 0, 1e-6);
});

test('offers compare flat and reducing with fees', () => {
  const f = L.offer({ P: 10000, rate: 5, months: 60, kind: 'flat', fee: 0 });
  const r = L.offer({ P: 10000, rate: 8, months: 60, kind: 'reducing', fee: 150 });
  near(f.interest, 2500, 0.01);
  assert.ok(r.cost < f.cost);
  assert.ok(r.apr > 8);
});
