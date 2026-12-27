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
    sch = Loan.schedule(P, realRate, n, +$('extra').value, +$('lumpAmt').value > 0 ? { month: +$('lumpMonth').value, amount: +$('lumpAmt').value } : null);
    var base = Loan.schedule(P, realRate, n, 0);
    var k = [['Monthly instalment', f(sch.emi)], ['Total interest', f(sch.totalInterest)], ['Total paid', f(sch.totalPaid)], ['Months to repay', sch.months]];
    if (+$('extra').value > 0 || +$('lumpAmt').value > 0) k.push(['Interest saved by extra payments', f(base.totalInterest - sch.totalInterest)]);
    if (+$('fee').value > 0) { k.push(['Fee', f(+$('fee').value)]); k.push(['Real yearly rate with fee', Loan.apr(P, +$('fee').value, realRate, n).toFixed(2) + '%']); }
    if (+$('salary').value > 0) k.push(['Share of salary', (sch.emi / +$('salary').value * 100).toFixed(1) + '%']);
    k.forEach(function (x) { var d = el('div', x[0], 'kpi'); d.appendChild(el('b', String(x[1]))); box.appendChild(d); });
    $('flatNote').hidden = !flat;
    if (flat) $('flatNote').textContent = 'A ' + rate + '% flat rate charges interest on the full amount for the whole term. It costs the same as a ' + realRate.toFixed(2) + '% reducing-balance loan. Compare offers using the second number.';
    var yb = $('years').tBodies[0]; yb.innerHTML = '';
    Loan.yearly(sch.rows).forEach(function (y) { var tr = el('tr'); [y.year, f(y.paid), f(y.interest), f(y.principal), f(y.balance)].forEach(function (v) { tr.appendChild(el('td', String(v))); }); yb.appendChild(tr); });
    $('maxLoan').textContent = +$('budget').value > 0 ? f(Loan.maxPrincipal(+$('budget').value, realRate, n)) : '';
    compare(P);
    try { var st = {}; IDS.forEach(function (id) { st[id] = $(id).value; }); localStorage.setItem('emi-form', JSON.stringify(st)); } catch (_) {}
    var tb = $('tbl').tBodies[0]; tb.innerHTML = '';
    sch.rows.forEach(function (r) { var tr = el('tr'); [r.month, f(r.payment), f(r.interest), f(r.principal), f(r.balance)].forEach(function (v) { tr.appendChild(el('td', String(v))); }); tb.appendChild(tr); });
  }
  $('csv').onclick = function () {
    if (!sch) return;
    var lines = ['month,payment,interest,principal,balance'].concat(sch.rows.map(function (r) { return [r.month, r.payment.toFixed(2), r.interest.toFixed(2), r.principal.toFixed(2), r.balance.toFixed(2)].join(','); }));
    var a = el('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'loan-schedule.csv'; a.click();
  };
  function compare(P) {
    var res = ['a', 'b'].map(function (x) {
      try { return Loan.offer({ P: P, rate: +$(x + 'Rate').value, months: Math.floor(+$(x + 'N').value), kind: $(x + 'Kind').value, fee: +$(x + 'Fee').value }); } catch (e) { return null; }
    });
    var out = $('cmpOut'); out.innerHTML = '';
    if (!res[0] || !res[1]) { $('cmpNote').textContent = 'Fill in both offers.'; return; }
    var best = res[0].cost <= res[1].cost ? 0 : 1;
    [['Monthly', 'emi'], ['Interest', 'interest'], ['Interest + fee', 'cost'], ['Real yearly rate', 'apr']].forEach(function (row) {
      var tr = el('tr'); tr.appendChild(el('td', row[0]));
      res.forEach(function (r, i) { tr.appendChild(el('td', row[1] === 'apr' ? r.apr.toFixed(2) + '%' : f(r[row[1]]), row[1] === 'cost' && i === best ? 'best' : null)); });
      out.appendChild(tr);
    });
    $('cmpNote').textContent = 'Offer ' + (best ? 'B' : 'A') + ' costs ' + f(Math.abs(res[0].cost - res[1].cost)) + ' less over the whole loan.';
  }
  var IDS = ['P', 'rate', 'n', 'kind', 'extra', 'fee', 'lumpAmt', 'lumpMonth', 'salary', 'budget', 'aRate', 'aKind', 'aN', 'aFee', 'bRate', 'bKind', 'bN', 'bFee'];
  try { var saved = JSON.parse(localStorage.getItem('emi-form') || '{}'); IDS.forEach(function (id) { if (saved[id] != null) $(id).value = saved[id]; }); } catch (_) {}
  IDS.forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  update();
})();
