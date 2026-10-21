// Shared behaviour for every page: mobile menu, copy-email button, contact form.
(function () {
  "use strict";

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
