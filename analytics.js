// Analytics engine: monthly aggregation, trend + seasonality forecast, RFM segmentation, churn risk.
(function(){
  const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const dayNum = d => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
  const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);

  function monthly(orders){
    const map = {};
    orders.forEach(o => { const k = o.date.slice(0, 7); (map[k] = map[k] || { revenue: 0, orders: 0 }); map[k].revenue += o.amount; map[k].orders++; });
    const keys = Object.keys(map).sort(); if (!keys.length) return [];
    let [y, m] = keys[0].split("-").map(Number); const [ey, em] = keys[keys.length - 1].split("-").map(Number);
    const out = [];
    while (y < ey || (y === ey && m <= em)){
      const k = y + "-" + String(m).padStart(2, "0"); out.push(Object.assign({ key: k, moy: m - 1 }, map[k] || { revenue: 0, orders: 0 }));
      if (++m > 12){ m = 1; y++; }
    }
    return out;
  }
  const label = key => MON[+key.slice(5, 7) - 1] + " " + key.slice(2, 4);

  // Linear trend fitted to monthly revenue, times a seasonal index per calendar month (needs 24+ months).
  function fit(series){
    const n = series.length, ts = series.map((_, i) => i), tm = mean(ts), ym = mean(series.map(s => s.revenue));
    let num = 0, den = 0; series.forEach((s, i) => { num += (i - tm) * (s.revenue - ym); den += (i - tm) * (i - tm); });
    const b = den ? num / den : 0, a = ym - b * tm, trend = i => Math.max(1, a + b * i);
    const idx = Array(12).fill(1); let seasonal = false;
    if (n >= 24){
      seasonal = true;
      const buckets = Array.from({ length: 12 }, () => []);
      series.forEach((s, i) => buckets[s.moy].push(s.revenue / trend(i)));
      const raw = buckets.map(x => x.length ? mean(x) : 1), avg = mean(raw); raw.forEach((v, i) => idx[i] = v / avg);
    }
    const ratios = series.map((s, i) => s.revenue / (trend(i) * idx[s.moy]));
    const sd = Math.sqrt(mean(ratios.map(r => (r - 1) * (r - 1))));
    return { n, trend, idx, sd, seasonal, lastKey: series[n - 1].key, lastMoy: series[n - 1].moy };
  }
  function predict(model, steps, uplift){
    const out = []; let [y, m] = model.lastKey.split("-").map(Number);
    for (let s = 1; s <= steps; s++){
      if (++m > 12){ m = 1; y++; }
      const base = model.trend(model.n - 1 + s) * model.idx[m - 1] * (1 + uplift), band = 1.28 * model.sd; // ~80% interval
      out.push({ key: y + "-" + String(m).padStart(2, "0"), v: base, lo: base * (1 - band), hi: base * (1 + band) });
    }
    return out;
  }
  function backtest(series){ // fit on all but last 3 months, compare with the real last 3
    if (series.length < 27) return null;
    const pred = predict(fit(series.slice(0, -3)), 3, 0), real = series.slice(-3);
    return mean(real.map((r, i) => Math.abs(r.revenue - pred[i].v) / (r.revenue || 1))) * 100;
  }

  const cuts = vals => { const s = vals.slice().sort((a, b) => a - b); return [0.2, 0.4, 0.6, 0.8].map(p => s[Math.min(s.length - 1, Math.floor(p * s.length))]); };
  const score = (v, c) => 1 + c.filter(x => v > x).length;

  function customers(orders){
    if (!orders.length) return { list: [], segments: [] };
    const asOf = Math.max(...orders.map(o => dayNum(o.date))) + 1, map = {};
    orders.forEach(o => { const d = dayNum(o.date), c = (map[o.cust] = map[o.cust] || { id: o.cust, region: o.region, first: d, last: d, freq: 0, spend: 0 });
      c.first = Math.min(c.first, d); c.last = Math.max(c.last, d); c.freq++; c.spend += o.amount; });
    const list = Object.values(map); list.forEach(c => { c.recency = asOf - c.last; });
    const rc = cuts(list.map(c => c.recency)), fc = cuts(list.map(c => c.freq));
    list.forEach(c => {
      c.R = 6 - score(c.recency, rc); c.F = score(c.freq, fc);
      c.segment = c.R >= 4 && c.F >= 4 ? "Champions" : c.F >= 4 && c.R >= 3 ? "Loyal" : c.R <= 2 && c.F >= 3 ? "At risk" : c.R >= 4 && c.F <= 2 ? "New or promising" : c.R <= 2 && c.F <= 2 ? "Lost" : "Potential";
      const gap = c.freq > 1 ? Math.max(7, (c.last - c.first) / (c.freq - 1)) : 60;
      c.risk = c.recency / (c.recency + 1.5 * gap); // 0 to 1: how overdue the customer is versus their own rhythm
    });
    const total = list.reduce((s, c) => s + c.spend, 0), names = ["Champions", "Loyal", "Potential", "New or promising", "At risk", "Lost"];
    const segments = names.map(n => { const g = list.filter(c => c.segment === n); return { name: n, count: g.length, revenue: g.reduce((s, c) => s + c.spend, 0), share: total ? g.reduce((s, c) => s + c.spend, 0) / total : 0 }; });
    return { list, segments };
  }
  function groupBy(orders, field){
    const m = {}; orders.forEach(o => m[o[field]] = (m[o[field]] || 0) + o.amount);
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }
  window.Analytics = { monthly, label, fit, predict, backtest, customers, groupBy };
})();
