// Recommendations: every value is computed from the current data.
(function () {
  "use strict";
  var $ = FS.$, $$ = FS.$$, esc = FS.esc, fmt = FS.fmt, icon = FS.icon;
  var GREEN_MID = "#1F6A8C", BAR = "#B4BBBF", AMBER = "#2F3437", RED = "#A23825", S1 = "#4FB3DE", S2 = "#2F3437";
  var charts = [], simChart = null, D;

  Chart.defaults.font.family = '"Inter", "Segoe UI", system-ui, sans-serif';
  Chart.defaults.font.size = window.innerWidth < 600 ? 12 : 14;
  Chart.defaults.color = "#596065";
  Chart.defaults.borderColor = "#E6E4DD";
  Chart.defaults.plugins.tooltip.backgroundColor = "#2F3437";

  function facts() {
    var t = MS.totals(), stores = MS.byStore(), months = MS.byMonth();
    var byName = {}; stores.forEach(function (s) { byName[s.store] = s; });
    var worst = stores.slice().sort(function (a, b) { return a.margin - b.margin; })[0];
    var best = stores.slice().sort(function (a, b) { return b.margin - a.margin; })[0];
    // The worst store has its own turnaround plan, so the rent action targets the next-highest fixed-cost share.
    var rent = stores.filter(function (s) { return s.store !== worst.store; }).sort(function (a, b) { return b.fixPct - a.fixPct; })[0];
    var weak = months.filter(function (m) { return m.ach < 1; });
    var checks = FS.DB.one("SELECT COUNT(*) AS n, SUM(matches = 0) AS stale FROM board_pack_checks");
    return {
      t: t, stores: stores, byName: byName, months: months, worst: worst, best: best, rent: rent, weak: weak, checks: checks,
      gap: (t.budgetMargin - t.margin) * t.net,
      foodExcess: (t.foodPct - t.budgetFoodPct) * t.net,
      onePoint: 0.01 * t.net,
      bankOver: t.bank - t.budget.bank, repairsOver: t.repairs - t.budget.repairs, adUnspent: t.budget.advertising - t.advertising,
      weakGap: weak.reduce(function (a, m) { return a + (m.target - m.turnover); }, 0)
    };
  }

  // ---------------------------------------------------------------- the seven recommendations
  function recs(f) {
    var t = f.t, w = f.worst, r = f.rent;
    var ws = function (s) { return s.store; };
    return [
      { id: "food", title: "Bring food cost back to budget", value: f.foodExcess, valueText: fmt.nairaShort(f.foodExcess), valueNote: "of profit lost to food cost above budget", impact: 3, effort: 2, priority: "High", owner: "Operations and head chefs",
        why: "Food cost ran at " + fmt.pct(t.foodPct) + " of net turnover against " + fmt.pct(t.budgetFoodPct) + " budgeted. It is the single biggest reason profit missed budget. Every percentage point recovered is worth about " + fmt.nairaShort(f.onePoint) + " over eight months.",
        steps: ["Standard portion specs and recipe cards for every menu item", "Daily waste logs reviewed by the store manager", "A weekly check of actual food cost against theoretical cost", "Renegotiate prices on the ten most-used ingredients"],
        kpi: { name: "Food cost % of net turnover", now: fmt.pct(t.foodPct), target: fmt.pct(t.budgetFoodPct) + " or lower" },
        chart: function (el) { var s = f.stores.slice().sort(function (a, b) { return b.foodPct - a.foodPct; }); return bar(el, s.map(ws), s.map(function (x) { return x.foodPct * 100; }), s.map(function (x) { return x.foodPct > t.budgetFoodPct ? RED : GREEN_MID; }), "%", t.budgetFoodPct * 100, "Budget " + fmt.pct(t.budgetFoodPct)); },
        evidence: "Food cost by store. Stores above the line are over the group budget." },

      { id: "store5", title: "Turn around " + w.store, value: Math.max(0, -w.nop), valueText: fmt.nairaShort(Math.max(0, -w.nop)), valueNote: "lost in eight months; break-even alone recovers this", impact: 2, effort: 3, priority: w.margin < 0 ? "High" : "Medium", owner: "Board and store manager",
        why: w.store + " is the weakest store with a " + fmt.pct(w.margin) + " margin, against a budgeted " + fmt.pct(w.budgetMargin) + ". Food cost is " + fmt.pct(w.foodPct) + " of its sales and fixed costs " + fmt.pct(w.fixPct) + ". Reaching its budgeted margin would be worth " + fmt.nairaShort(w.budgetMargin * w.net - w.nop) + ".",
        steps: ["Review menu mix and supplier prices, starting with food cost", "Review the lease, staffing levels and opening hours", "Set a 90-day break-even plan with monthly checkpoints", "Board decision at day 90: continue, restructure or exit"],
        kpi: { name: w.store + " operating margin", now: fmt.pct(w.margin), target: "0% by day 90, then " + fmt.pct(w.budgetMargin) },
        chart: function (el) { return stack(el, [w, f.best], ["foodPct", "varPct", "fixPct", "margin"]); },
        evidence: "Where each ₦ goes: " + w.store + " against the best store, " + f.best.store + "." },

      { id: "rent", title: "Renegotiate " + r.store + "'s occupancy costs", value: 0.05 * r.net, valueText: fmt.nairaShort(0.05 * r.net), valueNote: "for every 5-point cut in its fixed-cost share", impact: 2, effort: 3, priority: "Medium", owner: "Directors",
        why: r.store + " has the highest fixed costs outside " + w.store + ", " + fmt.pct(r.fixPct) + " of net turnover, mostly rent and service charge. " + (r.turnover === Math.max.apply(null, f.stores.map(function (s) { return s.turnover; })) ? "It sells more than any other store but keeps only " + fmt.pct(r.margin) + " of it." : "It keeps only " + fmt.pct(r.margin) + " of its sales."),
        steps: ["Benchmark the rent against comparable sites", "Open lease talks with a target fixed-cost share", "Consider sub-letting unused space or changing the lease term"],
        kpi: { name: r.store + " fixed costs % of net turnover", now: fmt.pct(r.fixPct), target: fmt.pct(Math.max(0, r.fixPct - 0.05)) + " (5 points lower)" },
        chart: function (el) { var s = f.stores.slice().sort(function (a, b) { return b.fixPct - a.fixPct; }); return bar(el, s.map(ws), s.map(function (x) { return x.fixPct * 100; }), s.map(function (x) { return x.store === r.store ? AMBER : BAR; }), "%"); },
        evidence: "Fixed costs as a share of net turnover, by store." },

      { id: "bank", title: "Cut bank and card charges", value: Math.max(0, f.bankOver), valueText: fmt.nairaShort(Math.max(0, f.bankOver)), valueNote: "spent above the bank-charges budget", impact: 1, effort: 1, priority: "Quick win", owner: "Finance",
        why: "Bank charges were " + fmt.pct(t.budget.bank ? t.bank / t.budget.bank - 1 : 0, 0) + " over budget (" + fmt.naira(t.bank) + " against " + fmt.naira(t.budget.bank) + "). The overspend is concentrated in a few stores.",
        steps: ["Move customers and suppliers to lower-fee payment channels", "Batch supplier transfers instead of paying one by one", "Review card-terminal fees with the bank, using the volumes as leverage"],
        kpi: { name: "Bank charges against budget", now: (f.bankOver >= 0 ? "+" : "−") + fmt.pct(Math.abs(t.budget.bank ? t.bank / t.budget.bank - 1 : 0), 0), target: "at or under budget" },
        chart: function (el) { return variance(el, f.stores, "bank"); },
        evidence: "Bank charges against budget, by store." },

      { id: "repairs", title: "Control repairs with maintenance contracts", value: Math.max(0, f.repairsOver), valueText: fmt.nairaShort(Math.max(0, f.repairsOver)), valueNote: "spent above the repairs budget", impact: 1, effort: 1, priority: "Quick win", owner: "Operations",
        why: "Repairs and maintenance were " + fmt.pct(t.budget.repairs ? t.repairs / t.budget.repairs - 1 : 0, 0) + " over budget. Unplanned repairs are hard to budget for and often follow misuse of equipment.",
        steps: ["Price annual maintenance contracts for key kitchen equipment, turning repairs into a fixed cost", "Assign trained operators to each key piece of equipment", "Log every fault with who was using the equipment, and review it in staff KPIs"],
        kpi: { name: "Repairs against budget", now: (f.repairsOver >= 0 ? "+" : "−") + fmt.pct(Math.abs(t.budget.repairs ? t.repairs / t.budget.repairs - 1 : 0), 0), target: "at or under budget" },
        chart: function (el) { return variance(el, f.stores, "repairs"); },
        evidence: "Repairs and maintenance against budget, by store." },

      { id: "ads", title: "Spend the unused advertising where sales are weakest", value: f.weakGap, valueText: fmt.nairaShort(Math.max(0, f.adUnspent)), valueNote: "of advertising budget unspent, to put behind " + fmt.nairaShort(f.weakGap) + " of missed sales", impact: 2, effort: 1, priority: "Quick win", owner: "Marketing",
        why: fmt.pct(t.budget.advertising ? f.adUnspent / t.budget.advertising : 0, 0) + " of the advertising budget was not spent, while sales missed target in " + (f.weak.map(function (m) { return MS.monthShort(m.month); }).join(", ") || "no month") + " by a combined " + fmt.naira(f.weakGap) + ".",
        steps: ["A 'deals menu' that pairs best sellers with slower items", "Promotions timed for the weak months", "Partner with food-delivery platforms, which bring their own promotion"],
        kpi: { name: "Months below sales target", now: String(f.weak.length) + " of " + f.months.length, target: "none" },
        chart: function (el) { return bar(el, f.months.map(function (m) { return MS.monthShort(m.month); }), f.months.map(function (m) { return m.ach * 100; }), f.months.map(function (m) { return m.ach < 1 ? AMBER : GREEN_MID; }), "%", 100, "Target"); },
        evidence: "Group turnover as % of target, by month." },

      { id: "pack", title: "Rebuild the board pack on formulas", value: 0, valueText: f.checks.stale + " of " + f.checks.n, valueNote: "monthly board figures were stale copies", impact: 2, effort: 1, priority: "Do first", owner: "Finance",
        why: "When reconciled against the store P&Ls, " + f.checks.stale + " of " + f.checks.n + " monthly turnover figures in the board summaries turned out to repeat an earlier month. Decisions were being made on wrong numbers.",
        steps: ["Adopt the formula-driven workbook: one data table feeds every summary", "Add a monthly reconciliation check before the pack goes to the board", "Lock summary sheets so they can't be overwritten by hand"],
        kpi: { name: "Board figures that reconcile", now: (f.checks.n - f.checks.stale) + " of " + f.checks.n, target: "all of them" },
        chart: function (el) { return donut(el, ["Reconciled", "Stale copies"], [f.checks.n - f.checks.stale, f.checks.stale]); },
        evidence: "Monthly board figures checked against the store P&Ls." }
    ];
  }

  // ---------------------------------------------------------------- mini charts
  function bar(el, labels, values, colors, unit, ref, refLabel) {
    var ds = [{ type: "bar", data: values, backgroundColor: colors, borderRadius: 3, maxBarThickness: 30 }];
    if (ref != null) ds.push({ type: "line", data: labels.map(function () { return ref; }), borderColor: "#2F3437", borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, label: refLabel });
    return new Chart(el, { data: { labels: labels, datasets: ds }, options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " " + (c.dataset.label ? c.dataset.label : c.label) + ": " + c.parsed.y.toFixed(1) + unit; } } } }, scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return v + unit; } } }, x: { grid: { display: false } } } } });
  }
  function variance(el, stores, k) {
    var v = stores.map(function (s) { return s.budget[k] ? (s[k] / s.budget[k] - 1) * 100 : 0; });
    return new Chart(el, { type: "bar", data: { labels: stores.map(function (s) { return s.store; }), datasets: [{ data: v, backgroundColor: v.map(function (x) { return x > 25 ? RED : x > 0 ? BAR : GREEN_MID; }), borderRadius: 3, maxBarThickness: 30 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " " + (c.parsed.y >= 0 ? "+" : "") + c.parsed.y.toFixed(0) + "% against budget"; } } } }, scales: { y: { ticks: { callback: function (x) { return (x > 0 ? "+" : "") + x + "%"; } } }, x: { grid: { display: false } } } } });
  }
  function stack(el, stores, keys) {
    var colors = ["#4FB3DE", "#2F3437", "#9AA3A9", "#1F6A8C"], names = ["Food cost", "Variable", "Fixed", "Profit"];
    return new Chart(el, { type: "bar", data: { labels: stores.map(function (s) { return s.store; }), datasets: keys.map(function (k, i) { return { label: names[i], data: stores.map(function (s) { return s[k] * 100; }), backgroundColor: colors[i], borderColor: "#fff", borderWidth: 1, maxBarThickness: 34 }; }) },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { boxWidth: 10, boxHeight: 10 } }, tooltip: { callbacks: { label: function (c) { return " " + c.dataset.label + ": " + c.parsed.x.toFixed(1) + "%"; } } } }, scales: { x: { stacked: true, min: -15, max: 115, ticks: { callback: function (v) { return v + "%"; } } }, y: { stacked: true, grid: { display: false } } } } });
  }
  function donut(el, labels, values) {
    return new Chart(el, { type: "doughnut", data: { labels: labels, datasets: [{ data: values, backgroundColor: [GREEN_MID, RED], borderColor: "#fff", borderWidth: 2 }] }, options: { maintainAspectRatio: false, cutout: "65%", plugins: { legend: { position: "right" } } } });
  }

  // ---------------------------------------------------------------- render
  function renderHead(f, list) {
    $("#rec-title").textContent = "Seven actions to close a " + fmt.nairaShort(f.gap) + " profit gap";
    $("#headline").innerHTML =
      '<span class="live-chip"><b>' + fmt.pct(f.t.ach) + "</b><span>of sales target</span></span>" +
      '<span class="live-chip"><b>' + fmt.pct(f.t.margin) + "</b><span>margin vs " + fmt.pct(f.t.budgetMargin) + " budget</span></span>" +
      '<span class="live-chip"><b>' + fmt.nairaShort(f.gap) + "</b><span>profit gap to budget</span></span>" +
      '<span class="live-chip"><b>' + fmt.nairaShort(f.foodExcess) + "</b><span>of it from food cost</span></span>";
    $("#findings").innerHTML =
      "<li><strong>Sales beat target, profit did not.</strong> Turnover reached " + fmt.pct(f.t.ach) + " of target, but the operating margin was " + fmt.pct(f.t.margin) + " against " + fmt.pct(f.t.budgetMargin) + " budgeted, a gap of " + fmt.naira(f.gap) + ".</li>" +
      "<li><strong>Costs, not sales, explain the gap.</strong> Food cost alone ran " + ((f.t.foodPct - f.t.budgetFoodPct) * 100).toFixed(1) + " points over budget (" + fmt.naira(f.foodExcess) + "), and bank charges and repairs were also over budget.</li>" +
      "<li><strong>A few stores carry the problem.</strong> " + f.worst.store + " " + (f.worst.margin < 0 ? "is losing money" : "has the lowest margin") + " (" + fmt.pct(f.worst.margin) + "), " + f.rent.store + "'s fixed costs take " + fmt.pct(f.rent.fixPct) + " of its sales, while " + f.best.store + " shows what works at " + fmt.pct(f.best.margin) + ".</li>";
    // matrix: quadrant by impact (2-3 high) and effort (1 low)
    var quad = function (r) { var high = r.impact >= 2, easy = r.effort <= 1; return high && easy ? 1 : high ? 0 : easy ? 3 : 2; };
    var quads = $$("#matrix .quad");
    quads.forEach(function (q) { $$(".chipbtn", q).forEach(function (c) { c.remove(); }); });
    list.forEach(function (r, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chipbtn"; b.innerHTML = "<b>" + (i + 1) + "</b>" + esc(r.title.replace(/^(Bring|Turn around|Renegotiate|Cut|Control|Spend|Rebuild) /, function (m) { return m; }).slice(0, 34)) + (r.title.length > 34 ? "…" : "");
      b.title = r.title;
      b.addEventListener("click", function () { var card = $("#rec-" + r.id); card.scrollIntoView({ behavior: "smooth", block: "start" }); card.animate([{ boxShadow: "0 0 0 0 rgba(31, 106, 140,0.7)" }, { boxShadow: "0 0 0 14px rgba(31, 106, 140,0)" }], { duration: 1200, delay: 450 }); });
      quads[quad(r)].appendChild(b);
    });
  }

  function renderRecs(list) {
    charts.forEach(function (c) { c.destroy(); }); charts = [];
    $("#recs").innerHTML = list.map(function (r, i) {
      var pr = r.priority === "High" || r.priority === "Do first" ? "bad" : r.priority === "Quick win" ? "good" : "warn";
      return '<article class="card pad-lg rec" id="rec-' + r.id + '" data-reveal style="scroll-margin-top:130px">' +
        '<div style="display:flex;flex-direction:column;gap:14px;min-width:0">' +
          '<div class="rec-head"><span class="rec-num">' + (i + 1) + "</span><div><h3>" + esc(r.title) + '</h3><div class="meta"><span class="pill ' + pr + '">' + r.priority + '</span><span class="pill neutral">Owner: ' + esc(r.owner) + "</span></div></div></div>" +
          "<p>" + esc(r.why) + "</p>" +
          '<div class="impact"><b>' + r.valueText + "</b><span>" + esc(r.valueNote) + "</span></div>" +
          '<div><h4 style="font:600 14px var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:8px">What to do</h4><ol class="steps">' + r.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></div>" +
          '<p class="small"><strong>Track:</strong> ' + esc(r.kpi.name) + " · now " + esc(r.kpi.now) + " · target " + esc(r.kpi.target) + "</p>" +
        "</div>" +
        '<div class="evidence"><h4 style="font:600 14px var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">The evidence</h4><div class="chart-box short"><canvas id="ch-' + r.id + '" role="img" aria-label="' + esc(r.evidence) + '"></canvas></div><p>' + esc(r.evidence) + "</p></div>" +
      "</article>";
    }).join("");
    list.forEach(function (r) { charts.push(r.chart(document.getElementById("ch-" + r.id))); });
    FS.UI.reveal($("#recs"));
  }

  // ---------------------------------------------------------------- simulator
  var SL = [
    { id: "food", label: "Cut food cost by", min: 0, max: 6, step: 0.5, val: 2, unit: " pts", help: "Points of net turnover, across stores" },
    { id: "bank", label: "Recover the bank-charges overspend", min: 0, max: 100, step: 10, val: 100, unit: "%", help: "Share of the overspend recovered" },
    { id: "repairs", label: "Recover the repairs overspend", min: 0, max: 100, step: 10, val: 50, unit: "%", help: "Through maintenance contracts" },
    { id: "rent", label: "Cut the highest-rent store's fixed-cost share by", min: 0, max: 10, step: 1, val: 3, unit: " pts", help: "Through lease renegotiation" }
  ];
  function renderSliders(f) {
    $("#sliders").innerHTML = SL.map(function (s) {
      return '<div class="slider"><div class="top"><label for="sl-' + s.id + '">' + s.label + '</label><output id="o-' + s.id + '" for="sl-' + s.id + '"></output></div><input type="range" id="sl-' + s.id + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + s.val + '"><span class="help">' + s.help + "</span></div>";
    }).join("") +
      '<label class="check" style="font-size:15px"><input type="checkbox" id="sl-turn" checked> <span>Bring <strong>' + esc(f.worst.store) + "</strong> to break-even</span></label>";
    $$("#sliders input").forEach(function (i) { i.addEventListener("input", function () { simulate(f); }); });
  }
  function simulate(f) {
    var v = {}; SL.forEach(function (s) { v[s.id] = Number($("#sl-" + s.id).value); $("#o-" + s.id).textContent = v[s.id] + s.unit; });
    var turn = $("#sl-turn").checked;
    var others = f.stores.filter(function (s) { return !(turn && s.store === f.worst.store); });
    var sum = function (fn) { return others.reduce(function (a, s) { return a + fn(s); }, 0); };
    var uplift = {
      food: v.food / 100 * sum(function (s) { return s.net; }),
      bank: v.bank / 100 * sum(function (s) { return Math.max(0, s.bank - s.budget.bank); }),
      repairs: v.repairs / 100 * sum(function (s) { return Math.max(0, s.repairs - s.budget.repairs); }),
      rent: v.rent / 100 * (turn && f.rent.store === f.worst.store ? 0 : f.rent.net),
      turn: turn ? Math.max(0, -f.worst.nop) : 0
    };
    var total = uplift.food + uplift.bank + uplift.repairs + uplift.rent + uplift.turn;
    var projected = f.t.nop + total, budgetNop = f.t.budgetMargin * f.t.net;
    var closed = f.gap > 0 ? Math.min(1.5, total / f.gap) : 1;
    $("#sim-kpis").innerHTML =
      '<div class="kpi"><span class="label">Profit uplift</span><span class="value">+' + fmt.nairaShort(total) + "</span></div>" +
      '<div class="kpi"><span class="label">Projected margin</span><span class="value">' + fmt.pct(projected / f.t.net) + '</span><span class="delta ' + (projected >= budgetNop ? "up" : "flat") + '">budget ' + fmt.pct(f.t.budgetMargin) + "</span></div>" +
      '<div class="kpi"><span class="label">Biggest lever</span><span class="value" style="font-size:20px">' + ({ food: "Food cost", bank: "Bank charges", repairs: "Repairs", rent: "Rent", turn: f.worst.store }[Object.keys(uplift).sort(function (a, b) { return uplift[b] - uplift[a]; })[0]]) + "</span></div>";
    $("#gap-pct").textContent = fmt.pct(Math.min(closed, 1), 0) + (closed > 1 ? " (beats budget)" : "");
    $("#gap-bar").style.width = Math.min(100, closed * 100) + "%";
    var data = [f.t.nop, projected, budgetNop];
    if (simChart) { simChart.data.datasets[0].data = data; simChart.update(); return; }
    simChart = new Chart($("#sim-chart"), { type: "bar", data: { labels: ["Actual", "With the plan", "Budget"], datasets: [{ data: data, backgroundColor: [BAR, GREEN_MID, S2], borderRadius: 3, maxBarThickness: 70 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return " Operating profit: " + fmt.naira(c.parsed.y); } } } }, scales: { y: { beginAtZero: true, ticks: { callback: function (x) { return fmt.nairaShort(x); } } }, x: { grid: { display: false } } } } });
  }

  function renderKpiTable(list) {
    $("#kpi-table").innerHTML = "<thead><tr><th>#</th><th>KPI</th><th>Now</th><th>Target</th><th>Owner</th></tr></thead><tbody>" +
      list.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td><td>" + esc(r.kpi.name) + "</td><td><strong>" + esc(r.kpi.now) + "</strong></td><td>" + esc(r.kpi.target) + "</td><td>" + esc(r.owner) + "</td></tr>"; }).join("") + "</tbody>";
  }

  function renderAll() {
    D = facts();
    var list = recs(D);
    renderHead(D, list); renderRecs(list); renderKpiTable(list);
    if (simChart) { simChart.destroy(); simChart = null; }
    renderSliders(D); simulate(D);
  }

  FS.boot("recommendations", { ready: function () { document.addEventListener("fs:data", renderAll); renderAll(); } });
})();
