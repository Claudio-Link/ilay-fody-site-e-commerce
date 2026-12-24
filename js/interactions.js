/* ==========================================================================
   interactions.js
   Back-to-top control, current year, accessible contact form validation.
   The form has no backend: it composes a pre-filled e-mail (mailto).
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});

  function initInteractions() {
    initBackToTop();
    initYear();
    initContactForm();
  }

  /* ---------------------------------------------------------------------- */
  function initBackToTop() {
    var button = document.querySelector(".back-to-top");
    if (!button) return;

    var ticking = false;

    function update() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        button.classList.toggle("is-visible", window.scrollY > 600);
        ticking = false;
      });
    }

    window.addEventListener("scroll", update, { passive: true });
    update();

    button.addEventListener("click", function () {
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      var firstLink = document.querySelector(".brand");
      if (firstLink) firstLink.focus({ preventScroll: true });
    });
  }

  /* ---------------------------------------------------------------------- */
  function initYear() {
    var year = String(new Date().getFullYear());
    Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) {
      el.textContent = year;
    });
  }

  /* ---------------------------------------------------------------------- */
  function initContactForm() {
    var form = document.getElementById("contact-form");
    if (!form) return;

    var status = form.querySelector(".form__status");
    var fields = [
      {
        input: document.getElementById("contact-name"),
        error: document.getElementById("contact-name-error"),
        validate: function (value) {
          return value.trim().length >= 2;
        }
      },
      {
        input: document.getElementById("contact-email"),
        error: document.getElementById("contact-email-error"),
        validate: function (value) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
        }
      },
      {
        input: document.getElementById("contact-message"),
        error: document.getElementById("contact-message-error"),
        validate: function (value) {
          return value.trim().length >= 5;
        }
      }
    ].filter(function (field) {
      return field.input && field.error;
    });

    function setFieldState(field, valid) {
      var wrapper = field.input.closest(".field");
      if (wrapper) wrapper.classList.toggle("has-error", !valid);
      field.error.hidden = valid;
      field.input.setAttribute("aria-invalid", String(!valid));
    }

    function validateField(field) {
      var valid = field.validate(field.input.value);
      setFieldState(field, valid);
      return valid;
    }

    fields.forEach(function (field) {
      field.input.addEventListener("blur", function () {
        if (field.input.value.trim() === "") return;
        validateField(field);
      });

      field.input.addEventListener("input", function () {
        if (field.input.getAttribute("aria-invalid") === "true" && field.validate(field.input.value)) {
          setFieldState(field, true);
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var firstInvalid = null;

      fields.forEach(function (field) {
        var valid = validateField(field);
        if (!valid && !firstInvalid) firstInvalid = field.input;
      });

      if (firstInvalid) {
        if (status) {
          status.textContent = "Merci de vérifier les champs indiqués avant l'envoi.";
          status.className = "form__status form__status--error is-visible";
        }
        firstInvalid.focus();
        return;
      }

      var name = document.getElementById("contact-name").value.trim();
      var email = document.getElementById("contact-email").value.trim();
      var message = document.getElementById("contact-message").value.trim();

      var subject = "[Site Ilay Fody] Message de " + name;
      var body =
        message +
        "\n\n—\n" +
        name +
        "\n" +
        email;

      var mailto =
        "mailto:sandrine@ilay-fody.com" +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      window.location.href = mailto;

      if (status) {
        status.textContent =
          "Votre messagerie s'ouvre avec le message pré-rempli. Si rien ne se passe, écrivez-nous à sandrine@ilay-fody.com.";
        status.className = "form__status form__status--success is-visible";
      }
    });
  }

  app.initInteractions = initInteractions;
})();
