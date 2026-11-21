// Multistore dashboard.
(function () {
  "use strict";
  var $ = FS.$, $$ = FS.$$, esc = FS.esc, fmt = FS.fmt, icon = FS.icon;
  var charts = {}, state = { period: "all", store: "", cost: "food", sort: "margin", dir: -1 };
  var GREEN = "#1F6A8C", GREEN_MID = "#1F6A8C", BAR = "#B4BBBF", AMBER = "#2F3437", RED = "#A23825";
  var S1 = "#4FB3DE", S2 = "#2F3437", S3 = "#9AA3A9", S4 = "#1F6A8C";

  Chart.defaults.font.family = '"Inter", "Segoe UI", system-ui, sans-serif';
  Chart.defaults.font.size = window.innerWidth < 600 ? 12 : 14;
  Chart.defaults.color = "#596065";
  Chart.defaults.borderColor = "#E6E4DD";
  Chart.defaults.plugins.tooltip.backgroundColor = "#2F3437";
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 4;

  function months() {
    var all = MS.months();
    if (state.period === "all") return all;
    return all.filter(function (m) { return MS.quarterOf(m) === state.period; });
  }
  function filter(withStore) { return { months: months(), stores: withStore && state.store ? [state.store] : null }; }
  function chart(id, cfg) { if (charts[id]) charts[id].destroy(); charts[id] = new Chart(document.getElementById(id), cfg); return charts[id]; }
  var pts = function (v) { return (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1) + " pts"; };

  function renderState() {
    var n = FS.Log.all().length;
    $("#data-state").innerHTML = FS.DB.edited
      ? '<span class="pill-note">' + icon("edit") + "Showing your edited figures" + (n ? " · " + n + " change" + (n === 1 ? "" : "s") : "") + '</span><button class="btn btn-sm btn-ghost-light" type="button" id="reset-db">' + icon("refresh") + "Reset to original data</button>"
      : '<span class="pill-note">' + icon("database") + "7 stores · " + MS.monthLabel(MS.months()[0]) + " – " + MS.monthLabel(MS.months().slice(-1)[0]) + " · anonymised, ratios real</span>";
    var r = $("#reset-db");
    if (r) r.addEventListener("click", function () {
      FS.UI.confirm("Reset to the original data?", "This removes every monthly figure you entered or corrected in this browser.", "Reset data", true).then(function (ok) { if (ok) { FS.DB.reset(); FS.UI.toast("Data reset to the original figures.", "ok"); } });
    });
    var ms = months(), span = ms.length ? MS.monthLabel(ms[0]) + (ms.length > 1 ? " – " + MS.monthLabel(ms[ms.length - 1]) : "") : "no months";
    var label = (state.period === "all" ? "" : state.period + ": ") + span;
    $("#filter-label").textContent = label + (state.store ? " · " + state.store : " · all 7 stores");
  }

  function renderKpis() {
    var t = MS.totals(filter(true));
    var tiles = [
      { k: "turnover", label: "Gross turnover", ic: "coins", v: t.turnover, f: fmt.nairaShort, d: '<span class="delta flat">target ' + fmt.nairaShort(t.target) + "</span>" },
      { k: "ach", label: "% of sales target", ic: "chart", v: t.ach * 100, f: function (v) { return v.toFixed(1) + "%"; }, d: '<span class="delta ' + (t.ach >= 1 ? "up" : "down") + '">' + (t.ach >= 1 ? "▲ above" : "▼ below") + " target</span>" },
      { k: "nop", label: "Net operating profit", ic: "zap", v: t.nop, f: fmt.nairaShort, d: '<span class="delta ' + (t.nop >= 0 ? "flat" : "down") + '">' + (t.nop >= 0 ? "profit" : "loss") + " in the period</span>" },
      { k: "margin", label: "Profit margin", ic: "layers", v: t.margin * 100, f: function (v) { return v.toFixed(1) + "%"; }, d: '<span class="delta ' + (t.margin >= t.budgetMargin - 0.0005 ? "up" : "down") + '">' + pts(t.margin - t.budgetMargin) + " vs budget " + fmt.pct(t.budgetMargin) + "</span>" },
      { k: "food", label: "Food cost", ic: "box", v: t.foodPct * 100, f: function (v) { return v.toFixed(1) + "%"; }, d: '<span class="delta ' + (t.foodPct <= t.budgetFoodPct ? "up" : "down") + '">' + pts(t.foodPct - t.budgetFoodPct) + " vs budget " + fmt.pct(t.budgetFoodPct) + "</span>" },
      { k: "bank", label: "Bank charges", ic: "receipt", v: t.bank, f: fmt.nairaShort, d: '<span class="delta ' + (t.bank <= t.budget.bank ? "up" : "down") + '">' + (t.budget.bank ? (t.bank / t.budget.bank - 1 >= 0 ? "▲ " : "▼ ") + fmt.pct(Math.abs(t.bank / t.budget.bank - 1), 0) + " vs budget" : "") + "</span>" }
    ];
    $("#kpis").innerHTML = tiles.map(function (x) { return '<button class="kpi hover-lift" type="button" data-k="' + x.k + '"><span class="label">' + icon(x.ic) + x.label + '</span><span class="value">0</span>' + x.d + "</button>"; }).join("");
    tiles.forEach(function (x) { FS.UI.countUp($('[data-k="' + x.k + '"] .value'), x.v, x.f); });
    $$("#kpis .kpi").forEach(function (b) { b.addEventListener("click", function () { kpiModal(b.dataset.k); }); });
  }

  function renderTrend() {
    var rows = MS.byMonth(filter(true));
    var best = rows.reduce(function (a, r) { return r.ach > a.ach ? r : a; }, rows[0] || { ach: 0 });
    var below = rows.filter(function (r) { return r.ach < 1; }).map(function (r) { return MS.monthShort(r.month); });
    $("#trend-note").textContent = rows.length ? (below.length ? "Below target in " + below.join(", ") + ". " : "On or above target every month. ") + "Best month: " + MS.monthLabel(best.month) + " at " + fmt.pct(best.ach, 0) + " of target." : "";
    chart("trend", {
      type: "bar",
      data: { labels: rows.map(function (r) { return MS.monthShort(r.month); }), datasets: [
        { label: "Target", data: rows.map(function (r) { return r.target; }), backgroundColor: BAR, borderRadius: 3, maxBarThickness: 36 },
        { label: "Actual", data: rows.map(function (r) { return r.turnover; }), backgroundColor: rows.map(function (r) { return r.ach >= 1 ? GREEN_MID : AMBER; }), borderRadius: 3, maxBarThickness: 36 }
      ] },
      options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " " + c.dataset.label + ": " + fmt.naira(c.parsed.y); }, afterBody: function (it) { var r = rows[it[0].dataIndex]; return "\n" + fmt.pct(r.ach) + " of target · margin " + fmt.pct(r.margin); } } } },
        scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return fmt.nairaShort(v); } } }, x: { grid: { display: false } } } }
    });
  }

  function storeRows() { return MS.byStore({ months: months() }); }

  function renderAch() {
    var rows = storeRows().sort(function (a, b) { return b.ach - a.ach; });
    chart("ach", {
      type: "bar",
      data: { labels: rows.map(function (r) { return r.store; }), datasets: [{ data: rows.map(function (r) { return r.ach * 100; }), backgroundColor: rows.map(function (r) { return r.store === state.store ? AMBER : r.ach >= 1 ? GREEN_MID : r.ach >= 0.9 ? BAR : RED; }), borderRadius: 3, barThickness: 18 }] },
      options: { indexAxis: "y", maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { var r = rows[c.dataIndex]; return [" " + c.parsed.x.toFixed(1) + "% of target", " " + fmt.naira(r.turnover) + " of " + fmt.naira(r.target)]; } } } },
        scales: { x: { beginAtZero: true, ticks: { callback: function (v) { return v + "%"; } } }, y: { grid: { display: false } } },
        onClick: function (e, els) { if (els.length) storeModal(rows[els[0].index].store); },
        onHover: function (e, els) { e.native.target.style.cursor = els.length ? "pointer" : "default"; } }
    });
  }

  function renderMargin() {
    var rows = storeRows();
    chart("margin", {
      type: "bar",
      data: { labels: rows.map(function (r) { return r.store; }), datasets: [
        { label: "Actual", data: rows.map(function (r) { return r.margin * 100; }), backgroundColor: rows.map(function (r) { return r.margin < 0 ? RED : S1; }), borderRadius: 3, maxBarThickness: 22 },
        { label: "Budget", data: rows.map(function (r) { return r.budgetMargin * 100; }), backgroundColor: S2, borderRadius: 3, maxBarThickness: 22 }
      ] },
      options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " " + c.dataset.label + ": " + c.parsed.y.toFixed(1) + "%"; } } } },
        scales: { y: { ticks: { callback: function (v) { return v + "%"; } } }, x: { grid: { display: false } } },
        onClick: function (e, els) { if (els.length) storeModal(rows[els[0].index].store); },
        onHover: function (e, els) { e.native.target.style.cursor = els.length ? "pointer" : "default"; } }
    });
  }

  function renderMix() {
    var rows = storeRows();
    var ds = [["foodPct", "Food cost", S1], ["varPct", "Variable overheads", S2], ["fixPct", "Fixed overheads", S3], ["margin", "Operating profit", S4]];
    chart("mix", {
      type: "bar",
      data: { labels: rows.map(function (r) { return r.store + (r.format === "Pizzeria" ? " (pizzeria)" : ""); }), datasets: ds.map(function (d) { return { label: d[1], data: rows.map(function (r) { return r[d[0]] * 100; }), backgroundColor: d[2], borderColor: "#FFFFFF", borderWidth: 1, maxBarThickness: 26 }; }) },
      options: { indexAxis: "y", maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " " + c.dataset.label + ": " + c.parsed.x.toFixed(1) + "%"; } } } },
        scales: { x: { stacked: true, min: -15, max: 115, ticks: { callback: function (v) { return v + "%"; } } }, y: { stacked: true, grid: { display: false } } } }
    });
  }

  var COST = { food: ["food", "Food cost"], bank: ["bank", "Bank charges"], repairs: ["repairs", "Repairs & maintenance"], advertising: ["advertising", "Advertising"] };
  function renderCost() {
    var k = state.cost, rows = storeRows(), t = MS.totals({ months: months() });
    var actual = t[k], budget = t.budget[k];
    var v = rows.map(function (r) { return r.budget[k] ? r[k] / r.budget[k] - 1 : 0; });
    $$("#cost-seg button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === k)); });
    $("#cost-note").innerHTML = k === "advertising"
      ? "<strong>" + fmt.naira(budget - actual) + "</strong> of the " + fmt.naira(budget) + " advertising budget (" + fmt.pct((budget - actual) / budget, 0) + ") was not spent."
      : "<strong>" + fmt.naira(actual) + "</strong> spent against " + fmt.naira(budget) + " budgeted: " + (actual >= budget ? "over by " : "under by ") + fmt.naira(Math.abs(actual - budget)) + " (" + (actual >= budget ? "+" : "−") + fmt.pct(Math.abs(actual / budget - 1), 0) + ").";
    chart("cost", {
      type: "bar",
      data: { labels: rows.map(function (r) { return r.store; }), datasets: [{ data: v.map(function (x) { return x * 100; }), backgroundColor: v.map(function (x) { return k === "advertising" ? (x < -0.2 ? AMBER : BAR) : x > 0.25 ? RED : x > 0 ? BAR : GREEN_MID; }), borderRadius: 3, maxBarThickness: 44 }] },
      options: { maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { var r = rows[c.dataIndex]; return [" " + (c.parsed.y >= 0 ? "+" : "") + c.parsed.y.toFixed(0) + "% against budget", " " + fmt.naira(r[k]) + " vs " + fmt.naira(r.budget[k])]; } } } },
        scales: { y: { ticks: { callback: function (x) { return (x > 0 ? "+" : "") + x + "%"; } } }, x: { grid: { display: false } } } }
    });
  }

  var COLS = [
    { k: "store", h: "Store" }, { k: "target", h: "Target", f: fmt.nairaShort, num: 1 }, { k: "turnover", h: "Turnover", f: fmt.nairaShort, num: 1 },
    { k: "ach", h: "% of target", f: function (v) { return fmt.pct(v); }, num: 1 }, { k: "foodPct", h: "Food cost", f: function (v) { return fmt.pct(v); }, num: 1 },
    { k: "fixPct", h: "Fixed costs", f: function (v) { return fmt.pct(v); }, num: 1 }, { k: "margin", h: "Margin", f: function (v) { return fmt.pct(v); }, num: 1 },
    { k: "budgetMargin", h: "Budget margin", f: function (v) { return fmt.pct(v); }, num: 1 }, { k: "status", h: "Status" }
  ];
  function renderLeague() {
    var rows = storeRows().sort(function (a, b) { return state.sort === "store" ? a.store.localeCompare(b.store, undefined, { numeric: true }) * state.dir : (a[state.sort] - b[state.sort]) * state.dir; });
    var all = MS.totals({ months: months() }); all.store = "All stores";
    var row = function (r, total) {
      var st = MS.status(r);
      return "<tr" + (total ? ' style="font-weight:600;background:var(--tint)"' : ' class="clickable" data-store="' + r.store + '"') + ">" + COLS.map(function (c) {
        if (c.k === "status") return "<td>" + (total ? "" : '<span class="pill ' + st.cls + '">' + st.text + "</span>") + "</td>";
        var v = r[c.k];
        if (c.k === "ach" && !total) return '<td class="num"><span class="stockbar" style="width:70px"><i style="width:' + Math.min(100, v / 2 * 100) + '%;background:' + (v >= 1 ? GREEN_MID : AMBER) + '"></i></span>' + c.f(v) + "</td>";
        return '<td class="' + (c.num ? "num" : "") + '"' + (c.k === "margin" && v < 0 ? ' style="color:var(--bad);font-weight:600"' : "") + ">" + (c.f ? c.f(v) : esc(v)) + "</td>";
      }).join("") + "</tr>";
    };
    $("#league").innerHTML = "<thead><tr>" + COLS.map(function (c) {
      return c.k === "status" ? '<th scope="col">Status</th>' : '<th scope="col" class="' + (c.num ? "num" : "") + '" aria-sort="' + (state.sort === c.k ? (state.dir > 0 ? "ascending" : "descending") : "none") + '"><button type="button" data-sort="' + c.k + '">' + c.h + "</button></th>";
    }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return row(r); }).join("") + row(all, true) + "</tbody>";
  }

  function renderChecks() {
    var rows = FS.DB.rows("SELECT * FROM board_pack_checks WHERE matches = 0 ORDER BY month, store");
    var total = FS.DB.val("SELECT COUNT(*) FROM board_pack_checks");
    $("#check-pill").innerHTML = '<span class="pill bad">' + rows.length + " of " + total + " figures were stale</span>";
    $("#checks").innerHTML = '<thead><tr><th>Month reported</th><th>Store</th><th class="num">Board pack showed</th><th class="num">Store P&amp;L says</th><th class="num">Difference</th><th>The board figure was really</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td>" + MS.monthLabel(r.month) + "</td><td>" + esc(r.store) + '</td><td class="num">' + fmt.naira(r.board_pack) + '</td><td class="num">' + fmt.naira(r.store_pnl) + '</td><td class="num" style="color:var(--bad)">' + fmt.naira(r.board_pack - r.store_pnl) + '</td><td><span class="pill bad">' + MS.monthLabel(r.board_value_from) + "'s figure</span></td></tr>"; }).join("") + "</tbody>";
  }

  // ---------------------------------------------------------------- pop-ups
  function storeModal(store) {
    var t = MS.totals({ stores: [store], months: months() });
    var rows = MS.byMonth({ stores: [store], months: months() });
    var st = MS.status(t);
    var m = FS.UI.modal({
      wide: true, title: store + " · " + (FS.DB.val("SELECT format FROM stores WHERE store = ?", [store])),
      subtitle: '<span class="pill ' + st.cls + '">' + st.text + "</span> " + fmt.pct(t.ach) + " of target · margin " + fmt.pct(t.margin) + " (budget " + fmt.pct(t.budgetMargin) + ") · food cost " + fmt.pct(t.foodPct),
      body: '<div class="kpis"><div class="kpi"><span class="label">Turnover</span><span class="value">' + fmt.nairaShort(t.turnover) + '</span><span class="hint">target ' + fmt.nairaShort(t.target) + '</span></div><div class="kpi"><span class="label">Operating profit</span><span class="value">' + fmt.nairaShort(t.nop) + '</span></div><div class="kpi"><span class="label">Fixed costs</span><span class="value">' + fmt.pct(t.fixPct) + '</span><span class="hint">of net turnover</span></div><div class="kpi"><span class="label">Bank charges</span><span class="value">' + (t.budget.bank ? (t.bank >= t.budget.bank ? "+" : "−") + fmt.pct(Math.abs(t.bank / t.budget.bank - 1), 0) : "–") + '</span><span class="hint">vs budget</span></div></div>' +
        '<div class="chart-box short"><canvas id="store-chart" role="img" aria-label="Monthly turnover and target"></canvas></div>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th class="num">Target</th><th class="num">Turnover</th><th class="num">% of target</th><th class="num">Op. profit</th><th class="num">Margin</th></tr></thead><tbody>' +
        rows.map(function (r) { return "<tr><td>" + MS.monthLabel(r.month) + '</td><td class="num">' + fmt.naira(r.target) + '</td><td class="num">' + fmt.naira(r.turnover) + '</td><td class="num"' + (r.ach < 1 ? ' style="color:var(--bad)"' : "") + ">" + fmt.pct(r.ach) + '</td><td class="num">' + fmt.naira(r.nop) + '</td><td class="num"' + (r.margin < 0 ? ' style="color:var(--bad);font-weight:600"' : "") + ">" + fmt.pct(r.margin) + "</td></tr>"; }).join("") + "</tbody></table></div>",
      foot: '<button class="btn" type="button" data-x>Close</button><button class="btn btn-outline" type="button" data-only>' + icon("search") + "Filter the dashboard to " + esc(store) + '</button><a class="btn btn-primary" href="records.html">Open its monthly P&amp;L</a>'
    });
    m.$("[data-x]").addEventListener("click", m.close);
    m.$("[data-only]").addEventListener("click", function () { state.store = store; $("#store").value = store; m.close(); renderAll(); FS.UI.toast("Showing " + store + " only. Choose 'All stores' to go back.", "info"); });
    new Chart(m.$("#store-chart"), { type: "bar", data: { labels: rows.map(function (r) { return MS.monthShort(r.month); }), datasets: [{ label: "Target", data: rows.map(function (r) { return r.target; }), backgroundColor: BAR, borderRadius: 3 }, { label: "Actual", data: rows.map(function (r) { return r.turnover; }), backgroundColor: rows.map(function (r) { return r.ach >= 1 ? GREEN_MID : AMBER; }), borderRadius: 3 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return fmt.nairaShort(v); } } }, x: { grid: { display: false } } } } });
  }

  function kpiModal(k) {
    var rows = storeRows();
    var spec = {
      turnover: { t: "Turnover by store", col: "Turnover", v: function (r) { return fmt.naira(r.turnover); }, s: function (r) { return r.turnover; } },
      ach: { t: "% of sales target by store", col: "% of target", v: function (r) { return fmt.pct(r.ach); }, s: function (r) { return r.ach; } },
      nop: { t: "Operating profit by store", col: "Operating profit", v: function (r) { return fmt.naira(r.nop); }, s: function (r) { return r.nop; } },
      margin: { t: "Margin against budget", col: "Margin vs budget", v: function (r) { return fmt.pct(r.margin) + " vs " + fmt.pct(r.budgetMargin); }, s: function (r) { return r.margin; } },
      food: { t: "Food cost by store", col: "Food cost vs budget", v: function (r) { return fmt.pct(r.foodPct) + " vs " + fmt.pct(r.budgetFoodPct); }, s: function (r) { return -r.foodPct; } },
      bank: { t: "Bank charges by store", col: "Actual vs budget", v: function (r) { return fmt.naira(r.bank) + " vs " + fmt.naira(r.budget.bank); }, s: function (r) { return r.budget.bank - r.bank; } }
    }[k];
    rows.sort(function (a, b) { return spec.s(b) - spec.s(a); });
    var m = FS.UI.modal({
      title: spec.t, subtitle: "Best first. Click a store to open it.",
      body: '<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Store</th><th class="num">' + spec.col + "</th><th>Status</th></tr></thead><tbody>" +
        rows.map(function (r, i) { var st = MS.status(r); return '<tr class="clickable" data-store="' + r.store + '"><td>' + (i + 1) + "</td><td>" + esc(r.store) + '</td><td class="num">' + spec.v(r) + '</td><td><span class="pill ' + st.cls + '">' + st.text + "</span></td></tr>"; }).join("") + "</tbody></table></div>",
      foot: '<button class="btn" type="button" data-x>Close</button><a class="btn btn-primary" href="recommendations.html">See the recommendations</a>'
    });
    m.$("[data-x]").addEventListener("click", m.close);
    $$("tr[data-store]", m.el).forEach(function (tr) { tr.addEventListener("click", function () { m.close(); setTimeout(function () { storeModal(tr.dataset.store); }, 280); }); });
  }

  function renderAll() { renderState(); renderKpis(); renderTrend(); renderAch(); renderMargin(); renderMix(); renderCost(); renderLeague(); renderChecks(); }

  FS.boot("dashboard", {
    ready: function () {
      $("#store").innerHTML = '<option value="">All stores</option>' + MS.stores().map(function (s) { return "<option>" + esc(s.store) + "</option>"; }).join("");
      $("#period").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; state.period = b.dataset.p; $$("#period button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); renderAll(); });
      $("#store").addEventListener("change", function (e) { state.store = e.target.value; renderAll(); });
      $("#cost-seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { state.cost = b.dataset.k; renderCost(); } });
      $("#league").addEventListener("click", function (e) {
        var s = e.target.closest("[data-sort]");
        if (s) { if (state.sort === s.dataset.sort) state.dir *= -1; else { state.sort = s.dataset.sort; state.dir = s.dataset.sort === "store" ? 1 : -1; } renderLeague(); return; }
        var tr = e.target.closest("tr[data-store]"); if (tr) storeModal(tr.dataset.store);
      });
      document.addEventListener("fs:data", renderAll);
      renderAll();
    }
  });
})();
