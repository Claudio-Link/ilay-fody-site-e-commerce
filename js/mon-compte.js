/* ==========================================================================
   mon-compte.js
   Page Mon compte : le vitrail du client, ses coordonnées, sa dernière
   commande et ses habitudes. Données : app.client (js/mes-commandes.js).
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var LEAD = "#0b2417", PALE = ["#ffffff", "#fbfaf5", "#f3f6ef", "#eef3e9"], PALE_LEAD = "#d3dccd";

  app.initMonCompte = function () {
    var page = document.querySelector("[data-account]");
    if (!page) return;
    var form = page.querySelector('[data-form="profile"]'), f = form.elements;
    var canvas = page.querySelector("[data-rosace]"), calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    var colors = {}, glass = [], laid = 0, frame = 0;
    Array.prototype.forEach.call(page.querySelectorAll("[data-rayon]"), function (el) { colors[el.dataset.rayon] = el.dataset.color; });

    function $(name) { return page.querySelector("[data-account-" + name + "]"); }
    function el(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    }

    /* Vitrail : une rosace dessinée d'après le numéro du client. Chaque produit
       commandé y pose un verre à la couleur de son rayon, du centre vers le bord. */
    var cells = [], rim = [], size = 0, width = 0;
    function plan() {
      width = canvas.clientWidth;
      if (!width) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), mid = width / 2;
      canvas.width = canvas.height = Math.round(width * dpr);
      canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
      size = width / 8.5;
      var all = app.mosaic(width, width, size, app.client.seed()).filter(function (c) { return c.poly.length > 2; });
      function inside(c) { return Math.hypot(c.x - mid, c.y - mid) < mid - size * 0.1; }
      // Le bord : des éclats coupés par le cercle, colorés seulement quand tout est posé.
      rim = all.filter(function (c) { return !inside(c); });
      cells = all.filter(inside).sort(function (a, b) {
        return Math.hypot(a.x - mid, a.y - mid) + a.r * size - Math.hypot(b.x - mid, b.y - mid) - b.r * size;
      });
    }
    function paint(ctx, c, fill, lead, scale) {
      ctx.beginPath();
      c.poly.forEach(function (v, i) {
        ctx[i ? "lineTo" : "moveTo"](c.x + (v.x - c.x) * scale, c.y + (v.y - c.y) * scale);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (lead === LEAD) {
        var g = ctx.createLinearGradient(c.x - size * 0.6, c.y - size * 0.6, c.x + size * 0.5, c.y + size * 0.6);
        g.addColorStop(0, "rgba(255,255,255," + (0.2 + c.r * 0.25) + ")");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.strokeStyle = lead;
      ctx.lineWidth = Math.max(2, size * 0.05);
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    function draw(progress) {
      if (!width) return;
      var ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, width, width);
      var full = cells.length && glass.length >= cells.length && progress >= cells.length;
      rim.forEach(function (c, i) { paint(ctx, c, full ? glass[i % glass.length] : PALE[i % PALE.length], full ? LEAD : PALE_LEAD, 1); });
      cells.forEach(function (c, i) { paint(ctx, c, PALE[i % PALE.length], PALE_LEAD, 1); });
      cells.slice(0, glass.length).forEach(function (c, i) {
        var t = Math.max(0, Math.min(1, progress - i));
        if (t) paint(ctx, c, glass[i], LEAD, 1 - Math.pow(1 - t, 3));
      });
    }
    function lay() {
      window.cancelAnimationFrame(frame);
      plan();
      // La pose ne se joue qu'une fois, puis à chaque nouveau verre.
      if (calm.matches || laid === glass.length) { laid = glass.length; draw(Infinity); return; }
      var begin = 0, total = glass.length, pace = Math.min(110, 1600 / total);
      laid = total;
      frame = window.requestAnimationFrame(function step(now) {
        if (!begin) begin = now + 250;
        var progress = (now - begin) / pace;
        draw(progress);
        if (progress < total) frame = window.requestAnimationFrame(step);
      });
    }

    function count(n, one, many) { return n + " " + (n > 1 ? many : one); }

    function lastOrder(o) {
      var box = $("last");
      box.textContent = "";
      var head = el("div", "ticket__head"), title = el("div");
      title.appendChild(el("h3", "", app.hours.dateText(o.at).replace(/^./, function (c) { return c.toUpperCase(); })));
      title.appendChild(el("p", "ticket__state" + (o.sent ? " is-sent" : ""), o.example ? "Exemple de commande" : o.sent ? "E-mail envoyé" : "E-mail préparé, à envoyer"));
      head.appendChild(title);
      box.appendChild(head);
      var photos = el("div", "account__photos");
      o.lines.forEach(function (line) {
        var p = app.catalog[line.key];
        if (!p || photos.children.length === 4) return;
        var img = el("img");
        img.src = p.image;
        img.alt = line.name;
        photos.appendChild(img);
      });
      box.appendChild(photos);
      var total = el("p", "ticket__total");
      total.appendChild(el("span", "", count(o.lines.length, "produit", "produits")));
      total.appendChild(el("strong", "", o.total));
      box.appendChild(total);
      var action = el(o.sent ? "button" : "a", "btn btn--primary", o.sent ? "Commander à nouveau" : "Terminer l'envoi");
      if (o.sent) {
        action.type = "button";
        action.addEventListener("click", function () {
          var gone = app.cart.add(o.lines);
          if (!gone.length) { window.location.href = "commande.html"; return; }
          note.textContent = gone.length === o.lines.length ? "Ces produits ne se commandent plus en ligne. Appelez-nous." : "Ajouté au panier, sauf : " + gone.join(", ") + ".";
          note.hidden = false;
        });
      } else action.href = "mes-commandes.html#" + o.id;
      box.appendChild(action);
      var note = el("p", "form__note");
      note.setAttribute("role", "status");
      note.hidden = true;
      box.appendChild(note);
    }

    function favourites(orders) {
      var times = {}, box = $("usual");
      orders.forEach(function (o) { o.lines.forEach(function (l) { times[l.key] = (times[l.key] || 0) + 1; }); });
      var keys = Object.keys(times).filter(function (k) { return app.catalog[k] && app.catalog[k].price; })
        .sort(function (a, b) { return times[b] - times[a]; }).slice(0, 4);
      box.parentNode.hidden = !keys.length;
      box.textContent = "";
      keys.forEach(function (key) {
        var p = app.catalog[key], item = el("li"), button = el("button", "more__item"), photo = el("span", "more__photo"), img = el("img");
        button.type = "button";
        button.setAttribute("data-line-add", key);
        button.setAttribute("data-cart-open", "");
        button.setAttribute("aria-label", "Ajouter " + p.name + " au panier");
        img.src = p.image;
        img.alt = "";
        photo.appendChild(img);
        photo.insertAdjacentHTML("beforeend", '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-plus"></use></svg>');
        button.appendChild(photo);
        button.appendChild(el("span", "more__name", p.name));
        button.appendChild(el("span", "more__price", "Commandé " + times[key] + " fois"));
        item.appendChild(button);
        box.appendChild(item);
      });
    }

    function show(focus) {
      var client = app.client.get(), orders = app.client.orders(), example = false;
      page.querySelector("[data-orders-out]").hidden = !!client;
      page.querySelector("[data-orders-in]").hidden = !client;
      if (!client) laid = 0;
      else {
        if (!orders.length) { orders = app.client.examples(); example = orders.length > 0; }
        $("hello").textContent = client.name ? "Bonjour " + client.name + "." : "Bonjour.";
        f.name.value = client.name;
        f.phone.value = client.phone;
        f.place.value = client.place || "";
        f.mode.value = client.mode || "Retrait en boutique";

        glass = [];
        orders.slice().reverse().forEach(function (o) {
          o.lines.forEach(function (l) { glass.push(colors[(app.catalog[l.key] || {}).rayon] || "#efa34a"); });
        });
        $("count").textContent = !glass.length ? "Il attend votre première commande." :
          (example ? "Exemple : " : "") + count(glass.length, "verre posé", "verres posés") + " en " + count(orders.length, "commande", "commandes") + ".";
        lay();
        if (cells.length && glass.length >= cells.length) $("count").textContent = "Votre vitrail est complet : " + count(orders.length, "commande", "commandes") + ".";
        canvas.setAttribute("aria-label", "Votre vitrail. " + $("count").textContent);
        $("last-block").hidden = !orders.length;
        $("first").hidden = orders.length > 0;
        if (orders.length) lastOrder(orders[0]);
        favourites(orders);
      }
      ask(false);
      if (focus) page.querySelector(client ? "[data-account-hello]" : "[data-orders-title]").focus();
    }

    /* Effacement, à confirmer ------------------------------------------------- */
    function ask(open) {
      $("erase").hidden = open;
      $("sure").hidden = !open;
    }
    $("erase").addEventListener("click", function () { ask(true); $("yes").focus(); });
    $("no").addEventListener("click", function () { ask(false); $("erase").focus(); });
    $("yes").addEventListener("click", function () {
      app.client.erase();
      page.querySelector('[data-form="client"]').reset();
      window.scrollTo({ top: 0, behavior: "instant" });
      show("title");
    });

    app.initForm(form, function () {
      app.client.update(f.name.value, f.phone.value, f.place.value.trim(), f.mode.value);
      show(null);
      app.setStatus(form, "C'est enregistré. Votre prochaine commande sera déjà remplie.", true);
    });
    form.addEventListener("input", function () { form.querySelector(".form__status").className = "form__status"; });

    app.client.gate(page, show);
    if ("ResizeObserver" in window) new ResizeObserver(function () {
      if (canvas.clientWidth && canvas.clientWidth !== width) { plan(); draw(Infinity); }
    }).observe(canvas);
  };
})();
