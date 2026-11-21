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
