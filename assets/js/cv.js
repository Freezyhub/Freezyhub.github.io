// CV access: visitors request it, the owner approves by email, and the approved
// link unlocks the encrypted copy in this browser.
(function () {
  "use strict";
  var ENDPOINT = "https://formsubmit.co/ajax/afeez4real@gmail.com";
  var OWNER = "afeez4real@gmail.com";
  var PUBLIC_KEY = { kty: "EC", crv: "P-256", x: "DJvESTvA0bITQAA6yi_VJ29ONL1VP-dTkbw2PfPMdvs", y: "fpsflqfJ5N2EEzZOS4K08VhYzixYD5whcX9r6tNfU9g" };
  var CV_FILE = "assets/cv/cv.enc", CV_NAME = "Afeez_Akande_CV.docx", SESSION = "fs-cv-link-v1";
  var DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  var enc = new TextEncoder();

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function b64url(bytes) { var s = ""; bytes = new Uint8Array(bytes); for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64url(str) { str = str.replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; var bin = atob(str), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

  function verifyToken(token) {
    try {
      var parts = String(token).trim().split(".");
      if (parts.length !== 2) return Promise.resolve(null);
      var payload = JSON.parse(new TextDecoder().decode(unb64url(parts[0])));
      return crypto.subtle.importKey("jwk", PUBLIC_KEY, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
        .then(function (k) { return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, unb64url(parts[1]), enc.encode(parts[0])); })
        .then(function (ok) { return ok && payload.p === "cv" && payload.x > Date.now() ? payload : null; })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  function decryptCv(keyBytes) {
    return fetch(CV_FILE, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("The CV file could not be loaded.");
      return r.arrayBuffer();
    }).then(function (buf) {
      var all = new Uint8Array(buf);
      return crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]).then(function (k) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, k, all.slice(12));
      });
    });
  }

  // ---------------------------------------------------------------- request form
  function dialog(html) {
    var d = document.createElement("dialog");
    d.className = "photo-dialog cv-dialog";
    d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener("close", function () { d.remove(); });
    d.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) d.close(); });
    d.showModal();
    return d;
  }

  function openRequest() {
    var d = dialog(
      '<h2>Request my CV</h2><p>Tell me who you are. I\'ll review your request and email you a personal download link.</p>' +
      '<form novalidate>' +
      '<div class="field"><label for="cv-name">Full name</label><input id="cv-name" name="name" autocomplete="name" required maxlength="100"></div>' +
      '<div class="field"><label for="cv-email">Work email</label><input id="cv-email" name="email" type="email" autocomplete="email" required maxlength="160"></div>' +
      '<div class="field"><label for="cv-org">Organisation</label><input id="cv-org" name="organisation" autocomplete="organization" maxlength="120"></div>' +
      '<div class="field"><label for="cv-reason">Why would you like it?</label><textarea id="cv-reason" name="reason" rows="3" required maxlength="600" placeholder="For example, a data scientist role at our company"></textarea></div>' +
      '<input class="cv-honey" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="cv-consent"><input type="checkbox" name="consent" required> <span>I agree to my details being emailed to Afeez to review this request.</span></label>' +
      '<p class="form-status error" role="alert" hidden></p>' +
      '<div class="btn-row"><button class="btn btn-green" type="submit">Send request</button><button class="btn" type="button" data-close>Cancel</button></div>' +
      "</form>");
    var form = d.querySelector("form"), err = d.querySelector(".form-status"), send = d.querySelector("[type=submit]");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, name = f.name.value.trim(), email = f.email.value.trim(), org = f.organisation.value.trim(), reason = f.reason.value.trim();
      var problem = !name ? "Please add your name." : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? "Please add a valid email address." : !reason ? "Please say why you'd like the CV." : !f.consent.checked ? "Please tick the box so your details can be sent." : "";
      if (problem) { err.textContent = problem; err.hidden = false; return; }
      if (f._honey.value) { d.close(); return; }
      err.hidden = true; send.disabled = true; send.textContent = "Sending…";
      var approve = new URL("cv-approve.html", location.href);
      approve.search = ""; approve.hash = "";
      approve.searchParams.set("e", email); approve.searchParams.set("n", name);
      if (org) approve.searchParams.set("o", org);
      var payload = { _subject: "CV access request from " + name, _template: "table", _captcha: "false", name: name, email: email, organisation: org || "(not given)", reason: reason, approve_link: approve.toString() };
      fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) === "false") throw new Error("not accepted"); }); })
        .then(function () {
          d.close();
          dialog("<h2>Request sent</h2><p>Thank you, " + esc(name.split(" ")[0]) + ". When your request is approved, a download link will be sent to <strong>" + esc(email) + '</strong>.</p><div class="btn-row"><button class="btn btn-green" type="button" data-close>Close</button></div>');
        })
        .catch(function () {
          var body = "Hello Afeez,\n\nI would like to request your CV.\n\nName: " + name + "\nEmail: " + email + "\nOrganisation: " + (org || "(not given)") + "\nReason: " + reason + "\n\nApprove: " + approve.toString();
          err.innerHTML = 'The request could not be sent automatically. <a href="mailto:' + OWNER + "?subject=" + encodeURIComponent("CV access request from " + name) + "&body=" + encodeURIComponent(body) + '">Send it by email instead</a>.';
          err.hidden = false; send.disabled = false; send.textContent = "Try again";
        });
    });
    setTimeout(function () { form.elements.name.focus(); }, 40);
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-cv-request]")) openRequest();
  });

  // ---------------------------------------------------------------- approved download page
  var box = document.getElementById("cv-access");
  if (!box) return;

  function readLink() {
    var h = new URLSearchParams(location.hash.slice(1));
    if (h.get("access") && h.get("key")) {
      var link = { access: h.get("access"), key: h.get("key") };
      try { sessionStorage.setItem(SESSION, JSON.stringify(link)); } catch (e) { /* the link still works for this visit */ }
      history.replaceState(null, "", location.pathname);
      return link;
    }
    try { return JSON.parse(sessionStorage.getItem(SESSION)); } catch (e) { return null; }
  }
  function locked(title, text) {
    box.innerHTML = '<div class="cv-bar-text"><strong>' + esc(title) + "</strong><span>" + esc(text) + '</span></div><div class="btn-row"><button class="btn btn-green" type="button" data-cv-request>Request to download</button></div>';
  }

  var link = readLink();
  if (!link) { locked("Want a copy of this CV?", "Send a quick request and I'll email you a personal download link."); return; }
  verifyToken(link.access).then(function (p) {
    if (!p) { locked("This link isn't valid any more", "It may have expired. Please request access again."); return; }
    var until = new Date(p.x).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    box.innerHTML = '<div class="cv-bar-text"><strong>Your download is approved' + (p.n ? ", " + esc(String(p.n).split(" ")[0]) : "") + "</strong><span>Approved for " + esc(p.e) + " until " + esc(until) + '.</span><span class="form-status error" role="alert" hidden></span></div><div class="btn-row"><button class="btn btn-green" type="button" id="cv-download">Download CV (Word)</button></div>';
    var btn = document.getElementById("cv-download"), err = box.querySelector(".form-status");
    btn.addEventListener("click", function () {
      btn.disabled = true; err.hidden = true;
      Promise.resolve().then(function () { return decryptCv(unb64url(link.key)); }).then(function (plain) {
        var url = URL.createObjectURL(new Blob([plain], { type: DOCX })), a = document.createElement("a");
        a.href = url; a.download = CV_NAME; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      }).catch(function () {
        err.textContent = "The CV could not be unlocked with this link. Please request a new one."; err.hidden = false;
      }).then(function () { btn.disabled = false; });
    });
  });
})();
