// Shared behaviour for every page: mobile menu, copy-email button, contact form.
(function () {
  "use strict";

  // Published links point to GitHub Pages. When previewing the portfolio
  // folder on this computer, open the local copy of each project instead.
  var repos = "Bookstore-database-using-Sql|Multistore-data-analysis-with-excel|Uk-Crime-Data-Analysis-using-Pyspark";
  var published = new RegExp("^https://freezyhub\\.github\\.io/(" + repos + ")/?$");
  var localLink = function (href) {
    var m = href.match(published);
    return m && /\/Freezyhub\.github\.io\//.test(location.pathname) ? "../" + m[1] + "/docs/index.html" : href;
  };
  document.querySelectorAll("a[href^='https://freezyhub.github.io/']").forEach(function (a) { a.setAttribute("href", localLink(a.getAttribute("href"))); });

  // Clicking a project's picture opens that project
  document.querySelectorAll("[data-open]").forEach(function (art) {
    art.addEventListener("click", function () { location.href = localLink(art.getAttribute("data-open")); });
  });

  // Headshot: shown in the header on every page and on the About page.
  // Order: a photo chosen in this browser, then assets/img/headshot.jpg.
  var PHOTO_KEY = "fs-headshot-v1", OWNER_KEY = "fs-owner-v1";
  var readStore = function (key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  var writeStore = function (key, val) {
    try { if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  };
  var showHeadshot = function (src) {
    document.querySelectorAll("[data-headshot]").forEach(function (box) {
      var old = box.querySelector("img.headshot-photo");
      if (!src) { if (old) old.remove(); box.classList.remove("has-photo"); return; }
      var img = old || new Image();
      img.className = "headshot-photo";
      img.alt = "Afeez Akande";
      img.onload = function () { if (!old) box.appendChild(img); box.classList.add("has-photo"); };
      img.src = src;
    });
  };
  showHeadshot(readStore(PHOTO_KEY) || "assets/img/headshot.jpg");

  // You can change the photo when previewing on your computer, or on the live
  // site after opening any page once with ?owner. Visitors can't change it.
  var ownerParam = new URLSearchParams(location.search).get("owner");
  if (ownerParam !== null) {
    writeStore(OWNER_KEY, ownerParam === "off" ? null : true);
    history.replaceState(null, "", location.pathname + location.hash);
  }
  var isLocal = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (ownerParam !== "off" && (isLocal || readStore(OWNER_KEY))) enablePhotoUpload();

  function enablePhotoUpload() {
    var input = document.createElement("input");
    input.type = "file"; input.accept = "image/*"; input.hidden = true;
    input.setAttribute("aria-label", "Choose a headshot");
    document.body.appendChild(input);

    // Move the header photo out of the home link so clicking it picks a file.
    var logo = document.querySelector(".logo"), mark = logo && logo.querySelector(".logo-mark");
    if (mark) {
      var wrap = document.createElement("div"); wrap.className = "logo-wrap";
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "logo-photo-btn";
      btn.setAttribute("aria-label", "Choose your headshot from this computer");
      btn.title = "Click to choose your headshot";
      logo.parentNode.insertBefore(wrap, logo);
      wrap.appendChild(btn); wrap.appendChild(logo); btn.appendChild(mark);
      btn.insertAdjacentHTML("beforeend", '<span class="logo-photo-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg></span>');
      btn.addEventListener("click", function () { input.click(); });
    }
    var frame = document.querySelector(".portrait-frame[data-headshot], .headshot-inner[data-headshot]");
    if (frame) {
      frame.classList.add("can-edit"); frame.tabIndex = 0;
      frame.setAttribute("role", "button");
      frame.setAttribute("aria-label", "Choose your headshot from this computer");
      frame.title = "Click to choose your headshot";
      frame.addEventListener("click", function () { input.click(); });
      frame.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    }

    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      if (!/^image\//.test(file.type)) { photoDialog(null, "That file isn't an image. Please choose a JPG or PNG photo."); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); photoDialog(null, "That image couldn't be opened. Please try a JPG or PNG photo."); };
      img.onload = function () {
        // Crop to 4:5, keeping the upper part of the picture where the face usually is.
        var ratio = 0.8, sw = img.width, sh = img.height;
        if (sw / sh > ratio) sw = sh * ratio; else sh = sw / ratio;
        var c = document.createElement("canvas"); c.width = 800; c.height = 1000;
        c.getContext("2d").drawImage(img, (img.width - sw) / 2, (img.height - sh) / 3, sw, sh, 0, 0, 800, 1000);
        URL.revokeObjectURL(url);
        var data = c.toDataURL("image/jpeg", 0.85);
        if (!writeStore(PHOTO_KEY, data)) { photoDialog(null, "Your browser's storage is full, so the photo couldn't be saved."); return; }
        showHeadshot(data);
        photoDialog(data);
      };
      img.src = url;
    });

    function photoDialog(data, error) {
      var d = document.createElement("dialog"); d.className = "photo-dialog";
      d.innerHTML = error
        ? '<h2>Photo not added</h2><p>' + error + '</p><div class="btn-row"><button class="btn btn-green" type="button" data-close>Close</button></div>'
        : '<img src="' + data + '" alt="Your new headshot"><h2>Headshot added</h2><p>It now shows on this computer. To show it to every visitor, download it and save it in the portfolio\'s <code>assets/img</code> folder as <code>headshot.jpg</code>.</p>' +
          '<div class="btn-row"><a class="btn btn-green" href="' + data + '" download="headshot.jpg">Download headshot.jpg</a><button class="btn btn-outline" type="button" data-remove>Remove photo</button><button class="btn" type="button" data-close>Close</button></div>';
      document.body.appendChild(d);
      d.addEventListener("close", function () { d.remove(); });
      d.querySelector("[data-close]").addEventListener("click", function () { d.close(); });
      var rm = d.querySelector("[data-remove]");
      if (rm) rm.addEventListener("click", function () { writeStore(PHOTO_KEY, null); showHeadshot(null); showHeadshot("assets/img/headshot.jpg"); d.close(); });
      d.showModal();
    }
  }

  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  }

  // Copy email
  var copyBtn = document.querySelector("[data-copy]");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      var done = function () { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy email"; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy this email address:", text); });
      } else {
        window.prompt("Copy this email address:", text);
      }
    });
  }

  // Contact form: opens the visitor's email app with the message filled in.
  // To receive messages without an email app, sign up at formspree.io and set
  // the form's action to your Formspree URL (see README).
  var form = document.getElementById("contact-form");
  if (form && !form.getAttribute("action")) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = document.getElementById("form-status");
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var company = form.elements.company.value.trim();
      var message = form.elements.message.value.trim();
      if (!name || !email || !message) {
        status.textContent = "Please add your name, email and a message.";
        status.className = "form-status error";
        return;
      }
      var subject = "Portfolio enquiry from " + name + (company ? " (" + company + ")" : "");
      var body = message + "\n\n" + name + "\n" + email + (company ? "\n" + company : "");
      window.location.href = "mailto:" + form.getAttribute("data-to") +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      status.textContent = "Your email app should now open with the message ready to send.";
      status.className = "form-status";
    });
  }
})();
