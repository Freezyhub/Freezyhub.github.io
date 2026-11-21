// Owner page: load the private key, check the request and create a personal CV link.
// The key stays in this browser's memory and is never uploaded.
(function () {
  "use strict";
  var PUBLIC_KEY = { x: "DJvESTvA0bITQAA6yi_VJ29ONL1VP-dTkbw2PfPMdvs", y: "fpsflqfJ5N2EEzZOS4K08VhYzixYD5whcX9r6tNfU9g" };
  var enc = new TextEncoder(), jwk = null, cvKey = null;
  var $ = function (s) { return document.querySelector(s); };
  var q = new URLSearchParams(location.search);
  $("#r-name").value = q.get("n") || "";
  $("#r-email").value = q.get("e") || "";
  $("#r-org").value = q.get("o") || "";

  function b64url(bytes) { var s = ""; bytes = new Uint8Array(bytes); for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function status(el, msg, bad) { el.textContent = msg; el.className = "form-status" + (bad ? " error" : ""); }

  // The CV key is derived from the private key, so only its owner can issue links.
  function deriveCvKey(k) { return crypto.subtle.digest("SHA-256", enc.encode("freezyhub-cv-v1:" + k.d)).then(function (b) { return new Uint8Array(b); }); }
  function checkCv(keyBytes) {
    return fetch("assets/cv/cv.enc", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("missing"); return r.arrayBuffer(); }).then(function (buf) {
      var all = new Uint8Array(buf);
      return crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, k, all.slice(12)); });
    });
  }
  function sign(payload) {
    var body = b64url(enc.encode(JSON.stringify(payload)));
    return crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
      .then(function (k) { return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(body)); })
      .then(function (sig) { return body + "." + b64url(sig); });
  }

  $("#key-file").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0], s = $("#key-status");
    if (!f) return;
    f.text().then(function (t) {
      var k = JSON.parse(t);
      if (!k.d || k.x !== PUBLIC_KEY.x || k.y !== PUBLIC_KEY.y) throw new Error("wrong");
      return deriveCvKey(k).then(function (bytes) { return checkCv(bytes).then(function () { jwk = k; cvKey = bytes; $("#approve").disabled = false; status(s, "Key loaded and checked against your CV. You can approve requests."); }); });
    }).catch(function () { jwk = cvKey = null; $("#approve").disabled = true; status(s, "That isn't the right key file for this CV.", true); });
    e.target.value = "";
  });

  $("#decline").addEventListener("click", function (e) {
    e.preventDefault();
    var name = $("#r-name").value.trim(), email = $("#r-email").value.trim();
    if (!email) { status($("#approve-status"), "There is no email address to reply to.", true); return; }
    location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Your CV request") + "&body=" + encodeURIComponent("Hello " + (name.split(" ")[0] || "there") + ",\n\nThank you for your interest. I'm not able to share my CV at the moment, but you're welcome to explore my projects on my portfolio.\n\nBest regards,\nAfeez Akande");
  });

  $("#approve").addEventListener("click", function () {
    var name = $("#r-name").value.trim(), email = $("#r-email").value.trim().toLowerCase(), days = Number($("#r-days").value), st = $("#approve-status");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status(st, "Enter the visitor's email address.", true); return; }
    var exp = Date.now() + days * 86400000;
    sign({ e: email, n: name, x: exp, p: "cv" }).then(function (token) {
      var u = new URL("cv.html", location.href);
      u.search = ""; u.hash = "access=" + token + "&key=" + b64url(cvKey);
      var url = u.toString(), until = new Date(exp).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
      $("#link").value = url;
      $("#result").hidden = false;
      $("#result-note").textContent = "Valid until " + until + ". Send it only to " + email + ".";
      $("#send").href = "mailto:" + email + "?subject=" + encodeURIComponent("Your request for my CV is approved") + "&body=" + encodeURIComponent("Hello " + (name.split(" ")[0] || "there") + ",\n\nThank you for your interest. You can download my CV using this personal link until " + until + ":\n\n" + url + "\n\nBest regards,\nAfeez Akande");
      status(st, "Link created for " + email + ".");
      $("#result").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  $("#copy").addEventListener("click", function () {
    var t = $("#link"), done = function () { status($("#approve-status"), "Link copied."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(done, function () { t.select(); });
    else t.select();
  });
})();
