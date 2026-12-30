/* ==========================================================================
   commande.js
   Page Commande : le bon de commande se remplit à mesure que l'on répond,
   puis devient l'e-mail envoyé à la boutique. Il est gardé dans « Mes
   commandes » (js/mes-commandes.js) si le client le souhaite.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  var MOMENTS = [["le matin", "Le matin", 8, 12], ["l'après-midi", "L'après-midi", 12, 18]];
  var ASAP = "Dès que possible";

  app.initCommande = function () {
    var form = document.querySelector('[data-form="order"]');
    if (!form) return;
    var f = form.elements, hours = app.hours, closures = app.closures(), HOUR = 3600 * 1000;
    var days = form.querySelector("[data-days]"), moments = form.querySelector("[data-moments]");
    var delivery = form.querySelector("[data-delivery]");
    var picked = { day: 0, moment: "" };
    var client = app.client.get(), saved = null;
    if (client && !(client.name && client.phone)) client = null; // entré sans se présenter
    if (client) {
      f.name.value = client.name;
      f.phone.value = client.phone;
      f.place.value = client.place || "";
      if (client.mode) f.mode.value = client.mode;
      form.querySelector("[data-keep]").hidden = true;
    }

    function $(name) { return form.querySelector("[data-ticket-" + name + "]"); }
    function delivered() { return f.mode.value.indexOf("Livraison") === 0; }

    /* Jours possibles : mêmes règles que la caisse. Retrait du lundi au samedi,
       le jour même avant 13h ; livraison mardi et vendredi, à demander la veille
       avant midi. Les fermetures annoncées sont retirées. */
    function free(day) {
      var now = Date.now(), service = delivered() ? "livraison" : "retrait";
      if (delivered()) {
        if ([2, 5].indexOf(hours.local(day).weekday) < 0 || now >= day - 12 * HOUR) return [];
      } else if (day === hours.midnight(now) && now >= day + 13 * HOUR) return [];
      return MOMENTS.filter(function (m) {
        for (var t = Math.max(day + m[2] * HOUR, now + HOUR); t < day + m[3] * HOUR; t += HOUR / 2) {
          if (hours.isOpen(t, closures) && !closures.some(function (c) { return c.type === service && hours.covers(c, t); })) return true;
        }
        return false;
      });
    }

    function radio(name, value, checked, parts) {
      var label = document.createElement("label"), input = document.createElement("input"), face = document.createElement("span");
      input.type = "radio";
      input.name = name;
      input.value = value;
      input.checked = checked;
      face.className = "pick__face";
      parts.forEach(function (text, i) {
        var el = document.createElement(i === 1 ? "strong" : "span");
        el.textContent = text;
        face.appendChild(el);
        face.appendChild(document.createTextNode(" "));
      });
      label.appendChild(input);
      label.appendChild(face);
      return label;
    }

    function showDays() {
      var list = [], first = hours.midnight(Date.now());
      for (var i = 0; i < 40 && list.length < (delivered() ? 4 : 6); i++) if (free(first + i * hours.DAY).length) list.push(first + i * hours.DAY);
      if (list.indexOf(picked.day) < 0) picked.day = 0;
      days.textContent = "";
      var soon = radio("day", "0", !picked.day, [ASAP]);
      soon.className = "pick__soon";
      days.appendChild(soon);
      list.forEach(function (t) {
        var d = hours.local(t);
        var label = radio("day", String(t), t === picked.day, [t === first ? "auj." : hours.DAYS[d.weekday].slice(0, 3) + ".", d.date === 1 ? "1er" : String(d.date), MONTHS[d.month]]);
        label.querySelector("input").setAttribute("aria-label", (t === first ? "aujourd'hui, " : "") + hours.dateText(t));
        days.appendChild(label);
      });
      showMoments();
    }

    function showMoments() {
      var list = picked.day ? free(picked.day) : [];
      if (!list.some(function (m) { return m[0] === picked.moment; })) picked.moment = list.length === 1 ? list[0][0] : "";
      moments.parentNode.hidden = !list.length;
      moments.textContent = "";
      if (list.length > 1) moments.appendChild(radio("moment", "", !picked.moment, ["Peu importe"]));
      list.forEach(function (m) { moments.appendChild(radio("moment", m[0], m[0] === picked.moment, [m[1]])); });
    }

    function wish() { return picked.day ? hours.dateText(picked.day) + (picked.moment ? ", " + picked.moment : "") : ""; }

    /* Bon de commande --------------------------------------------------------- */
    function put(name, text, blank) {
      var el = $(name);
      el.textContent = text || blank;
      el.classList.toggle("is-blank", !text);
    }

    function write() {
      var rows = $("lines");
      rows.textContent = "";
      app.cart.lines().forEach(function (line) {
        var li = document.createElement("li");
        [line.name, line.qty, line.total].forEach(function (text) {
          var span = document.createElement("span");
          span.textContent = text;
          li.appendChild(span);
        });
        rows.appendChild(li);
      });
      var when = wish();
      $("mode").textContent = delivered() ? "Livraison à confirmer" : "Retrait en boutique";
      $("when").textContent = when ? when.charAt(0).toUpperCase() + when.slice(1) : ASAP;
      $("place-row").hidden = !delivered();
      put("place", f.place.value.trim(), "Votre quartier");
      put("name", f.name.value.trim(), "Votre nom");
      put("phone", f.phone.value.trim(), "Votre téléphone");
      $("note-row").hidden = !f.note.value.trim();
      $("note").textContent = f.note.value.trim();
    }
    app.onCart = write;

    function orderText() {
      var out = ["Bonjour Ilay Fody,", "", "Je souhaite commander :"];
      app.cart.lines().forEach(function (line) { out.push("- " + line.name + " : " + line.qty + " = " + line.total); });
      out.push("", "Total estimé : " + app.cart.money(app.cart.total()), "");
      out.push("Nom : " + f.name.value.trim(), "Téléphone : " + f.phone.value.trim(), f.mode.value);
      if (delivered()) out.push("Lieu : " + f.place.value.trim());
      if (wish()) out.push("Jour souhaité : " + wish());
      if (f.note.value.trim()) out.push("Remarques : " + f.note.value.trim());
      out.push("", "Merci !");
      return out.join("\n");
    }

    /* Réponses ---------------------------------------------------------------- */
    function syncMode() {
      delivery.hidden = !delivered();
      f.place.required = delivered();
      showDays();
    }
    form.addEventListener("change", function (event) {
      var name = event.target.name;
      if (name === "mode") syncMode();
      if (name === "day") { picked.day = Number(event.target.value); showMoments(); }
      if (name === "moment") picked.moment = event.target.value;
      write();
    });
    form.addEventListener("input", write);

    /* Envoi ------------------------------------------------------------------- */
    var ticket = form.querySelector("[data-ticket]"), done = form.querySelector("[data-order-done]");
    app.initForm(form, function () {
      var subject = "[Commande Ilay Fody] " + f.name.value.trim(), body = orderText();
      if (client || f.keep.checked) {
        if (!client) client = app.client.set(f.name.value, f.phone.value);
        saved = app.client.save({
          id: saved, phone: f.phone.value.trim(), lines: app.cart.lines(), total: app.cart.money(app.cart.total()),
          mode: f.mode.value, place: delivered() ? f.place.value.trim() : "", when: wish(), subject: subject, body: body
        });
      }
      app.openMail(subject, body);
      ticket.classList.add("is-ready");
      form.querySelector("[data-order-send]").textContent = "Rouvrir l'e-mail";
      done.hidden = false;
      app.setStatus(form, "Votre e-mail est rédigé. Envoyez-le depuis votre messagerie : la boutique vous confirmera le montant. Rien ne s'ouvre ? Copiez le bon et écrivez à " + app.mailTo + ".", true);
    });

    form.querySelector("[data-order-copy]").addEventListener("click", function () {
      var fail = function () { app.setStatus(form, "La copie n'a pas fonctionné. Appelez-nous et nous noterons votre commande.", false); };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(orderText()).then(function () {
        app.setStatus(form, "Bon de commande copié. Collez-le dans un message à " + app.mailTo + ".", true);
      }, fail);
    });

    done.addEventListener("click", function () {
      if (saved) {
        app.client.sent(saved);
        document.querySelector("[data-order-history]").hidden = false;
      }
      app.cart.empty();
      document.querySelector("[data-order-title]").textContent = "Merci, à bientôt !";
      var text = document.querySelector("[data-order-empty]");
      text.textContent = "La boutique vous répond pour confirmer la disponibilité et le montant.";
      window.scrollTo({ top: 0, behavior: "instant" });
      var title = document.querySelector("[data-order-title]");
      title.tabIndex = -1;
      title.focus();
    });

    syncMode();
    write();
  };
})();
