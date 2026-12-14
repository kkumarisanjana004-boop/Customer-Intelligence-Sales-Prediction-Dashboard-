(function(){
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const svg = (tag, attrs, text) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text !== undefined) n.textContent = text; return n; };
  const inr = n => n >= 1e7 ? "₹" + (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? "₹" + (n / 1e5).toFixed(2) + " L" : "₹" + Math.round(n).toLocaleString("en-IN");
  const pct = n => (n >= 0 ? "+" : "") + n.toFixed(1) + "%";
  let orders = window.DEMO_ORDERS, usingDemo = true, series = [], forecastRows = [];

  // ---- charts ----
  function lineChart(box, actual, fc){
    box.replaceChildren();
    const W = 760, H = 300, L = 56, B = 28, T = 10, Rr = 10, all = actual.concat(fc);
    const max = Math.max(...actual.map(p => p.v), ...fc.map(p => p.hi || p.v), 1) * 1.1;
    const x = i => L + i * (W - L - Rr) / Math.max(1, all.length - 1), y = v => T + (H - T - B) * (1 - v / max);
    const s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Monthly revenue chart" });
    for (let g = 0; g <= 4; g++){ const v = max * g / 4;
      s.appendChild(svg("line", { x1: L, x2: W - Rr, y1: y(v), y2: y(v), stroke: "#dce2ea" }));
      s.appendChild(svg("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }, inr(v).replace(".00", ""))); }
    const step = Math.ceil(all.length / 9);
    all.forEach((p, i) => { if (i % step === 0) s.appendChild(svg("text", { x: x(i), y: H - 8, "text-anchor": "middle" }, Analytics.label(p.key))); });
    if (fc.length){
      const n = actual.length - 1, up = fc.map((p, i) => x(n + 1 + i) + "," + y(p.hi)), lo = fc.map((p, i) => x(n + 1 + i) + "," + y(p.lo)).reverse();
      s.appendChild(svg("polygon", { points: x(n) + "," + y(actual[n].v) + " " + up.join(" ") + " " + lo.join(" "), fill: "#fdecc8" }));
      s.appendChild(svg("polyline", { points: [x(n) + "," + y(actual[n].v)].concat(fc.map((p, i) => x(n + 1 + i) + "," + y(p.v))).join(" "), fill: "none", stroke: "#e08e00", "stroke-width": 2.5, "stroke-dasharray": "6 4" }));
    }
    s.appendChild(svg("polyline", { points: actual.map((p, i) => x(i) + "," + y(p.v)).join(" "), fill: "none", stroke: "#2a6f97", "stroke-width": 2.5 }));
    box.appendChild(s);
  }
  function bars(box, entries){
    box.replaceChildren(); const max = entries.length ? entries[0][1] : 1;
    entries.forEach(([k, v]) => { const r = el("div", "row"); r.appendChild(el("span", "", k));
      const m = el("div", "meter"), i = el("i"); i.style.width = (v / max * 100) + "%"; m.appendChild(i); r.appendChild(m); r.appendChild(el("b", "", inr(v))); box.appendChild(r); });
  }
  function table(t, head, rows, numFrom){
    t.replaceChildren(); const tr = el("tr");
    head.forEach((h, i) => tr.appendChild(el("th", i >= numFrom ? "n" : "", h))); const th = el("thead"); th.appendChild(tr); t.appendChild(th);
    const tb = el("tbody"); rows.forEach(r => { const row = el("tr");
      r.forEach((c, i) => { const td = el("td", i >= numFrom ? "n" : ""); if (c instanceof Node) td.appendChild(c); else td.textContent = c; row.appendChild(td); }); tb.appendChild(row); });
    t.appendChild(tb);
  }
  function kpi(label, value, sub, cls){ const k = el("div", "kpi"); k.appendChild(el("span", "", label)); k.appendChild(el("b", "", value)); if (sub) k.appendChild(el("small", cls || "muted", sub)); return k; }

  // ---- views ----
  function renderOverview(){
    const rev = orders.reduce((s, o) => s + o.amount, 0), cust = new Set(orders.map(o => o.cust)).size, n = series.length;
    const last = series[n - 1], prev = series[n - 2], g = prev && prev.revenue ? (last.revenue / prev.revenue - 1) * 100 : 0;
    const k = $("kpis"); k.replaceChildren();
    k.appendChild(kpi("Total revenue", inr(rev), n + " months"));
    k.appendChild(kpi("Orders", orders.length.toLocaleString("en-IN")));
    k.appendChild(kpi("Customers", cust.toLocaleString("en-IN")));
    k.appendChild(kpi("Average order value", inr(rev / orders.length)));
    k.appendChild(kpi("Latest month", inr(last.revenue), pct(g) + " vs previous month", g >= 0 ? "up" : "down"));
    lineChart($("trend"), series.map(s => ({ key: s.key, v: s.revenue })), []);
    bars($("bycat"), Analytics.groupBy(orders, "category")); bars($("byreg"), Analytics.groupBy(orders, "region"));
  }
  function renderForecast(){
    const h = +$("horizon").value, up = +$("uplift").value / 100; $("upliftval").textContent = (up >= 0 ? "+" : "") + Math.round(up * 100) + "%";
    const model = Analytics.fit(series), fc = Analytics.predict(model, h, up), mape = Analytics.backtest(series), n = series.length;
    forecastRows = fc;
    const total = fc.reduce((s, p) => s + p.v, 0), prior = series.slice(-h).reduce((s, p) => s + p.revenue, 0), ch = prior ? (total / prior - 1) * 100 : 0;
    const k = $("fkpis"); k.replaceChildren();
    k.appendChild(kpi("Forecast, next " + h + " months", inr(total), pct(ch) + " vs last " + h + " months", ch >= 0 ? "up" : "down"));
    k.appendChild(kpi("Next month", inr(fc[0].v), Analytics.label(fc[0].key)));
    k.appendChild(kpi("Backtest error (MAPE)", mape == null ? "n/a" : mape.toFixed(1) + "%", mape == null ? "needs 27+ months" : "last 3 months held out"));
    lineChart($("fchart"), series.map(s => ({ key: s.key, v: s.revenue })), fc.map(p => ({ key: p.key, v: p.v, lo: p.lo, hi: p.hi })));
    table($("ftable"), ["Month", "Forecast", "Low (80%)", "High (80%)"], fc.map(p => [Analytics.label(p.key), inr(p.v), inr(p.lo), inr(p.hi)]), 1);
    $("method").textContent = "Method: a straight-line trend fitted to monthly revenue" + (model.seasonal ? ", multiplied by a seasonal index for each calendar month" : " (seasonality is off because there are fewer than 24 months of data)") + ". The range is the forecast plus or minus 1.28 standard deviations of past error. This is a simple statistical baseline, so treat it as a guide and not a guarantee. The what-if slider scales the forecast to test a growth or decline scenario.";
  }
  function renderCustomers(){
    const c = Analytics.customers(orders);
    table($("segtable"), ["Segment", "Customers", "Revenue", "Share of revenue"], c.segments.map(s => [s.name, String(s.count), inr(s.revenue), (s.share * 100).toFixed(0) + "%"]), 1);
    const risky = c.list.filter(x => x.risk > 0.55 && x.freq >= 3).sort((a, b) => b.spend - a.spend).slice(0, 10);
    table($("risktable"), ["Customer", "Region", "Segment", "Orders", "Total spend", "Days since order", "Risk"],
      risky.map(x => [x.id, x.region, x.segment, String(x.freq), inr(x.spend), String(x.recency), el("span", "tag hi", Math.round(x.risk * 100) + "%")]), 3);
  }
  function renderAll(){
    series = Analytics.monthly(orders);
    const days = orders.map(o => o.date).sort();
    $("datainfo").textContent = (usingDemo ? "Demo data: " : "Your data: ") + orders.length.toLocaleString("en-IN") + " orders, " + days[0] + " to " + days[days.length - 1] + ".";
    renderOverview(); renderForecast(); renderCustomers();
  }

  // ---- CSV upload and export ----
  function parseCsv(text){
    const lines = text.replace(/\r/g, "").split("\n").filter(l => l.trim()); if (lines.length < 2) throw new Error("The file has no data rows.");
    const head = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/^\ufeff/, ""));
    const ix = n => head.indexOf(n); const [d, c, a, r, g] = ["order_date", "customer_id", "amount", "region", "category"].map(ix);
    if (d < 0 || c < 0 || a < 0) throw new Error("Missing columns. Required: order_date, customer_id, amount.");
    const out = []; let skipped = 0;
    lines.slice(1).forEach(line => {
      const p = line.split(","), dt = new Date((p[d] || "").trim()), amt = parseFloat((p[a] || "").replace(/[^0-9.\-]/g, ""));
      if (isNaN(dt) || isNaN(amt) || !(p[c] || "").trim()){ skipped++; return; }
      out.push({ date: dt.toISOString().slice(0, 10), cust: p[c].trim(), amount: amt, region: (p[r] || "").trim() || "Unknown", category: (p[g] || "").trim() || "Unknown" });
    });
    if (out.length < 30) throw new Error("Need at least 30 valid rows to analyse.");
    return { out, skipped };
  }
  $("file").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { try {
        const { out, skipped } = parseCsv(String(rd.result)); orders = out.sort((x, y) => x.date < y.date ? -1 : 1); usingDemo = false;
        $("msg").textContent = "Loaded " + out.length + " rows" + (skipped ? ", skipped " + skipped + " invalid." : "."); renderAll();
      } catch (err){ $("msg").textContent = err.message; } };
    rd.readAsText(f); e.target.value = "";
  });
  $("demo").addEventListener("click", () => { orders = window.DEMO_ORDERS; usingDemo = true; $("msg").textContent = ""; renderAll(); });
  $("export").addEventListener("click", () => {
    const csv = "month,forecast,low_80,high_80\n" + forecastRows.map(p => [p.key, Math.round(p.v), Math.round(p.lo), Math.round(p.hi)].join(",")).join("\n") + "\n";
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "sales_forecast.csv"; a.click(); URL.revokeObjectURL(a.href);
  });
  $("horizon").addEventListener("change", renderForecast); $("uplift").addEventListener("input", renderForecast);

  document.querySelectorAll(".nav button").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".nav button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab);
  }));
  renderAll();
})();
