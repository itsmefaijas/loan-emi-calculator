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
  function schedule(P, rate, months, extra) {
    var r = rate / 1200, pay = emi(P, rate, months), bal = P, rows = [], totalInt = 0;
    extra = Number(extra) || 0;
    for (var m = 1; bal > 0.0000001 && m <= months; m++) {
      var interest = bal * r, principal = Math.min(pay - interest + extra, bal);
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
  return { emi: emi, schedule: schedule, flat: flat, flatToReducing: flatToReducing };
});
