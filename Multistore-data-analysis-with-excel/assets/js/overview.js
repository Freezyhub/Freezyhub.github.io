// Overview page: live figures, headshot, section-nav highlighting.
(function () {
  "use strict";
  var $ = FS.$, $$ = FS.$$;

  // ---------------------------------------------------------------- headshot
  // Order of preference: a photo the owner set in this browser (from the owner
  // console), then assets/img/headshot.jpg on the site, then the initials.
  function showPhoto(src) {
    var box = $("#headshot");
    var img = new Image();
    img.alt = "Afeez Oluwaseun Akande";
    img.onload = function () { box.innerHTML = ""; box.appendChild(img); };
    img.src = src;
  }
  var local = FS.store(FS.CONFIG.storage.headshot);
  showPhoto(local || "assets/img/headshot.jpg");

  // Owner mode: switched on by opening this page with ?owner in the address
  // (index.html?owner) or by loading the key on approve.html. It is remembered
  // in this browser; ?owner=off switches it off. Visitors never see it.
  var ownerParam = new URLSearchParams(location.search).get("owner");
  if (ownerParam !== null) {
    FS.store("fs-owner-v1", ownerParam === "off" ? null : true);
    history.replaceState(null, "", location.pathname + location.hash);
    if (ownerParam !== "off") setTimeout(function () { FS.UI.toast("Owner mode on. Click your photo to choose a new one.", "info"); }, 900);
  }
  if (FS.store("fs-owner-v1")) {
    var btn = $("#edit-photo"), input = $("#photo-input"), frame = $("#headshot");
    btn.hidden = false;
    btn.addEventListener("click", function () { input.click(); });
    // The whole photo is clickable too.
    frame.style.cursor = "pointer";
    frame.setAttribute("role", "button");
    frame.setAttribute("tabindex", "0");
    frame.setAttribute("aria-label", "Choose a new profile photo");
    frame.title = "Click to choose a new photo";
    frame.addEventListener("click", function () { input.click(); });
    frame.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      resizeImage(file, 600, function (dataUrl) {
        FS.store(FS.CONFIG.storage.headshot, dataUrl);
        showPhoto(dataUrl);
        var m = FS.UI.modal({
          title: "Photo updated in this browser",
          body: '<div style="display:flex;gap:16px;align-items:center"><img src="' + dataUrl + '" alt="" style="width:96px;height:96px;border-radius:50%;object-fit:cover"><p>To show it to every visitor, download it and save it in the project as <code>docs/assets/img/headshot.jpg</code>, then publish.</p></div>',
          foot: '<button class="btn" type="button" data-x>Close</button><a class="btn btn-primary" href="' + dataUrl + '" download="headshot.jpg">' + FS.icon("download") + "Download headshot.jpg</a>"
        });
        m.$("[data-x]").addEventListener("click", m.close);
      });
    });
  }

  function resizeImage(file, size, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(img.width, img.height);
        var c = document.createElement("canvas"); c.width = size; c.height = size;
        c.getContext("2d").drawImage(img, (img.width - s) / 2, Math.max(0, (img.height - s) / 3), s, s, 0, 0, size, size);
        cb(c.toDataURL("image/jpeg", 0.88));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // ---------------------------------------------------------------- section nav highlight
  var links = $$(".section-nav a");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) io.observe(s); });
  }

  // ---------------------------------------------------------------- boot
  FS.boot("overview", {
    ready: function () {
      var t = MS.totals();
      FS.UI.countUp($('[data-live="turnover"]'), t.turnover, FS.fmt.nairaShort);
      FS.UI.countUp($('[data-live="ach"]'), t.ach * 100, function (v) { return v.toFixed(1) + "%"; });
      FS.UI.countUp($('[data-live="margin"]'), t.margin * 100, function (v) { return v.toFixed(1) + "%"; });
      FS.UI.countUp($('[data-live="stale"]'), FS.DB.val("SELECT COUNT(*) FROM board_pack_checks WHERE matches = 0"));
    }
  });
})();
