/* =============================================================================
   Freezy Stores review · shared engine for every page
   - runs the store database in the browser (sql.js) and saves the visitor's edits
   - edit-access requests (email to the owner) and signed approvals
   - header, tabs, page transitions, pop-ups, toasts, animated numbers
   ============================================================================= */
(function () {
  "use strict";

  // ------------------------------------------------------------------ settings
  var CONFIG = {
    ownerName: "Afeez Oluwaseun Akande",
    ownerEmail: "afeez4real@gmail.com",
    portfolioUrl: "https://freezyhub.github.io/",
    repoUrl: "https://github.com/Freezyhub",
    project: "multistore",
    // Requests are emailed through FormSubmit (free). The very first request
    // sends a one-time activation email to the owner address; click it once.
    formEndpoint: "https://formsubmit.co/ajax/afeez4real@gmail.com",
    // Public half of the owner's approval key. Only the matching private key
    // (kept off the website) can create access links that pass this check.
    publicKey: { kty: "EC", crv: "P-256", x: "DJvESTvA0bITQAA6yi_VJ29ONL1VP-dTkbw2PfPMdvs", y: "fpsflqfJ5N2EEzZOS4K08VhYzixYD5whcX9r6tNfU9g" },
    storage: { db: "ms-db-v1", access: "ms-access-v1", request: "ms-request-v1", log: "ms-log-v1", headshot: "fs-headshot-v1", tab: "ms-last-tab" }
  };

  var PAGES = [
    { id: "overview", href: "index.html", label: "Overview", icon: "home" },
    { id: "dashboard", href: "dashboard.html", label: "Dashboard", icon: "chart" },
    { id: "records", href: "records.html", label: "Monthly P&L", icon: "receipt" },
    { id: "recommendations", href: "recommendations.html", label: "Recommendations", icon: "zap" },
    { id: "data", href: "data.html", label: "Dataset", icon: "table" }
  ];

  // ------------------------------------------------------------------ icons (inline stroke SVG)
  var P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M22 20H2"/>',
    receipt: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    code: '<path d="M8 6l-6 6 6 6"/><path d="M16 6l6 6-6 6"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M19 17v4H6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    truck: '<path d="M2 6h11v10H2z"/><path d="M13 9h5l4 4v3h-9"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l3 12h11l2-8H6.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 20c0-2.6-1-4.6-2.5-5.8"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 22l5-3 5 3-1.5-7.5"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
    coins: '<ellipse cx="9" cy="6" rx="6" ry="3"/><path d="M3 6v4c0 1.7 2.7 3 6 3s6-1.3 6-3V6"/><path d="M9 13v4c0 1.7 2.7 3 6 3s6-1.3 6-3v-4"/><path d="M15 10c3.3 0 6 1.3 6 3"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    github: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C6.9 2.8 5.9 3.1 5.9 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.5 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.5 12.5L21 2M16 7l3 3M18 5l2 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || "") + "</svg>";
  }

  // ------------------------------------------------------------------ small helpers
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var nf = new Intl.NumberFormat("en-NG");
  var money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
  var fmt = {
    n: function (v) { return nf.format(Math.round(v || 0)); },
    naira: function (v) { return money.format(v || 0); },
    nairaShort: function (v) { v = v || 0; var s = v < 0 ? "−₦" : "₦", a = Math.abs(v); return a >= 1e6 ? s + (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? s + (a / 1e3).toFixed(0) + "k" : s + Math.round(a); },
    pct: function (v, d) { return (v * 100).toFixed(d == null ? 1 : d) + "%"; },
    date: function (s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? s : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); },
    month: function (s) { var d = new Date(s + "-01T00:00:00"); return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }); }
  };
  function store(key, val) {
    try {
      if (val === undefined) { var raw = localStorage.getItem(key); return raw == null ? null : JSON.parse(raw); }
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------------ base64url + crypto
  function b64url(bytes) { var s = ""; bytes = new Uint8Array(bytes); for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64url(str) { str = str.replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; var bin = atob(str); var out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  var enc = new TextEncoder();

  function signAccess(privateJwk, payload) {
    var body = b64url(enc.encode(JSON.stringify(payload)));
    return crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: privateJwk.x, y: privateJwk.y, d: privateJwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
      .then(function (k) { return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(body)); })
      .then(function (sig) { return body + "." + b64url(sig); });
  }
  function verifyAccess(token) {
    try {
      var parts = String(token).trim().split(".");
      if (parts.length !== 2) return Promise.resolve(null);
      var payload = JSON.parse(new TextDecoder().decode(unb64url(parts[0])));
      return crypto.subtle.importKey("jwk", CONFIG.publicKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
        .then(function (k) { return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, unb64url(parts[1]), enc.encode(parts[0])); })
        .then(function (ok) { return ok && payload.x > Date.now() && (!CONFIG.project || payload.p === CONFIG.project) ? payload : null; })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  // ------------------------------------------------------------------ access state
  var Access = {
    current: null,
    load: function () {
      var saved = store(CONFIG.storage.access);
      var fromUrl = new URLSearchParams(location.search).get("access");
      var token = fromUrl || (saved && saved.token);
      if (!token) return Promise.resolve(null);
      return verifyAccess(token).then(function (p) {
        if (p) {
          Access.current = { email: p.e, name: p.n, exp: p.x, token: token };
          store(CONFIG.storage.access, Access.current);
          if (fromUrl) {
            history.replaceState(null, "", location.pathname);
            setTimeout(function () { UI.celebrate("Edit access granted", "Welcome, " + (p.n || p.e) + ". You can now enter and correct monthly store figures until " + fmt.date(new Date(p.x).toISOString()) + ". Your changes are saved in this browser and show up on the dashboard and recommendations straight away."); }, 650);
          }
        } else {
          store(CONFIG.storage.access, null);
          if (fromUrl) setTimeout(function () { UI.toast("That access link is not valid or has expired. Please request access again.", "err"); }, 600);
        }
        Access.render();
        return Access.current;
      });
    },
    granted: function () { return !!(Access.current && Access.current.exp > Date.now()); },
    signOut: function () { Access.current = null; store(CONFIG.storage.access, null); Access.render(); document.dispatchEvent(new CustomEvent("fs:access")); UI.toast("Edit access removed from this browser.", "info"); },
    render: function () {
      var chip = $("#access-chip");
      if (!chip) return;
      var g = Access.granted();
      chip.classList.toggle("granted", g);
      chip.innerHTML = '<span class="dot"></span>' + (g ? "Editing enabled" : (store(CONFIG.storage.request) ? "Request pending" : "Request edit access"));
      document.dispatchEvent(new CustomEvent("fs:access"));
    },
    submitRequest: function (data) {
      var approve = new URL("approve.html", location.href);
      approve.searchParams.set("e", data.email);
      approve.searchParams.set("n", data.name);
      if (data.organisation) approve.searchParams.set("o", data.organisation);
      var payload = {
        _subject: "Freezy Stores review: edit-access request from " + data.name,
        project: "Multistore review (Excel)",
        _template: "table",
        _captcha: "false",
        name: data.name,
        email: data.email,
        organisation: data.organisation || "(not given)",
        role: data.role || "(not given)",
        reason: data.reason,
        approve_link: approve.toString(),
        requested_from: location.href
      };
      return fetch(CONFIG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) === "false") throw new Error(j.message || "The email service did not accept the request."); return true; }); })
        .then(function () { store(CONFIG.storage.request, { name: data.name, email: data.email, at: Date.now() }); Access.render(); return { ok: true, approve: approve.toString() }; })
        .catch(function (err) { return { ok: false, error: err.message, approve: approve.toString(), payload: payload }; });
    }
  };

  // ------------------------------------------------------------------ change log (this browser)
  var Log = {
    add: function (text) { var list = store(CONFIG.storage.log) || []; list.unshift({ text: text, at: Date.now(), by: Access.current ? Access.current.email : "" }); store(CONFIG.storage.log, list.slice(0, 200)); },
    all: function () { return store(CONFIG.storage.log) || []; },
    clear: function () { store(CONFIG.storage.log, null); }
  };

  // ------------------------------------------------------------------ database
  var DB = {
    SQL: null, db: null, edited: false,
    init: function () {
      return initSqlJs({ locateFile: function (f) { return "vendor/" + f; } }).then(function (SQL) {
        DB.SQL = SQL;
        var saved = null;
        try { saved = localStorage.getItem(CONFIG.storage.db); } catch (e) { saved = null; }
        if (saved) {
          try { DB.db = new SQL.Database(unb64url(saved)); DB.db.exec("PRAGMA foreign_keys = ON"); DB.edited = true; return DB; }
          catch (e) { DB.db = null; }
        }
        DB.fresh();
        return DB;
      });
    },
    fresh: function () {
      if (DB.db) DB.db.close();
      DB.db = new DB.SQL.Database();
      DB.db.exec(window.MULTISTORE_SQL.schema);
      DB.db.exec(window.MULTISTORE_SQL.seed);
      DB.edited = false;
    },
    save: function () {
      DB.edited = true;
      try { localStorage.setItem(CONFIG.storage.db, b64url(DB.db.export())); } catch (e) { UI.toast("Your browser would not save the change, so it will be lost when you leave the page.", "err"); }
      DB.db.exec("PRAGMA foreign_keys = ON");
      document.dispatchEvent(new CustomEvent("fs:data"));
    },
    reset: function () {
      try { localStorage.removeItem(CONFIG.storage.db); } catch (e) { /* ignore */ }
      DB.fresh(); Log.clear();
      document.dispatchEvent(new CustomEvent("fs:data"));
    },
    rows: function (sql, params) {
      var st = DB.db.prepare(sql); var out = [];
      try { if (params) st.bind(params); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); }
      return out;
    },
    one: function (sql, params) { return DB.rows(sql, params)[0] || null; },
    val: function (sql, params) { var r = DB.one(sql, params); return r ? r[Object.keys(r)[0]] : null; },
    run: function (sql, params) { DB.db.run(sql, params); },
    tx: function (fn) {
      DB.db.exec("BEGIN");
      try { var res = fn(); DB.db.exec("COMMIT"); DB.save(); return res; }
      catch (e) { try { DB.db.exec("ROLLBACK"); } catch (e2) { /* ignore */ } throw e; }
    },
    exec: function (sql) { var r = DB.db.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; }
  };

  // ------------------------------------------------------------------ UI kit
  var UI = {
    toast: function (msg, type) {
      var host = $(".toasts") || (function () { var d = document.createElement("div"); d.className = "toasts"; d.setAttribute("aria-live", "polite"); document.body.appendChild(d); return d; })();
      var t = document.createElement("div");
      t.className = "toast " + (type || "ok");
      t.innerHTML = icon(type === "err" ? "alert" : type === "info" ? "info" : "check") + "<div>" + esc(msg) + "</div>";
      host.appendChild(t);
      setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 320); }, type === "err" ? 6500 : 4200);
    },
    modal: function (opts) {
      var lastFocus = document.activeElement;
      var back = document.createElement("div");
      back.className = "modal-backdrop";
      back.innerHTML = '<div class="modal ' + (opts.wide ? "wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="m-title">' +
        '<div class="modal-head"><div><h2 id="m-title">' + esc(opts.title) + "</h2>" + (opts.subtitle ? "<p>" + opts.subtitle + "</p>" : "") + "</div>" +
        '<button class="icon-btn modal-close" type="button" aria-label="Close">' + icon("x") + "</button></div>" +
        '<div class="modal-body">' + (opts.body || "") + "</div>" + (opts.foot ? '<div class="modal-foot">' + opts.foot + "</div>" : "") + "</div>";
      document.body.appendChild(back);
      document.body.style.overflow = "hidden";
      requestAnimationFrame(function () { back.classList.add("open"); });
      var close = function () {
        back.classList.remove("open");
        document.removeEventListener("keydown", onKey);
        setTimeout(function () { back.remove(); if (!$(".modal-backdrop")) document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }, 260);
        if (opts.onClose) opts.onClose();
      };
      var onKey = function (e) {
        if (e.key === "Escape") close();
        if (e.key === "Tab") { // keep focus inside the dialog
          var f = $$('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])', back).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
          if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
      };
      document.addEventListener("keydown", onKey);
      back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
      $(".modal-close", back).addEventListener("click", close);
      var api = { el: back, close: close, $: function (s) { return $(s, back); } };
      setTimeout(function () { var first = $(opts.focus || "input, select, textarea, .modal-foot .btn-primary, .modal-close", back); if (first) first.focus(); }, 80);
      if (opts.onOpen) opts.onOpen(api);
      return api;
    },
    confirm: function (title, message, okLabel, danger) {
      return new Promise(function (resolve) {
        var done = false;
        var m = UI.modal({
          title: title, body: "<p>" + message + "</p>",
          foot: '<button class="btn" type="button" data-no>Cancel</button><button class="btn ' + (danger ? "btn-danger" : "btn-primary") + '" type="button" data-yes>' + esc(okLabel || "Confirm") + "</button>",
          focus: "[data-no]",
          onClose: function () { if (!done) resolve(false); }
        });
        m.$("[data-no]").addEventListener("click", function () { m.close(); });
        m.$("[data-yes]").addEventListener("click", function () { done = true; resolve(true); m.close(); });
      });
    },
    celebrate: function (title, message) {
      var m = UI.modal({ title: title, body: '<div class="success-burst">' + icon("check") + '</div><p style="text-align:center">' + esc(message) + "</p>", foot: '<button class="btn btn-primary" type="button" data-ok>Continue</button>', focus: "[data-ok]" });
      m.$("[data-ok]").addEventListener("click", m.close);
    },
    countUp: function (el, value, formatter) {
      formatter = formatter || fmt.n;
      if (reduceMotion || !isFinite(value)) { el.textContent = formatter(value); return; }
      var start = performance.now(), dur = 1100, from = 0;
      var step = function (t) {
        var p = Math.min(1, (t - start) / dur); var e = 1 - Math.pow(1 - p, 3);
        el.textContent = formatter(from + (value - from) * e);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    reveal: function (root) {
      var els = $$("[data-reveal]", root);
      if (reduceMotion || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("reveal-in"); en.target.classList.remove("reveal-pending"); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -8% 0px" });
      els.forEach(function (el, i) {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.92) { el.classList.add("reveal-pending"); el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); }
      });
    },
    loader: function (done) { var l = $(".loading-screen"); if (!l) return; if (done) { l.classList.add("done"); setTimeout(function () { l.remove(); }, 450); } }
  };

  // ------------------------------------------------------------------ shell: header, tabs, footer, pager
  function shell(pageId) {
    var idx = PAGES.findIndex(function (p) { return p.id === pageId; });
    document.body.setAttribute("data-page", pageId);
    var header = document.createElement("header");
    header.className = "app-header";
    header.innerHTML =
      '<div class="container bar">' +
        '<a class="brand" href="index.html">' +
          '<span class="brand-mark">' + icon("chart") + "</span>" +
          '<span class="brand-text"><strong>Freezy Stores</strong><span>Seven-store performance review · by Afeez Akande</span></span>' +
        "</a>" +
        '<div class="header-actions">' +
          '<a class="portfolio-link" href="' + CONFIG.portfolioUrl + '">← Portfolio</a>' +
          '<button class="access-chip" id="access-chip" type="button"><span class="dot"></span>Request edit access</button>' +
        "</div>" +
      "</div>" +
      '<div class="container"><nav class="tabs" aria-label="Project sections">' +
        PAGES.map(function (p, i) {
          return '<a class="tab" href="' + p.href + '"' + (i === idx ? ' aria-current="page"' : "") + ">" + icon(p.icon) + '<span><span class="step">0' + (i + 1) + "</span> " + p.label + "</span></a>";
        }).join("") +
        '<span class="tab-ink" aria-hidden="true"></span></nav></div>';
    document.body.insertBefore(header, document.body.firstChild);

    var skip = document.createElement("a");
    skip.className = "skip-link"; skip.href = "#main"; skip.textContent = "Skip to content";
    document.body.insertBefore(skip, document.body.firstChild);

    // Tab underline slides from the previous page's tab to this one.
    var ink = $(".tab-ink", header), tabs = $$(".tab", header);
    var place = function (i, animate) {
      var t = tabs[i]; if (!t) return;
      if (!animate) ink.style.transition = "none";
      ink.style.left = t.offsetLeft + 14 + "px"; ink.style.width = t.offsetWidth - 28 + "px";
      if (!animate) { ink.offsetWidth; ink.style.transition = ""; }
    };
    var prev = Number(sessionStorage.getItem(CONFIG.storage.tab));
    place(isNaN(prev) || prev < 0 ? idx : prev, false);
    requestAnimationFrame(function () { place(idx, true); if (tabs[idx]) tabs[idx].scrollIntoView({ block: "nearest", inline: "center" }); });
    try { sessionStorage.setItem(CONFIG.storage.tab, String(idx)); } catch (e) { /* ignore */ }
    window.addEventListener("resize", function () { place(idx, false); });

    $("#access-chip").addEventListener("click", function () { Access.granted() ? accessDetails() : requestAccessModal(); });

    // Footer
    var footer = document.createElement("footer");
    footer.className = "app-footer";
    footer.innerHTML = '<div class="container"><span>© 2026 ' + esc(CONFIG.ownerName) + ' · Portfolio project. Store names are anonymised and amounts scaled by one constant; every ratio is real.</span>' +
      '<nav aria-label="Footer"><a href="' + CONFIG.portfolioUrl + '">Portfolio</a><a href="' + CONFIG.repoUrl + '">GitHub</a><a href="mailto:' + CONFIG.ownerEmail + '">Email</a></nav></div>';
    document.body.appendChild(footer);

    // Smooth page-to-page transition for links between our pages.
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || a.target || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      var url = new URL(a.getAttribute("href"), location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html$|\/$/.test(url.pathname) || reduceMotion) return;
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(function () { location.href = url.href; }, 200);
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) document.body.classList.remove("leaving"); });
  }

  function pager(pageId) {
    var i = PAGES.findIndex(function (p) { return p.id === pageId; });
    var prev = PAGES[i - 1], next = PAGES[i + 1] || PAGES[0];
    var html = '<div class="pager-nav">';
    if (prev) html += '<a class="prev" href="' + prev.href + '"><span class="arrow">' + icon("arrowL") + "</span><span style=\"text-align:right\"><small>Previous</small><strong>" + prev.label + "</strong></span></a>";
    else html += "<span></span>";
    html += '<a class="next" href="' + next.href + '"><span><small>' + (PAGES[i + 1] ? "Next" : "Back to start") + "</small><strong>" + next.label + '</strong></span><span class="arrow">' + icon("arrowR") + "</span></a></div>";
    return html;
  }

  // ------------------------------------------------------------------ access pop-ups
  function requestAccessModal() {
    var pending = store(CONFIG.storage.request);
    var m = UI.modal({
      title: "Request edit access",
      subtitle: "Entering and correcting monthly store figures is limited to approved visitors. Your request goes to " + esc(CONFIG.ownerName.split(" ")[0]) + " by email. Once approved, you receive a personal link that unlocks editing.",
      body:
        (pending ? '<div class="locked-note" style="padding:12px 14px">' + icon("clock") + '<div class="small">You sent a request on ' + fmt.date(new Date(pending.at).toISOString()) + " as " + esc(pending.email) + ". You can send another if you need to.</div></div>" : "") +
        '<form id="req-form" class="form-grid" novalidate>' +
          '<div class="field"><label for="rq-name">Full name</label><input class="input" id="rq-name" name="name" autocomplete="name" required></div>' +
          '<div class="field"><label for="rq-email">Email</label><input class="input" id="rq-email" name="email" type="email" autocomplete="email" required><span class="help">Your access link is sent here.</span></div>' +
          '<div class="field"><label for="rq-org">Organisation (optional)</label><input class="input" id="rq-org" name="organisation" autocomplete="organization"></div>' +
          '<div class="field"><label for="rq-role">Your role (optional)</label><input class="input" id="rq-role" name="role" placeholder="e.g. Hiring manager"></div>' +
          '<div class="field" style="grid-column:1/-1"><label for="rq-reason">Why would you like to edit?</label><textarea class="textarea" id="rq-reason" name="reason" required placeholder="e.g. I\'d like to test how a change in food cost moves the margin."></textarea></div>' +
          '<label class="check" style="grid-column:1/-1"><input type="checkbox" id="rq-ok" required> <span>I agree that my name and email are sent to the site owner to review this request.</span></label>' +
        "</form>" +
        '<p class="small muted">Already approved? <button class="btn btn-sm btn-outline" type="button" data-have-code>' + icon("key") + "Enter my access link</button></p>",
      foot: '<button class="btn" type="button" data-cancel>Cancel</button><button class="btn btn-primary" type="submit" form="req-form" data-send>' + icon("mail") + "Send request</button>"
    });
    m.$("[data-cancel]").addEventListener("click", m.close);
    m.$("[data-have-code]").addEventListener("click", function () { m.close(); setTimeout(enterCodeModal, 280); });
    m.$("#req-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, ok = true;
      ["name", "email", "reason"].forEach(function (n) {
        var el = f.elements[n]; var bad = !el.value.trim() || (n === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
        el.setAttribute("aria-invalid", String(bad)); if (bad) ok = false;
      });
      if (!m.$("#rq-ok").checked) { ok = false; UI.toast("Please tick the consent box so your details can be sent.", "err"); }
      if (!ok) { var first = $("[aria-invalid=true]", f); if (first) first.focus(); return; }
      var btn = m.$("[data-send]"); btn.disabled = true; btn.innerHTML = icon("clock") + "Sending…";
      var data = { name: f.elements.name.value.trim(), email: f.elements.email.value.trim().toLowerCase(), organisation: f.elements.organisation.value.trim(), role: f.elements.role.value.trim(), reason: f.elements.reason.value.trim() };
      Access.submitRequest(data).then(function (res) {
        m.close();
        setTimeout(function () {
          if (res.ok) UI.celebrate("Request sent", "Thanks, " + data.name.split(" ")[0] + ". Your request is with the owner. When it is approved you will get an email at " + data.email + " with a link that unlocks editing.");
          else mailFallbackModal(data, res);
        }, 280);
      });
    });
  }

  function mailFallbackModal(data, res) {
    var body = "Hello Afeez,\n\nI'd like edit access to the Freezy Stores review site.\n\nName: " + data.name + "\nEmail: " + data.email + "\nOrganisation: " + (data.organisation || "-") + "\nRole: " + (data.role || "-") + "\nReason: " + data.reason + "\n\nApprove here: " + res.approve + "\n";
    var href = "mailto:" + CONFIG.ownerEmail + "?subject=" + encodeURIComponent("Freezy Stores review: edit-access request from " + data.name) + "&body=" + encodeURIComponent(body);
    var m = UI.modal({
      title: "Send the request by email",
      subtitle: "The automatic email service did not respond (" + esc(res.error) + "). Your request is ready to send from your own email app instead.",
      body: '<a class="btn btn-primary" href="' + esc(href) + '">' + icon("mail") + "Open my email app</a><p class=\"small muted\">Or email " + esc(CONFIG.ownerEmail) + " with your name, email and reason.</p>",
      foot: '<button class="btn" type="button" data-x>Close</button>'
    });
    m.$("[data-x]").addEventListener("click", m.close);
  }

  function enterCodeModal() {
    var m = UI.modal({
      title: "Enter your access link",
      subtitle: "Paste the link or code from your approval email.",
      body: '<div class="field"><label for="code-in">Access link or code</label><textarea class="textarea" id="code-in" style="min-height:90px" placeholder="https://…/records.html?access=…"></textarea></div><p class="status" id="code-status" aria-live="polite"></p>',
      foot: '<button class="btn" type="button" data-x>Cancel</button><button class="btn btn-primary" type="button" data-go>' + icon("unlock") + "Unlock editing</button>"
    });
    m.$("[data-x]").addEventListener("click", m.close);
    m.$("[data-go]").addEventListener("click", function () {
      var raw = m.$("#code-in").value.trim(); var token = raw;
      try { var u = new URL(raw); token = u.searchParams.get("access") || raw; } catch (e) { /* plain code */ }
      verifyAccess(token).then(function (p) {
        if (!p) { m.$("#code-status").className = "status err"; m.$("#code-status").textContent = "That link is not valid or has expired. Check you pasted all of it, or request access again."; return; }
        Access.current = { email: p.e, name: p.n, exp: p.x, token: token };
        store(CONFIG.storage.access, Access.current);
        Access.render(); m.close();
        setTimeout(function () { UI.celebrate("Edit access granted", "Welcome, " + (p.n || p.e) + ". Editing is unlocked in this browser until " + fmt.date(new Date(p.x).toISOString()) + "."); }, 280);
      });
    });
  }

  function accessDetails() {
    var a = Access.current;
    var m = UI.modal({
      title: "You can edit this data",
      body: '<div class="locked-note granted-note">' + '<div class="t">' + icon("shield") + "<div><strong>" + esc(a.name || a.email) + '</strong><div class="small">' + esc(a.email) + " · access until " + fmt.date(new Date(a.exp).toISOString()) + "</div></div></div></div>" +
        '<p class="small muted">Your edits are stored in this browser only. Other visitors still see the original data.</p>',
      foot: '<button class="btn btn-danger" type="button" data-out>Remove access</button><a class="btn btn-primary" href="records.html">Go to Monthly P&amp;L</a>'
    });
    m.$("[data-out]").addEventListener("click", function () { m.close(); Access.signOut(); });
  }

  // When previewing on this computer, "Portfolio" links open the local portfolio.
  function localPortfolioLinks() {
    if (!/\/docs\//.test(location.pathname)) return;
    $$("a[href^='https://freezyhub.github.io/']").forEach(function (a) {
      var m = a.getAttribute("href").match(/^https:\/\/freezyhub\.github\.io\/([a-z-]+\.html)?(#.*)?$/);
      if (m) a.setAttribute("href", "../../Freezyhub.github.io/" + (m[1] || "index.html") + (m[2] || ""));
    });
  }

  // ------------------------------------------------------------------ boot helper used by each page
  function boot(pageId, opts) {
    opts = opts || {};
    shell(pageId);
    var pagerHost = $("#pager"); if (pagerHost) pagerHost.innerHTML = pager(pageId);
    localPortfolioLinks();
    UI.reveal();
    var ready = Access.load();
    if (opts.db === false) { ready.then(function () { UI.loader(true); if (opts.ready) opts.ready(); }); return; }
    Promise.all([DB.init(), ready]).then(function () {
      UI.loader(true);
      if (opts.ready) opts.ready();
    }).catch(function (err) {
      UI.loader(true);
      UI.toast("The in-browser database could not start (" + err.message + "). Please reload the page.", "err");
    });
  }

  window.FS = { CONFIG: CONFIG, PAGES: PAGES, icon: icon, esc: esc, fmt: fmt, store: store, $: $, $$: $$, DB: DB, UI: UI, Access: Access, Log: Log, boot: boot, signAccess: signAccess, verifyAccess: verifyAccess, requestAccessModal: requestAccessModal, enterCodeModal: enterCodeModal, b64url: b64url };
})();
