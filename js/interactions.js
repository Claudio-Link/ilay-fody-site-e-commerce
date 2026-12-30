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

  /* Statut d'ouverture et bandeau de fermeture (calculs : js/horaires.js) -- */
  function initHours() {
    var hours = app.hours, list = app.closures(), now = Date.now();
    var day = hours.local(now).weekday;
    var open = hours.isOpen(now, list);
    var text = hours.statusText(now, list);

    Array.prototype.forEach.call(document.querySelectorAll("[data-open-status]"), function (el) {
      el.textContent = text;
      el.classList.add(open ? "is-open" : "is-closed");
    });

    var bar = document.querySelector("[data-closure-bar]");
    var soon = list.filter(function (c) { return hours.shuts(c) && c.end > now && c.start - now < 7 * hours.DAY; })[0];
    if (bar && soon) {
      var d = hours.describe(soon, list);
      var begins = soon.start <= now ? "La boutique est fermée." :
        "La boutique sera fermée " + (d.sameDay ? hours.dateText(d.first) + (d.from ? " à partir de " + d.from : "") : "du " + hours.dateText(d.first) + (d.from ? " à " + d.from : "") + " au " + hours.dateText(d.last)) + ".";
      bar.querySelector("[data-closure-text]").textContent = begins + " Réouverture " + hours.dateText(d.back) + " à " + hours.hourText(d.back) + ".";
      bar.href = bar.getAttribute("href") + "#" + soon.id;
      bar.hidden = false;
    }

    var row = document.querySelector('[data-hours] [data-day="' + day + '"]');
    if (row) row.setAttribute("aria-current", "date");
  }

  /* Catalogue : sommaire qui suit la lecture, recherche et tri dans l'URL -- */
  function initShop() {
    var shop = document.querySelector("[data-shop]");
    if (!shop) return;

    function all(selector) { return Array.prototype.slice.call(shop.querySelectorAll(selector)); }
    var form = shop.querySelector("[data-shop-form]");
    var index = shop.querySelector("[data-shop-index]");
    var results = shop.querySelector("[data-shop-results]");
    var book = shop.querySelector("[data-shop-chapters]");
    var flat = shop.querySelector("[data-shop-flat]");
    var count = shop.querySelector("[data-shop-count]");
    var links = all("[data-chapter-link]");
    var chapters = all("[data-chapter]");
    var cards = all(".product-card");
    var homes = cards.map(function (card) { return card.parentNode; });
    var wide = window.matchMedia("(min-width: 60em)");
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    var params = new URLSearchParams(window.location.search);
    var asked = params.get("rayon");
    var current = null;
    var target = null;
    form.q.value = params.get("q") || "";
    form.tri.value = params.get("tri") || "";
    if (form.tri.selectedIndex < 0) form.tri.value = "";

    function fold(text) {
      return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe");
    }
    var texts = cards.map(function (card) { return fold(card.dataset.search); });

    function compare(sort) {
      return function (a, b) {
        if (sort === "nom") return a.dataset.search.localeCompare(b.dataset.search, "fr");
        if (!sort) return cards.indexOf(a) - cards.indexOf(b);
        // Sans prix : toujours à la fin.
        if (!a.dataset.price || !b.dataset.price) return !a.dataset.price - !b.dataset.price;
        return (a.dataset.price - b.dataset.price) * (sort === "prix" ? 1 : -1);
      };
    }

    /* Par chapitres au départ ; une seule liste dès qu'on cherche ou qu'on trie. */
    function apply() {
      var query = form.q.value.trim();
      var words = fold(query).split(/\s+/).filter(Boolean);
      var sort = form.tri.value;
      var single = words.length > 0 || sort !== "";
      var shown = cards.filter(function (card, i) {
        return words.every(function (w) { return texts[i].indexOf(w) !== -1; });
      });

      cards.forEach(function (card, i) { homes[i].appendChild(card); });
      if (single) shown.sort(compare(sort)).forEach(function (card) { flat.appendChild(card); });
      flat.hidden = !single || !shown.length;
      book.hidden = single;
      count.textContent = shown.length + (shown.length > 1 ? " produits" : " produit") + (query ? " pour « " + query + " »" : "");
      count.classList.toggle("sr-only", !query || !shown.length);
      shop.querySelector("[data-shop-empty]").hidden = shown.length > 0;

      var next = new URLSearchParams();
      if (query) next.set("q", query);
      if (sort) next.set("tri", sort);
      try {
        window.history.replaceState(null, "", window.location.pathname + (String(next) ? "?" + next : ""));
      } catch (e) { /* file:// */ }
      follow();
    }

    function top() {
      var gap = results.getBoundingClientRect().top - offset();
      if (gap < 0) window.scrollBy({ top: gap, behavior: "instant" });
    }

    /* Bas de ce qui reste collé en haut de l'écran : en-tête, puis sommaire sur téléphone. */
    function offset() {
      var header = document.querySelector(".site-header").offsetHeight;
      return header + (wide.matches ? 0 : index.offsetHeight) + 24;
    }

    /* Le sommaire et la teinte du fond suivent le chapitre en cours de lecture. */
    function follow() {
      var line = Math.max(offset() + 8, window.innerHeight * 0.42);
      var now = book.hidden ? "" : chapters[0].dataset.chapter;
      if (!book.hidden) {
        chapters.forEach(function (c) { if (c.getBoundingClientRect().top <= line) now = c.dataset.chapter; });
      }
      if (target !== null) now = target;
      if (now === current) return;
      current = now;
      document.body.setAttribute("data-tint", now);
      links.forEach(function (link) {
        var on = link.dataset.chapterLink === now;
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
        if (on && !wide.matches) {
          index.scrollTo({ left: link.offsetLeft - (index.clientWidth - link.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
        }
      });
    }

    function go(id, behavior) {
      var chapter = chapters.filter(function (c) { return c.dataset.chapter === id; })[0];
      if (!chapter) return;
      if (book.hidden) {
        form.q.value = "";
        form.tri.value = "";
        apply();
      }
      target = id; // le choix reste affiché même si le bas de page empêche d'aller jusqu'en haut
      follow();
      window.scrollTo({ top: chapter.getBoundingClientRect().top + window.scrollY - offset(), behavior: behavior });
    }

    links.forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        go(link.dataset.chapterLink, calm.matches ? "instant" : "smooth");
      });
    });
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (type) {
      window.addEventListener(type, function (event) {
        if (!event.target.closest || !event.target.closest("[data-shop-index]")) target = null;
      }, { passive: true });
    });

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; follow(); });
    }, { passive: true });

    form.q.addEventListener("input", function () { target = null; apply(); top(); });
    form.tri.addEventListener("change", function () {
      target = null;
      function update() { apply(); top(); }
      // Les vignettes glissent vers leur nouvelle place quand le navigateur sait le faire.
      if (document.startViewTransition && !calm.matches) document.startViewTransition(update);
      else update();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      form.q.blur(); // referme le clavier du téléphone sur les résultats
    });
    shop.querySelector("[data-shop-reset]").addEventListener("click", function () {
      form.q.value = "";
      form.tri.value = "";
      apply();
      form.q.focus();
    });

    apply();
    if (asked) go(asked, "instant");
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
