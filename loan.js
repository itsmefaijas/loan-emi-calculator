/* Loan maths. Browser: window.Loan. Node: require('./loan.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Loan = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /** Monthly instalment for a reducing-balance loan. rate = yearly % */
  function emi(P, rate, months) {
    var r = rate / 1200;
    if (months <= 0) throw new Error('Term must be at least one month');
    return r === 0 ? P / months : P * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
  }
  /** Full schedule with an optional extra payment each month. */
  function schedule(P, rate, months, extra, lump) {
    var r = rate / 1200, pay = emi(P, rate, months), bal = P, rows = [], totalInt = 0;
    extra = Number(extra) || 0;
    var lumpMonth = lump ? Math.floor(Number(lump.month)) : 0, lumpAmt = lump ? Number(lump.amount) || 0 : 0;
    for (var m = 1; bal > 0.0000001 && m <= months; m++) {
      var interest = bal * r, principal = Math.min(pay - interest + extra + (m === lumpMonth ? lumpAmt : 0), bal);
      bal -= principal; totalInt += interest;
      rows.push({ month: m, payment: principal + interest, interest: interest, principal: principal, balance: Math.max(bal, 0) });
    }
    return { emi: pay, rows: rows, totalInterest: totalInt, totalPaid: P + totalInt, months: rows.length };
  }
  /** Flat-rate loan: interest is charged on the original amount for the whole term. */
  function flat(P, flatRate, months) {
    var interest = P * flatRate / 100 * months / 12;
    return { emi: (P + interest) / months, totalInterest: interest };
  }
  /** The reducing-balance yearly rate that gives the same instalment as a flat rate (bisection). */
  function flatToReducing(flatRate, months) {
    var target = flat(1, flatRate, months).emi, lo = 0, hi = 200;
    for (var i = 0; i < 100; i++) { var mid = (lo + hi) / 2; if (emi(1, mid, months) > target) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  }

  /** Largest loan a monthly budget can repay. */
  function maxPrincipal(payment, rate, months) {
    var r = rate / 1200;
    if (months <= 0) throw new Error('Term must be at least one month');
    return r === 0 ? payment * months : payment * (Math.pow(1 + r, months) - 1) / (r * Math.pow(1 + r, months));
  }

  /** Yearly rate including an upfront fee: the rate at which (P - fee) is repaid by the same instalment. */
  function apr(P, fee, rate, months) {
    var pay = emi(P, rate, months), net = P - (Number(fee) || 0), lo = 0, hi = 300;
    if (net <= 0) throw new Error('The fee is as large as the loan');
    for (var i = 0; i < 100; i++) { var mid = (lo + hi) / 2; if (emi(net, mid, months) > pay) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  }

  /** Totals per year of a schedule. */
  function yearly(rows) {
    var out = [];
    rows.forEach(function (row) {
      var y = Math.ceil(row.month / 12), cur = out[y - 1] || (out[y - 1] = { year: y, paid: 0, interest: 0, principal: 0, balance: 0 });
      cur.paid += row.payment; cur.interest += row.interest; cur.principal += row.principal; cur.balance = row.balance;
    });
    return out;
  }

  /** Full cost of an offer: { P, rate, months, kind: 'flat'|'reducing', fee } */
  function offer(o) {
    var real = o.kind === 'flat' ? flatToReducing(o.rate, o.months) : o.rate;
    var s = schedule(o.P, real, o.months, 0), fee = Number(o.fee) || 0;
    return { emi: s.emi, interest: s.totalInterest, fee: fee, cost: s.totalInterest + fee, realRate: real, apr: fee ? apr(o.P, fee, real, o.months) : real };
  }

  return { emi: emi, schedule: schedule, flat: flat, flatToReducing: flatToReducing, maxPrincipal: maxPrincipal, apr: apr, yearly: yearly, offer: offer };
});
