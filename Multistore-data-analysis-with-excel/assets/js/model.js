// P&L model shared by the dashboard, records and recommendations pages.
(function () {
  "use strict";
  var FIELDS = ["gross_turnover", "net_turnover", "food_cost", "gross_profit", "variable_costs", "advertising", "bank_charges", "repairs_maintenance", "fixed_costs", "total_expenses", "operating_profit"];
  var TAX = 1.125; // gross turnover includes 7.5% VAT and 5% Lagos State consumption tax

  // filter: { stores: ["Store 1", ...] or null, months: ["2022-01", ...] or null }
  function where(filter) {
    var w = [], p = [];
    if (filter && filter.stores && filter.stores.length) { w.push("store IN (" + filter.stores.map(function () { return "?"; }).join(",") + ")"); p = p.concat(filter.stores); }
    if (filter && filter.months && filter.months.length) { w.push("month IN (" + filter.months.map(function () { return "?"; }).join(",") + ")"); p = p.concat(filter.months); }
    return { sql: w.length ? " WHERE " + w.join(" AND ") : "", params: p };
  }

  function pivot(rows) {
    var a = {}, b = {};
    FIELDS.forEach(function (f) { a[f] = 0; b[f] = 0; });
    rows.forEach(function (r) { a[r.line_item] = r.actual; b[r.line_item] = r.budget; });
    var t = {
      target: b.gross_turnover, turnover: a.gross_turnover, net: a.net_turnover, food: a.food_cost, variable: a.variable_costs, fixed: a.fixed_costs,
      advertising: a.advertising, bank: a.bank_charges, repairs: a.repairs_maintenance, nop: a.operating_profit,
      budget: { net: b.net_turnover, food: b.food_cost, variable: b.variable_costs, fixed: b.fixed_costs, advertising: b.advertising, bank: b.bank_charges, repairs: b.repairs_maintenance, nop: b.operating_profit }
    };
    t.ach = t.target ? t.turnover / t.target : 0;
    t.margin = t.net ? t.nop / t.net : 0;
    t.budgetMargin = t.budget.net ? t.budget.nop / t.budget.net : 0;
    t.foodPct = t.net ? t.food / t.net : 0;
    t.budgetFoodPct = t.budget.net ? t.budget.food / t.budget.net : 0;
    t.varPct = t.net ? t.variable / t.net : 0;
    t.fixPct = t.net ? t.fixed / t.net : 0;
    return t;
  }

  var M = {
    FIELDS: FIELDS,
    stores: function () { return FS.DB.rows("SELECT store, format FROM stores ORDER BY CAST(substr(store, 7) AS INTEGER)"); },
    months: function () { return FS.DB.rows("SELECT DISTINCT month FROM pnl ORDER BY month").map(function (r) { return r.month; }); },
    totals: function (filter) {
      var f = where(filter);
      return pivot(FS.DB.rows("SELECT line_item, SUM(actual) AS actual, SUM(budget) AS budget FROM pnl" + f.sql + " GROUP BY line_item", f.params));
    },
    byStore: function (filter) {
      return M.stores().filter(function (s) { return !filter || !filter.stores || !filter.stores.length || filter.stores.indexOf(s.store) >= 0; }).map(function (s) {
        var t = M.totals({ stores: [s.store], months: filter && filter.months });
        t.store = s.store; t.format = s.format; return t;
      });
    },
    byMonth: function (filter) {
      return M.months().filter(function (m) { return !filter || !filter.months || !filter.months.length || filter.months.indexOf(m) >= 0; }).map(function (m) {
        var t = M.totals({ stores: filter && filter.stores, months: [m] });
        t.month = m; return t;
      });
    },
    // The four inputs a store reports each month; everything else follows.
    derive: function (x) {
      var net = (x.gross_turnover || 0) / TAX;
      return {
        gross_turnover: x.gross_turnover || 0, net_turnover: net, food_cost: x.food_cost || 0, gross_profit: net - (x.food_cost || 0),
        variable_costs: x.variable_costs || 0, advertising: x.advertising || 0, bank_charges: x.bank_charges || 0, repairs_maintenance: x.repairs_maintenance || 0,
        fixed_costs: x.fixed_costs || 0, total_expenses: (x.variable_costs || 0) + (x.fixed_costs || 0),
        operating_profit: net - (x.food_cost || 0) - (x.variable_costs || 0) - (x.fixed_costs || 0)
      };
    },
    monthLabel: function (m) { return new Date(m + "-01T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" }); },
    monthShort: function (m) { return new Date(m + "-01T00:00:00").toLocaleDateString("en-GB", { month: "short" }); },
    quarterOf: function (m) { return "Q" + Math.ceil(Number(m.slice(5, 7)) / 3); },
    status: function (t) {
      if (t.margin < 0) return { cls: "bad", text: "Loss-making" };
      if (Math.round(t.margin * 1000) >= Math.round(t.budgetMargin * 1000)) return { cls: "good", text: "On budget" };
      if (t.ach >= 1) return { cls: "warn", text: "Sales up, margin down" };
      return { cls: "warn", text: "Below budget" };
    }
  };
  window.MS = M;
})();
