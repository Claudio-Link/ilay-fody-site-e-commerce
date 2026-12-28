/* ==========================================================================
   interactions.js
   Retour en haut, horaires en direct, filtres du catalogue, formulaires.
   Aucun backend : les formulaires composent un e-mail pré-rempli (mailto).
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});

  function initInteractions() {
    initBackToTop();
    initYear();
    initHours();
    initShop();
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

  /* Statut d'ouverture, à l'heure d'Antananarivo (UTC+3, sans heure d'été) - */
  function initHours() {
    var now = new Date(Date.now() + 3 * 3600 * 1000);
    var day = now.getUTCDay();
    var hour = now.getUTCHours() + now.getUTCMinutes() / 60;
    var open = day !== 0 && hour >= 8 && hour < 18;
    var text;

    if (open) text = "Ouvert en ce moment, jusqu'à 18h";
    else if (day !== 0 && hour < 8) text = "Fermé, ouvre aujourd'hui à 8h";
    else if (day === 6 || day === 0) text = "Fermé, ouvre lundi à 8h";
    else text = "Fermé, ouvre demain à 8h";

    Array.prototype.forEach.call(document.querySelectorAll("[data-open-status]"), function (el) {
      el.textContent = text;
      el.classList.add(open ? "is-open" : "is-closed");
    });

    var row = document.querySelector('[data-hours] [data-day="' + day + '"]');
    if (row) row.setAttribute("aria-current", "date");
  }

  /* Catalogue : recherche, rayon et tri, reflétés dans l'URL ------------- */
  function initShop() {
    var shop = document.querySelector("[data-shop]");
    if (!shop) return;

    var form = shop.querySelector("[data-shop-form]");
    var grid = shop.querySelector("[data-shop-grid]");
    var chips = Array.prototype.slice.call(shop.querySelectorAll("[data-rayon-filter]"));
    var cards = Array.prototype.slice.call(grid.children);
    var params = new URLSearchParams(window.location.search);
    var rayon = params.get("rayon") || "";
    if (!chips.some(function (c) { return c.dataset.rayonFilter === rayon; })) rayon = "";
    form.q.value = params.get("q") || "";
    form.tri.value = params.get("tri") || "";
    if (form.tri.selectedIndex < 0) form.tri.value = "";

    function fold(text) {
      return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");
    }

    var index = cards.map(function (card) { return fold(card.dataset.search); });

    function apply() {
      var words = fold(form.q.value).split(/\s+/).filter(Boolean);
      var sort = form.tri.value;
      var shown = 0;

      cards.forEach(function (card, i) {
        var match = (!rayon || card.dataset.rayon === rayon) &&
          words.every(function (w) { return index[i].indexOf(w) !== -1; });
        card.hidden = !match;
        if (match) shown++;
      });

      cards.slice().sort(function (a, b) {
        if (sort === "nom") return a.dataset.search.localeCompare(b.dataset.search, "fr");
        if (sort) {
          // Sans prix : toujours à la fin.
          if (!a.dataset.price || !b.dataset.price) return !a.dataset.price - !b.dataset.price;
          return (a.dataset.price - b.dataset.price) * (sort === "prix" ? 1 : -1);
        }
        return cards.indexOf(a) - cards.indexOf(b);
      }).forEach(function (card) { grid.appendChild(card); });

      chips.forEach(function (chip) {
        chip.setAttribute("aria-pressed", String(chip.dataset.rayonFilter === rayon));
      });
      shop.querySelector("[data-shop-count]").textContent = shown + (shown > 1 ? " produits" : " produit");
      shop.querySelector("[data-shop-empty]").hidden = shown > 0;

      var next = new URLSearchParams();
      if (rayon) next.set("rayon", rayon);
      if (form.q.value.trim()) next.set("q", form.q.value.trim());
      if (sort) next.set("tri", sort);
      try {
        window.history.replaceState(null, "", window.location.pathname + (String(next) ? "?" + next : ""));
      } catch (e) { /* file:// */ }
    }

    function change() {
      // Les vignettes glissent vers leur nouvelle place quand le navigateur sait le faire.
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.startViewTransition && !reduced) document.startViewTransition(apply);
      else apply();
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        rayon = chip.dataset.rayonFilter;
        change();
      });
    });
    form.q.addEventListener("input", apply);
    form.tri.addEventListener("change", change);
    form.addEventListener("submit", function (event) { event.preventDefault(); });
    shop.querySelector("[data-shop-reset]").addEventListener("click", function () {
      rayon = "";
      form.q.value = "";
      apply();
      form.q.focus();
    });
    apply();
  }

  /* Formulaires : validation accessible puis e-mail pré-rempli ----------- */
  app.mailTo = "sandrine@ilay-fody.com";

  app.openMail = function (subject, body) {
    window.location.href =
      "mailto:" + app.mailTo + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  };

  app.setStatus = function (form, message, ok) {
    var status = form.querySelector(".form__status");
    status.textContent = message;
    status.className = "form__status is-visible form__status--" + (ok ? "success" : "error");
  };

  app.initForm = function (form, onValid) {
    var inputs = Array.prototype.slice.call(form.querySelectorAll(".field__input, .field__textarea"));

    function check(input) {
      var error = document.getElementById(input.id + "-error");
      if (!error) return true;
      var value = input.value.trim();
      var valid = input.validity.valid && (!input.required || value.length >= Math.max(1, input.minLength));
      input.closest(".field").classList.toggle("has-error", !valid);
      input.setAttribute("aria-invalid", String(!valid));
      error.hidden = valid;
      return valid;
    }

    inputs.forEach(function (input) {
      input.addEventListener("blur", function () {
        if (input.value.trim()) check(input);
      });
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") check(input);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var invalid = inputs.filter(function (input) { return !check(input); });
      if (invalid.length) {
        app.setStatus(form, "Merci de vérifier les champs indiqués.", false);
        invalid[0].focus();
        return;
      }
      onValid();
    });
  };

  function initContactForm() {
    var form = document.querySelector('[data-form="contact"]');
    if (!form) return;

    var id = new URLSearchParams(window.location.search).get("produit");
    var catalog = app.catalog || {};
    if (id && Object.prototype.hasOwnProperty.call(catalog, id)) {
      form.elements.message.value =
        "Bonjour,\n\nPouvez-vous m'indiquer le prix et la disponibilité de ce produit : " + catalog[id].name + " ?\n\nMerci !";
    }

    app.initForm(form, function () {
      var name = form.elements.name.value.trim();
      app.openMail(
        "[Site Ilay Fody] Message de " + name,
        form.elements.message.value.trim() + "\n\n" + name + "\n" + form.elements.email.value.trim()
      );
      app.setStatus(form, "Votre messagerie s'ouvre avec le message prêt à envoyer. Si rien ne se passe, écrivez-nous à " + app.mailTo + ".", true);
    });
  }

  app.initInteractions = initInteractions;
})();
