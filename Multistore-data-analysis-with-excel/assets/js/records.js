// Monthly P&L: browse for everyone, enter/correct/delete for approved visitors.
(function () {
  "use strict";
  var $ = FS.$, $$ = FS.$$, esc = FS.esc, fmt = FS.fmt, icon = FS.icon;
  var DB, flash = null;
  var INPUTS = [
    ["gross_turnover", "Gross turnover", "Sales including VAT and consumption tax"],
    ["food_cost", "Food cost", "Cost of food and drink sold"],
    ["variable_costs", "Variable overheads", "Total, including the three lines below"],
    ["advertising", "of which: advertising", ""],
    ["bank_charges", "of which: bank charges", ""],
    ["repairs_maintenance", "of which: repairs & maintenance", ""],
    ["fixed_costs", "Fixed overheads", "Rent, salaries, insurance and other fixed costs"]
  ];

  function canEdit() { return FS.Access.granted(); }
  function needAccess() { FS.UI.toast("Changing figures needs approval. Send a quick request and you'll get a personal link.", "info"); FS.requestAccessModal(); }

  function renderAccess() {
    var a = FS.Access.current, html;
    if (canEdit()) {
      html = '<div class="locked-note granted-note"><div class="t">' + icon("unlock") + "<div><strong>Editing is unlocked for " + esc(a.name || a.email) + '</strong><div class="small">Access until ' + fmt.date(new Date(a.exp).toISOString()) + ". Changes are saved in this browser and appear on the dashboard and recommendations immediately.</div></div></div>" +
        '<a class="btn btn-sm btn-outline" href="dashboard.html">' + icon("chart") + "See the dashboard</a></div>";
    } else {
      var pending = FS.store(FS.CONFIG.storage.request);
      html = '<div class="locked-note"><div class="t">' + icon("lock") + "<div><strong>View only.</strong> " +
        (pending ? "Your request from " + fmt.date(new Date(pending.at).toISOString()) + " is waiting for approval. Check your email for the access link." : "To enter or correct monthly figures, request access. The owner approves requests by email.") +
        '</div></div><div class="btn-row"><button class="btn btn-sm btn-amber" type="button" data-req>' + icon("mail") + (pending ? "Send another request" : "Request edit access") + '</button><button class="btn btn-sm btn-outline" type="button" data-code>' + icon("key") + "I have an access link</button></div></div>";
    }
    $("#access-panel").innerHTML = html;
    var r = $("[data-req]"), c = $("[data-code]");
    if (r) r.addEventListener("click", FS.requestAccessModal);
    if (c) c.addEventListener("click", FS.enterCodeModal);
  }

  function setTab(t) {
    ["months", "log"].forEach(function (k) { $("#tab-" + k).setAttribute("aria-selected", String(k === t)); $("#panel-" + k).hidden = k !== t; });
    if (t === "log") renderLog();
  }

  function fillFilters() {
    var sv = $("#f-store").value, mv = $("#f-month").value;
    $("#f-store").innerHTML = '<option value="">All stores</option>' + MS.stores().map(function (s) { return "<option" + (s.store === sv ? " selected" : "") + ">" + esc(s.store) + "</option>"; }).join("");
    $("#f-month").innerHTML = '<option value="">All months</option>' + MS.months().map(function (m) { return '<option value="' + m + '"' + (m === mv ? " selected" : "") + ">" + MS.monthLabel(m) + "</option>"; }).join("");
  }

  function renderTable() {
    var w = [], p = [];
    if ($("#f-store").value) { w.push("store = ?"); p.push($("#f-store").value); }
    if ($("#f-month").value) { w.push("month = ?"); p.push($("#f-month").value); }
    var st = $("#f-status").value;
    if (st === "below") w.push("gross_turnover < target");
    if (st === "loss") w.push("operating_profit < 0");
    if (st === "over-food") w.push("food_cost / net_turnover > budget_food_cost / budget_net_turnover");
    var rows = DB.rows("SELECT * FROM v_store_month" + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY month DESC, CAST(substr(store, 7) AS INTEGER)", p);
    $("#count").textContent = rows.length + " store-month" + (rows.length === 1 ? "" : "s");
    $("#table").innerHTML = '<thead><tr><th scope="col">Month</th><th scope="col">Store</th><th scope="col" class="num">Target</th><th scope="col" class="num">Turnover</th><th scope="col" class="num">% of target</th><th scope="col" class="num">Food cost</th><th scope="col" class="num">Op. profit</th><th scope="col" class="num">Margin</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        var ach = r.target ? r.gross_turnover / r.target : 0, margin = r.net_turnover ? r.operating_profit / r.net_turnover : 0, food = r.net_turnover ? r.food_cost / r.net_turnover : 0;
        var key = r.store + "|" + r.month;
        return '<tr class="clickable' + (flash === key ? " flash" : "") + '" data-store="' + esc(r.store) + '" data-month="' + r.month + '"><td>' + MS.monthLabel(r.month) + "</td><td><strong>" + esc(r.store) + '</strong> <span class="small muted">' + esc(r.format) + '</span></td><td class="num">' + fmt.naira(r.target) + '</td><td class="num">' + fmt.naira(r.gross_turnover) +
          '</td><td class="num"><span class="pill ' + (ach >= 1 ? "good" : ach >= 0.9 ? "warn" : "bad") + '">' + fmt.pct(ach, 0) + '</span></td><td class="num">' + fmt.pct(food) + '</td><td class="num"' + (r.operating_profit < 0 ? ' style="color:var(--bad);font-weight:600"' : "") + ">" + fmt.naira(r.operating_profit) + '</td><td class="num"' + (margin < 0 ? ' style="color:var(--bad);font-weight:600"' : "") + ">" + fmt.pct(margin) + "</td>" +
          '<td><div class="row-actions"><button class="icon-btn" type="button" data-view aria-label="View ' + esc(r.store) + " " + MS.monthLabel(r.month) + '">' + icon("search") + '</button><button class="icon-btn" type="button" data-edit aria-label="Correct ' + esc(r.store) + " " + MS.monthLabel(r.month) + '">' + icon(canEdit() ? "edit" : "lock") + '</button><button class="icon-btn danger" type="button" data-del aria-label="Delete ' + esc(r.store) + " " + MS.monthLabel(r.month) + '">' + icon("trash") + "</button></div></td></tr>";
      }).join("") : '<tr><td colspan="9" class="muted" style="text-align:center;padding:30px">No store-months match these filters.</td></tr>') + "</tbody>";
    flash = null;
  }

  function renderLog() {
    var list = FS.Log.all();
    $("#log").innerHTML = list.length ? list.map(function (l) {
      return '<div class="log-item">' + icon("edit") + "<div>" + esc(l.text) + (l.by ? '<div class="small muted">by ' + esc(l.by) + "</div>" : "") + "</div><time>" + new Date(l.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "</time></div>";
    }).join("") : '<p class="muted">No changes yet. ' + (canEdit() ? "Enter or correct a month to see it here." : "Once your access is approved, your edits will be listed here.") + "</p>";
  }

  function lines(store, month) {
    var out = {};
    DB.rows("SELECT line_item, budget, actual FROM pnl WHERE store = ? AND month = ?", [store, month]).forEach(function (r) { out[r.line_item] = r; });
    return out;
  }

  // ---------------------------------------------------------------- view a store-month
  function viewMonth(store, month) {
    var L = lines(store, month);
    var items = DB.rows("SELECT * FROM line_items ORDER BY sort");
    var m = FS.UI.modal({
      wide: true, title: store + " · " + MS.monthLabel(month),
      subtitle: "Budget against actual for every P&L line. For costs, a positive variance is an overspend.",
      body: '<div class="table-wrap" style="max-height:none"><table class="data"><thead><tr><th>Line</th><th class="num">Budget</th><th class="num">Actual</th><th class="num">Variance</th><th class="num">% of net turnover</th></tr></thead><tbody>' +
        items.map(function (it) {
          var r = L[it.line_item] || { budget: 0, actual: 0 }, v = r.actual - r.budget;
          var isCost = /cost|charges|repairs|advertising|expenses/.test(it.line_item);
          var bad = isCost ? v > 0 : v < 0;
          var pct = L.net_turnover && L.net_turnover.actual ? r.actual / L.net_turnover.actual : 0;
          return "<tr" + (it.kind === "derived" ? ' style="background:var(--tint);font-weight:600"' : "") + "><td" + (it.kind === "detail" ? ' style="padding-left:28px;color:var(--muted)"' : "") + ">" + esc(it.label) + '</td><td class="num">' + fmt.naira(r.budget) + '</td><td class="num">' + fmt.naira(r.actual) + '</td><td class="num" style="color:' + (Math.abs(v) < 1 ? "var(--muted)" : bad ? "var(--bad)" : "var(--good)") + '">' + (v >= 0 ? "+" : "−") + fmt.naira(Math.abs(v)) + '</td><td class="num">' + (it.line_item === "gross_turnover" || it.line_item === "net_turnover" ? "–" : fmt.pct(pct)) + "</td></tr>";
        }).join("") + "</tbody></table></div>",
      foot: '<button class="btn" type="button" data-x>Close</button><button class="btn btn-primary" type="button" data-e>' + icon(canEdit() ? "edit" : "lock") + "Correct these figures</button>"
    });
    m.$("[data-x]").addEventListener("click", m.close);
    m.$("[data-e]").addEventListener("click", function () { m.close(); setTimeout(function () { editMonth(store, month); }, 270); });
  }

  // ---------------------------------------------------------------- enter / correct a month
  function nextMonth(store) {
    var last = DB.val("SELECT MAX(month) FROM pnl WHERE store = ?", [store]) || "2022-08";
    var d = new Date(last + "-01T00:00:00"); d.setMonth(d.getMonth() + 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }

  function editMonth(store, month) {
    if (!canEdit()) return needAccess();
    var stores = MS.stores();
    store = store || stores[0].store;
    var isNew = !month;
    month = month || nextMonth(store);
    var m;
    var load = function () {
      var L = lines(m.$("#ef-store").value, m.$("#ef-month").value);
      var exists = !!L.gross_turnover;
      // New month: start from the store's latest month as a guide.
      var src = exists ? L : lines(m.$("#ef-store").value, DB.val("SELECT MAX(month) FROM pnl WHERE store = ?", [m.$("#ef-store").value]));
      INPUTS.forEach(function (f) {
        var r = src[f[0]] || { budget: 0, actual: 0 };
        m.$("#a-" + f[0]).value = Math.round(exists ? r.actual : r.actual);
        m.$("#b-" + f[0]).value = Math.round(r.budget);
      });
      m.$("#ef-mode").innerHTML = exists
        ? '<span class="pill warn">Correcting existing figures</span> <span class="small muted">Saving replaces this store-month.</span>'
        : '<span class="pill good">New month</span> <span class="small muted">Pre-filled from the store\'s latest month as a starting point.</span>';
      m.budgetTouched = !exists;
      m.old = exists ? L : null;
      preview();
    };
    var field = function (prefix, f) {
      return '<div class="field"' + (/^of which/.test(f[1]) ? ' style="padding-left:14px;border-left:3px solid var(--line)"' : "") + '><label for="' + prefix + "-" + f[0] + '">' + f[1] + '</label><input class="input num" type="number" min="0" step="1000" id="' + prefix + "-" + f[0] + '" data-f="' + f[0] + '" data-kind="' + prefix + '">' + (f[2] ? '<span class="help">' + f[2] + "</span>" : "") + "</div>";
    };
    m = FS.UI.modal({
      wide: true, title: isNew ? "Enter a month's figures" : "Correct " + store + " · " + MS.monthLabel(month),
      subtitle: "Enter the four main figures for the store. Net turnover (gross ÷ 1.125, after 7.5% VAT and 5% consumption tax), gross profit, total overheads and operating profit are calculated automatically.",
      body:
        '<div class="form-grid">' +
          '<div class="field"><label for="ef-store">Store</label><select class="select" id="ef-store"' + (isNew ? "" : " disabled") + ">" + stores.map(function (s) { return "<option" + (s.store === store ? " selected" : "") + ">" + esc(s.store) + "</option>"; }).join("") + "</select></div>" +
          '<div class="field"><label for="ef-month">Month</label><input class="input" type="month" id="ef-month" value="' + month + '"' + (isNew ? "" : " disabled") + "></div>" +
        '</div><div id="ef-mode"></div>' +
        '<div class="grid grid-2" style="gap:16px">' +
          '<div class="card" style="background:var(--tint);border:0;display:flex;flex-direction:column;gap:10px"><h3 style="font-size:16px">Actual</h3>' + INPUTS.map(function (f) { return field("a", f); }).join("") + "</div>" +
          '<div class="card" style="background:var(--surface);display:flex;flex-direction:column;gap:10px"><h3 style="font-size:16px">Budget</h3>' + INPUTS.map(function (f) { return field("b", f); }).join("") + "</div>" +
        "</div>" +
        '<div class="kpis" id="ef-preview"></div><p class="status" id="ef-status" aria-live="polite"></p>',
      foot: '<button class="btn" type="button" data-x>Cancel</button><button class="btn btn-primary" type="button" data-save>' + icon("check") + "Save figures</button>"
    });
    function read(kind) { var o = {}; INPUTS.forEach(function (f) { o[f[0]] = Number(m.$("#" + kind + "-" + f[0]).value) || 0; }); return o; }
    function preview() {
      var a = MS.derive(read("a")), b = MS.derive(read("b"));
      // Until the budget is changed, compare against the stored budget lines.
      if (m.old && !m.budgetTouched) { b = {}; MS.FIELDS.forEach(function (f) { b[f] = m.old[f] ? m.old[f].budget : 0; }); }
      var margin = a.net_turnover ? a.operating_profit / a.net_turnover : 0, bm = b.net_turnover ? b.operating_profit / b.net_turnover : 0;
      var ach = b.gross_turnover ? a.gross_turnover / b.gross_turnover : 0;
      m.$("#ef-preview").innerHTML =
        '<div class="kpi"><span class="label">Net turnover</span><span class="value">' + fmt.nairaShort(a.net_turnover) + "</span></div>" +
        '<div class="kpi"><span class="label">Gross profit</span><span class="value">' + fmt.nairaShort(a.gross_profit) + '</span><span class="hint">food cost ' + fmt.pct(a.net_turnover ? a.food_cost / a.net_turnover : 0) + "</span></div>" +
        '<div class="kpi"><span class="label">Operating profit</span><span class="value" style="color:' + (a.operating_profit < 0 ? "var(--bad)" : "inherit") + '">' + fmt.nairaShort(a.operating_profit) + "</span></div>" +
        '<div class="kpi"><span class="label">Margin</span><span class="value">' + fmt.pct(margin) + '</span><span class="delta ' + (margin >= bm ? "up" : "down") + '">budget ' + fmt.pct(bm) + "</span></div>" +
        '<div class="kpi"><span class="label">% of target</span><span class="value">' + fmt.pct(ach, 0) + "</span></div>";
    }
    $$("input[data-f]", m.el).forEach(function (i) { i.addEventListener("input", function () { if (i.dataset.kind === "b") m.budgetTouched = true; preview(); }); });
    if (isNew) { m.$("#ef-store").addEventListener("change", function () { m.$("#ef-month").value = nextMonth(m.$("#ef-store").value); load(); }); m.$("#ef-month").addEventListener("change", load); }
    load();
    m.$("[data-x]").addEventListener("click", m.close);
    m.$("[data-save]").addEventListener("click", function () {
      var s = m.$("#ef-status"); s.className = "status err";
      var st = m.$("#ef-store").value, mo = m.$("#ef-month").value;
      if (!/^\d{4}-\d{2}$/.test(mo)) { s.textContent = "Choose the month."; return; }
      var a = read("a"), b = read("b");
      var bad = INPUTS.some(function (f) { return a[f[0]] < 0 || b[f[0]] < 0; });
      if (bad) { s.textContent = "Figures can't be negative."; return; }
      if (!a.gross_turnover) { s.textContent = "Enter the store's gross turnover for the month."; m.$("#a-gross_turnover").focus(); return; }
      if (a.advertising + a.bank_charges + a.repairs_maintenance > a.variable_costs + 0.5 || b.advertising + b.bank_charges + b.repairs_maintenance > b.variable_costs + 0.5) { s.textContent = "Advertising, bank charges and repairs are part of variable overheads, so together they can't be more than the variable total."; return; }
      var old = lines(st, mo), existed = !!old.gross_turnover;
      var A = MS.derive(a);
      var B = m.budgetTouched || !existed ? MS.derive(b) : null; // keep the original budget lines unless the budget was changed
      try {
        DB.tx(function () {
          MS.FIELDS.forEach(function (f) {
            var budget = B ? B[f] : (old[f] ? old[f].budget : 0);
            DB.run("INSERT INTO pnl (store, month, line_item, budget, actual) VALUES (?, ?, ?, ?, ?) ON CONFLICT (store, month, line_item) DO UPDATE SET budget = excluded.budget, actual = excluded.actual", [st, mo, f, budget, A[f]]);
          });
        });
        var margin = A.operating_profit / A.net_turnover;
        FS.Log.add((existed ? "Corrected " : "Entered ") + st + " · " + MS.monthLabel(mo) + ": turnover " + fmt.naira(A.gross_turnover) + ", operating profit " + fmt.naira(A.operating_profit) + " (" + fmt.pct(margin) + ")");
        m.close();
        flash = st + "|" + mo; fillFilters(); renderTable(); setTab("months");
        setTimeout(function () {
          var t = MS.totals();
          var done = FS.UI.modal({ title: existed ? "Figures corrected" : "Month added", body: '<div class="success-burst">' + icon("check") + '</div><p style="text-align:center">' + esc(st) + " · " + MS.monthLabel(mo) + ": " + fmt.naira(A.gross_turnover) + " turnover and a " + fmt.pct(margin) + " margin. Across the group the margin is now " + fmt.pct(t.margin) + " against a budget of " + fmt.pct(t.budgetMargin) + ".</p>", foot: '<button class="btn" type="button" data-x>Keep editing</button><a class="btn btn-outline" href="recommendations.html">' + icon("zap") + 'Recommendations</a><a class="btn btn-primary" href="dashboard.html">' + icon("chart") + "View the dashboard</a>", focus: "[data-x]" });
          done.$("[data-x]").addEventListener("click", done.close);
        }, 260);
      } catch (e) {
        s.textContent = "The database refused these figures: " + e.message + ". Nothing was saved.";
      }
    });
  }

  function deleteMonth(store, month) {
    if (!canEdit()) return needAccess();
    FS.UI.confirm("Delete " + store + " · " + MS.monthLabel(month) + "?", "This removes all 11 budget and actual lines for that store-month. The dashboard totals will no longer include it.", "Delete month", true).then(function (ok) {
      if (!ok) return;
      DB.tx(function () { DB.run("DELETE FROM pnl WHERE store = ? AND month = ?", [store, month]); });
      FS.Log.add("Deleted " + store + " · " + MS.monthLabel(month));
      fillFilters(); renderTable(); FS.UI.toast(store + " · " + MS.monthLabel(month) + " deleted.", "ok");
    });
  }

  FS.boot("records", {
    ready: function () {
      DB = FS.DB;
      fillFilters();
      ["f-store", "f-month", "f-status"].forEach(function (id) { $("#" + id).addEventListener("change", renderTable); });
      $("#tab-months").addEventListener("click", function () { setTab("months"); });
      $("#tab-log").addEventListener("click", function () { setTab("log"); });
      $("#new-month").addEventListener("click", function () { editMonth($("#f-store").value || null, null); });
      $("#reset").addEventListener("click", function () {
        FS.UI.confirm("Reset to the original data?", "This removes every figure you entered or corrected in this browser, and clears the change log.", "Reset data", true).then(function (ok) { if (ok) { DB.reset(); FS.UI.toast("Data reset to the original figures.", "ok"); } });
      });
      $("#table").addEventListener("click", function (e) {
        var tr = e.target.closest("tr[data-store]"); if (!tr) return;
        var s = tr.dataset.store, mo = tr.dataset.month;
        if (e.target.closest("[data-edit]")) editMonth(s, mo);
        else if (e.target.closest("[data-del]")) deleteMonth(s, mo);
        else viewMonth(s, mo);
      });
      document.addEventListener("fs:access", function () { renderAccess(); renderTable(); });
      document.addEventListener("fs:data", function () { fillFilters(); renderTable(); if (!$("#panel-log").hidden) renderLog(); });
      renderAccess(); renderTable();
    }
  });
})();
