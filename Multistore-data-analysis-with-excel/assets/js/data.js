// Dataset: browse tables and export the whole database.
(function () {
  "use strict";
  var $ = FS.$, $$ = FS.$$, esc = FS.esc, fmt = FS.fmt, icon = FS.icon;
  var DB, PAGE = 25;
  var state = { table: "pnl", sort: null, dir: 1, page: 0, q: "" };

  var TABLES = [
    { name: "pnl", about: "The core data: one row per store, month and P&L line, with the budget and the actual amount (naira, scaled)." },
    { name: "stores", about: "The seven stores and their format." },
    { name: "line_items", about: "The eleven P&L lines, and whether each is entered, calculated, or a detail of another line." },
    { name: "board_pack_checks", about: "Each monthly turnover figure in the original board summaries, checked against the store's own P&L." }
  ];
  var VIEWS = ["v_store_month", "v_store_summary"];

  var DICT = {
    store: "Anonymised store name.", format: "Grill or Pizzeria.", month: "Month, as YYYY-MM.", line_item: "P&L line (see the line_items table).",
    budget: "Budgeted amount for the month, in naira (scaled by one constant).", actual: "Actual amount for the month, in naira (scaled by one constant).",
    label: "Plain-English name of the P&L line.", kind: "input = entered by the store; derived = calculated from inputs; detail = part of variable overheads.", sort: "Display order.",
    board_pack: "Turnover the board summary sheet showed for this store and month.", store_pnl: "Turnover in the store's own P&L sheet.", matches: "1 if the two agree, 0 if not.", board_value_from: "When they don't match, the earlier month whose figure the board sheet repeated.",
    target: "Budgeted gross turnover (the sales target).", gross_turnover: "Sales including 7.5% VAT and 5% consumption tax.", net_turnover: "Gross turnover ÷ 1.125: sales after VAT and consumption tax.",
    food_cost: "Cost of food and drink sold.", variable_costs: "Variable overheads, including advertising, bank charges and repairs.", advertising: "Advertising spend.", bank_charges: "Bank and card charges.", repairs_maintenance: "Repairs and maintenance.",
    fixed_costs: "Fixed overheads: rent, salaries, insurance and similar.", operating_profit: "Net turnover − food cost − variable − fixed overheads.",
    budget_net_turnover: "Budgeted net turnover.", budget_food_cost: "Budgeted food cost.", budget_operating_profit: "Budgeted operating profit.",
    pct_of_target: "Gross turnover ÷ target.", food_cost_pct: "Food cost ÷ net turnover.", variable_cost_pct: "Variable overheads ÷ net turnover.", fixed_cost_pct: "Fixed overheads ÷ net turnover.", margin: "Operating profit ÷ net turnover.", budget_margin: "Budgeted operating profit ÷ budgeted net turnover."
  };

  function count(t) { return DB.val("SELECT COUNT(*) FROM " + t); }
  function columns(t) { return DB.rows("PRAGMA table_info(" + t + ")").map(function (c) { return c.name; }); }
  function allRows(t) { var r = DB.exec("SELECT * FROM " + t); return { columns: r.columns, values: r.values }; }

  function renderSource() {
    $("#data-source").innerHTML = DB.edited
      ? '<span class="pill-note">' + icon("edit") + "Includes edits made in this browser</span>"
      : '<span class="pill-note">' + icon("database") + "Original figures · " + fmt.n(TABLES.reduce(function (a, t) { return a + count(t.name); }, 0)) + " rows across 4 tables · amounts scaled, ratios real</span>";
  }

  function renderCards() {
    $("#tables").innerHTML = TABLES.map(function (t) {
      return '<button class="table-card" type="button" data-t="' + t.name + '" aria-pressed="' + (t.name === state.table) + '"><strong>' + t.name + "</strong><span>" + fmt.n(count(t.name)) + " rows</span></button>";
    }).join("") + '<button class="table-card" type="button" data-t="v_store_month" aria-pressed="' + (state.table === "v_store_month") + '"><strong>v_store_month</strong><span>view · one row per store-month</span></button>' +
      '<button class="table-card" type="button" data-t="v_store_summary" aria-pressed="' + (state.table === "v_store_summary") + '"><strong>v_store_summary</strong><span>view · totals per store</span></button>';
  }

  function renderGrid() {
    var cols = columns(state.table);
    var where = "", params = [];
    if (state.q) { where = " WHERE " + cols.map(function (c) { return "CAST(" + c + " AS TEXT) LIKE ?"; }).join(" OR "); cols.forEach(function () { params.push("%" + state.q + "%"); }); }
    var total = DB.val("SELECT COUNT(*) FROM " + state.table + where, params);
    var pages = Math.max(1, Math.ceil(total / PAGE)); state.page = Math.min(state.page, pages - 1);
    var order = state.sort && cols.indexOf(state.sort) >= 0 ? " ORDER BY " + state.sort + (state.dir < 0 ? " DESC" : " ASC") : "";
    var rows = DB.rows("SELECT * FROM " + state.table + where + order + " LIMIT " + PAGE + " OFFSET " + state.page * PAGE, params);
    var numeric = cols.map(function (c) { return rows.length && rows.every(function (r) { return r[c] === null || typeof r[c] === "number"; }); });
    $("#t-count").textContent = fmt.n(total) + " row" + (total === 1 ? "" : "s");
    $("#grid").innerHTML = "<thead><tr>" + cols.map(function (c, i) {
      var s = state.sort === c ? (state.dir > 0 ? "ascending" : "descending") : "none";
      return '<th scope="col" class="' + (numeric[i] ? "num" : "") + '" aria-sort="' + s + '"><button type="button" data-sort="' + c + '" title="' + esc(DICT[c] || "") + '">' + c + "</button></th>";
    }).join("") + "</tr></thead><tbody>" +
      (rows.length ? rows.map(function (r) { return "<tr>" + cols.map(function (c, i) { var v = r[c]; return '<td class="' + (numeric[i] ? "num" : "") + '">' + (v === null ? '<span class="muted">–</span>' : esc(v)) + "</td>"; }).join("") + "</tr>"; }).join("")
        : '<tr><td colspan="' + cols.length + '" class="muted" style="text-align:center;padding:28px">No rows match your search.</td></tr>') + "</tbody>";
    var from = total ? state.page * PAGE + 1 : 0, to = Math.min(total, (state.page + 1) * PAGE);
    $("#t-pager").innerHTML = "<span>Showing " + fmt.n(from) + "–" + fmt.n(to) + " of " + fmt.n(total) + '</span><div class="btn-row"><button class="btn btn-sm" type="button" data-p="-1"' + (state.page === 0 ? " disabled" : "") + ">" + icon("arrowL") + 'Previous</button><span class="small" style="align-self:center">Page ' + (state.page + 1) + " of " + pages + '</span><button class="btn btn-sm" type="button" data-p="1"' + (state.page >= pages - 1 ? " disabled" : "") + ">Next" + icon("arrowR") + "</button></div>";
  }

  // ---------------------------------------------------------------- export helpers
  function csv(cols, values) {
    var cell = function (v) { if (v === null || v === undefined) return ""; var s = String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return "﻿" + [cols.map(cell).join(",")].concat(values.map(function (row) { return row.map(cell).join(","); })).join("\r\n");
  }
  function download(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function stamp() { return "freezy_stores_2022_" + (DB.edited ? "edited_" : "") + new Date().toISOString().slice(0, 10); }
  function dictionaryRows() {
    var out = [["table", "column", "meaning"]];
    TABLES.forEach(function (t) { columns(t.name).forEach(function (c) { out.push([t.name, c, DICT[c] || ""]); }); });
    return out;
  }

  var EXPORTS = {
    xlsx: function () {
      var wb = XLSX.utils.book_new();
      TABLES.map(function (t) { return t.name; }).concat(VIEWS).forEach(function (t) {
        var r = allRows(t);
        var ws = XLSX.utils.aoa_to_sheet([r.columns].concat(r.values));
        ws["!cols"] = r.columns.map(function (c) { return { wch: Math.min(40, Math.max(10, c.length + 2)) }; });
        XLSX.utils.book_append_sheet(wb, ws, t.slice(0, 31));
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dictionaryRows()), "data_dictionary");
      XLSX.writeFile(wb, stamp() + ".xlsx");
      return "Excel workbook with " + (TABLES.length + VIEWS.length + 1) + " sheets";
    },
    zip: function () {
      var zip = new JSZip();
      TABLES.forEach(function (t) { var r = allRows(t.name); zip.file(t.name + ".csv", csv(r.columns, r.values)); });
      VIEWS.forEach(function (v) { var r = allRows(v); zip.file("views/" + v + ".csv", csv(r.columns, r.values)); });
      var d = dictionaryRows(); zip.file("data_dictionary.csv", csv(d[0], d.slice(1)));
      zip.file("README.txt", "Freezy Stores 2022 review data export\r\nCreated " + new Date().toLocaleString("en-GB") + (DB.edited ? " (includes edits made in the browser)" : " (original sample data)") + "\r\nStore names are anonymised and amounts multiplied by one constant; every ratio is real.\r\nSource: https://freezyhub.github.io/Multistore-data-analysis-with-excel\r\n");
      return zip.generateAsync({ type: "blob" }).then(function (blob) { download(stamp() + "_csv.zip", blob); return "ZIP with " + (TABLES.length + VIEWS.length + 1) + " CSV files"; });
    },
    json: function () {
      var out = { exported_at: new Date().toISOString(), includes_browser_edits: DB.edited, tables: {} };
      TABLES.forEach(function (t) { out.tables[t.name] = DB.rows("SELECT * FROM " + t.name); });
      download(stamp() + ".json", new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
      return "JSON file with all " + TABLES.length + " tables";
    },
    db: function () {
      download(stamp() + ".db", new Blob([DB.db.export()], { type: "application/x-sqlite3" }));
      DB.db.exec("PRAGMA foreign_keys = ON");
      return "SQLite database file. Open it with DB Browser for SQLite or Python's sqlite3";
    }
  };

  function runExport(kind, btn) {
    btn.disabled = true;
    Promise.resolve().then(function () { return EXPORTS[kind](); })
      .then(function (what) { FS.UI.toast("Downloaded: " + what + ".", "ok"); })
      .catch(function (e) { FS.UI.toast("The download could not be created: " + e.message, "err"); })
      .then(function () { btn.disabled = false; });
  }

  function dictionaryModal() {
    var t = TABLES.find(function (x) { return x.name === state.table; });
    var cols = columns(state.table);
    var m = FS.UI.modal({
      wide: true, title: state.table, subtitle: t ? esc(t.about) : "A reporting view built from the tables.",
      body: '<div class="table-wrap"><table class="data"><thead><tr><th>Column</th><th>What it means</th></tr></thead><tbody>' +
        cols.map(function (c) { return '<tr><td class="mono">' + c + '</td><td style="white-space:normal">' + esc(DICT[c] || "Calculated in the view.") + "</td></tr>"; }).join("") + "</tbody></table></div>",
      foot: '<button class="btn btn-primary" type="button" data-x>Got it</button>'
    });
    m.$("[data-x]").addEventListener("click", m.close);
  }

  FS.boot("data", {
    ready: function () {
      DB = FS.DB;
      renderSource(); renderCards(); renderGrid();
      $("#tables").addEventListener("click", function (e) {
        var b = e.target.closest("[data-t]"); if (!b) return;
        state.table = b.dataset.t; state.sort = null; state.page = 0; state.q = ""; $("#t-search").value = "";
        renderCards(); renderGrid();
      });
      $("#grid").addEventListener("click", function (e) {
        var b = e.target.closest("[data-sort]"); if (!b) return;
        if (state.sort === b.dataset.sort) state.dir *= -1; else { state.sort = b.dataset.sort; state.dir = 1; }
        renderGrid();
      });
      $("#t-pager").addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b) { state.page += Number(b.dataset.p); renderGrid(); } });
      var t; $("#t-search").addEventListener("input", function (e) { clearTimeout(t); t = setTimeout(function () { state.q = e.target.value.trim(); state.page = 0; renderGrid(); }, 180); });
      $("#dict-btn").addEventListener("click", dictionaryModal);
      $("#csv-btn").addEventListener("click", function () {
        var r = allRows(state.table);
        download(state.table + ".csv", new Blob([csv(r.columns, r.values)], { type: "text/csv;charset=utf-8" }));
        FS.UI.toast("Downloaded " + state.table + ".csv (" + fmt.n(r.values.length) + " rows).", "ok");
      });
      $$("[data-export]").forEach(function (b) { b.addEventListener("click", function () { runExport(b.dataset.export, b); }); });
      document.addEventListener("fs:data", function () { renderSource(); renderCards(); renderGrid(); });
    }
  });
})();
