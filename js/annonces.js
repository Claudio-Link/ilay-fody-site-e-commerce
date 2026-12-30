/* ==========================================================================
   annonces.js
   Page Annonces : pancarte ouvert / fermé, calendrier, avis de fermeture,
   bambou qui pousse au défilement, regard du fody.
   ========================================================================== */
(function () {
  "use strict";

  var SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  var app = (window.IlayFody = window.IlayFody || {});

  app.initAnnonces = function () {
    var list = document.querySelector("[data-news]");
    if (!list) return;
    var hours = app.hours, closures = app.closures(), now = Date.now();
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Pancarte --------------------------------------------------------------- */
    var open = hours.isOpen(now, closures);
    document.querySelector("[data-pancarte]").classList.add(open ? "is-open" : "is-closed");
    document.querySelector("[data-pancarte-text]").textContent = open ? "Ouvert" : "Fermé";

    /* Avis : les fermetures passées s'en vont seules. */
    var items = Array.prototype.filter.call(list.querySelectorAll("[data-news-item]"), function (item) {
      var start = +item.dataset.start, on = +item.dataset.end > now;
      if (!on) { item.remove(); return false; }
      var gap = Math.round((hours.midnight(start) - hours.midnight(now)) / hours.DAY);
      item.querySelector("[data-when]").textContent = start <= now ? "En ce moment" : gap === 0 ? "Aujourd'hui" : gap === 1 ? "Demain" : "Dans " + gap + " jours";
      if (start <= now) item.querySelector("[data-before]").textContent = "Préparer ma commande";
      return true;
    });
    list.hidden = !items.length;
    document.querySelector("[data-news-empty]").hidden = items.length > 0;

    /* Calendrier : trois semaines pleines, à partir du lundi en cours. */
    var days = document.querySelector("[data-agenda-days]");
    var first = hours.midnight(now) - ((hours.local(now).weekday + 6) % 7) * hours.DAY;
    for (var i = 0; i < 21; i++) {
      var t = first + i * hours.DAY, d = hours.local(t), state = hours.dayState(t, closures);
      var past = t < hours.midnight(now), today = t === hours.midnight(now);
      var cell = document.createElement("li");
      cell.className = "day day--" + state.state + (past ? " is-past" : "") + (today ? " is-today" : "");
      if (today) cell.setAttribute("aria-current", "date");
      var month = d.date === 1 || i === 0 ? SHORT[d.month] : "";
      [["day__name", hours.DAYS[d.weekday].slice(0, 3) + "."], ["day__date", d.date === 1 ? "1er" : String(d.date)], ["day__month", month], ["day__state", state.text]].forEach(function (part) {
        if (!part[1]) return;
        var el = document.createElement("span");
        el.className = part[0];
        el.textContent = part[1];
        cell.appendChild(el);
      });
      days.appendChild(cell);
    }
    document.querySelector("[data-agenda]").hidden = false;

    /* Le bambou pousse jusqu'aux deux tiers de l'écran, sans jamais rétrécir. */
    var stem = list.querySelector("[data-news-stem]");
    var grown = 0;
    var ticking = false;
    function grow() {
      ticking = false;
      var box = list.getBoundingClientRect();
      var end = window.innerHeight * 0.68;
      var full = calm || window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      // Une part de la hauteur : elle reste juste si la page change de taille.
      grown = full ? 1 : Math.max(grown, Math.min(1, (end - box.top) / box.height));
      stem.style.setProperty("--grow", grown === 1 ? "calc(100% + 1.25rem)" : grown * 100 + "%");
      items.forEach(function (item) {
        var leaf = item.querySelector(".news__leaf");
        if (item.offsetTop + leaf.clientHeight / 2 + parseFloat(getComputedStyle(leaf).top) <= grown * box.height) item.classList.add("is-grown");
      });
    }
    function request() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(grow);
    }
    if (items.length) {
      window.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", request);
      grow();
    }
    // Le calendrier vient de pousser la page : on revient sur l'avis demandé par l'adresse.
    var asked = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (asked) asked.scrollIntoView({ behavior: "instant" });

    /* Le fody suit le pointeur ; au toucher ou au clavier, il regarde la pancarte. */
    var bird = document.querySelector("[data-perchoir]");
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse") return;
      var box = bird.getBoundingClientRect();
      if (box.bottom < 0) return;
      var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };
      bird.style.setProperty("--gx", clamp((event.clientX - box.left - box.width * 0.42) / 420).toFixed(2));
      bird.style.setProperty("--gy", clamp((event.clientY - box.top - box.height * 0.2) / 320).toFixed(2));
    }, { passive: true });

    list.addEventListener("click", function (event) {
      var button = event.target.closest("[data-share]");
      if (!button) return;
      var text = button.dataset.share;
      var url = window.location.href.split("#")[0] + "#" + button.closest("[data-news-item]").id;
      if (navigator.share) {
        navigator.share({ title: "Ilay Fody", text: text, url: url }).catch(function () { /* fermé */ });
        return;
      }
      var say = function (label) {
        button.textContent = label;
        window.setTimeout(function () { button.textContent = "Partager"; }, 2500);
      };
      if (!navigator.clipboard) return say("Copiez l'adresse de la page");
      navigator.clipboard.writeText(text + " " + url).then(function () { say("Annonce copiée"); }, function () { say("La copie a échoué"); });
    });
  };
})();
