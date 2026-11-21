// Owner console: load the private key, sign an access link, send it.
(function () {
  "use strict";
  var $ = FS.$, esc = FS.esc, icon = FS.icon;
  var KEY_STORE = "fs-owner-key-v1", key = null;
  var params = new URLSearchParams(location.search);
  $("#r-name").value = params.get("n") || "";
  $("#r-email").value = params.get("e") || "";
  $("#r-org").value = params.get("o") || "";

  function status(msg, ok) { var s = $("#key-status"); s.className = "status" + (ok ? "" : " err"); s.innerHTML = msg; }

  // Prove the key matches the public key built into the site before using it.
  function useKey(jwk, remember) {
    if (!jwk || !jwk.d || !jwk.x || !jwk.y) { status("That file is not an approval key."); return; }
    if (jwk.x !== FS.CONFIG.publicKey.x || jwk.y !== FS.CONFIG.publicKey.y) { status("This key does not match the website. Use the key file that was created for this site."); return; }
    FS.signAccess(jwk, { e: "check", n: "check", x: Date.now() + 60000, p: FS.CONFIG.project }).then(FS.verifyAccess).then(function (p) {
      if (!p) { status("The key could not sign a test link."); return; }
      key = jwk;
      FS.store("fs-owner-v1", true);
      if (remember) FS.store(KEY_STORE, jwk);
      $("#forget").hidden = !FS.store(KEY_STORE);
      $("#approve").disabled = false;
      status(icon("check") + " Key loaded and verified. You can approve requests.", true);
    });
  }

  $("#key-file").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { try { useKey(JSON.parse(r.result), $("#remember").checked); } catch (err) { status("That file could not be read as JSON."); } };
    r.readAsText(f);
  });
  $("#forget").addEventListener("click", function () { FS.store(KEY_STORE, null); FS.store("fs-owner-v1", null); key = null; $("#approve").disabled = true; $("#forget").hidden = true; status("Saved key removed from this device."); });
  var saved = FS.store(KEY_STORE);
  if (saved) useKey(saved, false);

  $("#decline").addEventListener("click", function (e) {
    e.preventDefault();
    var name = $("#r-name").value.trim(), email = $("#r-email").value.trim();
    if (!email) { FS.UI.toast("There is no email address to reply to.", "err"); return; }
    location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Your Freezy Stores review access request") + "&body=" + encodeURIComponent("Hello " + (name.split(" ")[0] || "there") + ",\n\nThank you for your interest in the Freezy Stores review. I'm not able to grant edit access at the moment, but you can still explore the dashboard, monthly P&L, recommendations and dataset in view-only mode.\n\nBest regards,\nAfeez");
  });

  $("#approve").addEventListener("click", function () {
    var name = $("#r-name").value.trim(), email = $("#r-email").value.trim().toLowerCase(), days = Number($("#r-days").value);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { FS.UI.toast("Enter the visitor's email address.", "err"); $("#r-email").focus(); return; }
    var exp = Date.now() + days * 86400000;
    FS.signAccess(key, { e: email, n: name, x: exp, p: FS.CONFIG.project }).then(function (token) {
      var link = new URL("records.html", location.href); link.searchParams.set("access", token);
      var url = link.toString();
      $("#link").value = url;
      $("#try").href = url;
      $("#result").hidden = false;
      $("#result-note").textContent = "Valid for " + days + " days, until " + FS.fmt.date(new Date(exp).toISOString()) + ". Anyone with this link can edit in their own browser, so send it only to " + email + ".";
      $("#send").href = "mailto:" + email + "?subject=" + encodeURIComponent("Your Freezy Stores review edit access is approved") + "&body=" + encodeURIComponent(
        "Hello " + (name.split(" ")[0] || "there") + ",\n\nYour request to edit the Freezy Stores review site is approved. Open this link to unlock editing (valid for " + days + " days):\n\n" + url +
        "\n\nYou can then enter and correct monthly store figures and watch the dashboard and recommendations update. Your changes are saved in your own browser.\n\nBest regards,\nAfeez Akande");
      $("#result").scrollIntoView({ behavior: "smooth", block: "center" });
      FS.UI.toast("Access link created for " + email + ".", "ok");
    });
  });

  $("#copy").addEventListener("click", function () {
    var t = $("#link");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(function () { FS.UI.toast("Link copied.", "ok"); }, function () { t.select(); });
    else { t.select(); document.execCommand("copy"); FS.UI.toast("Link copied.", "ok"); }
  });
})();
