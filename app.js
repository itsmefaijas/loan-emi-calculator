(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function f(x) { return Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var sch = null;
  function update() {
    var P = +$('P').value, rate = +$('rate').value, n = Math.floor(+$('n').value), flat = $('kind').value === 'flat';
    var box = $('out'); box.innerHTML = '';
    if (!(P > 0) || !(n > 0) || rate < 0) { $('error').hidden = false; $('error').textContent = 'Enter an amount, a rate and a term.'; return; }
    $('error').hidden = true;
    var realRate = flat ? Loan.flatToReducing(rate, n) : rate;
    sch = Loan.schedule(P, realRate, n, +$('extra').value);
    var base = Loan.schedule(P, realRate, n, 0);
    var k = [['Monthly instalment', f(sch.emi)], ['Total interest', f(sch.totalInterest)], ['Total paid', f(sch.totalPaid)], ['Months to repay', sch.months]];
    if (+$('extra').value > 0) k.push(['Interest saved by extra', f(base.totalInterest - sch.totalInterest)]);
    k.forEach(function (x) { var d = el('div', x[0], 'kpi'); d.appendChild(el('b', String(x[1]))); box.appendChild(d); });
    $('flatNote').hidden = !flat;
    if (flat) $('flatNote').textContent = 'A ' + rate + '% flat rate charges interest on the full amount for the whole term. It costs the same as a ' + realRate.toFixed(2) + '% reducing-balance loan. Compare offers using the second number.';
    var tb = $('tbl').tBodies[0]; tb.innerHTML = '';
    sch.rows.forEach(function (r) { var tr = el('tr'); [r.month, f(r.payment), f(r.interest), f(r.principal), f(r.balance)].forEach(function (v) { tr.appendChild(el('td', String(v))); }); tb.appendChild(tr); });
  }
  $('csv').onclick = function () {
    if (!sch) return;
    var lines = ['month,payment,interest,principal,balance'].concat(sch.rows.map(function (r) { return [r.month, r.payment.toFixed(2), r.interest.toFixed(2), r.principal.toFixed(2), r.balance.toFixed(2)].join(','); }));
    var a = el('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'loan-schedule.csv'; a.click();
  };
  ['P', 'rate', 'n', 'kind', 'extra'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  update();
})();
