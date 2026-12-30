/* ==========================================================================
   mes-commandes.js
   Espace client sans serveur : le nom, le téléphone et les commandes restent
   dans ce navigateur. « Se connecter » retrouve les commandes d'un numéro sur
   cet appareil ; ce n'est pas un compte protégé par un mot de passe.
   Le jour où un serveur existe, seul `app.client` est à rebrancher.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  /* Site encore statique : « Se connecter » ouvre la page directement, même sans
     rien saisir. Mettre false pour exiger un nom et un téléphone valides. */
  var OPEN = true;
  var CLIENT = "ilayfody_client_v1", ORDERS = "ilayfody_commandes_v1", MAX = 50;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* stockage indisponible */ }
  }
  function all() { var list = read(ORDERS, []); return Array.isArray(list) ? list : []; }
  /* 037 60…, +261 37 60… : le même numéro. */
  function digits(phone) { return String(phone).replace(/\D/g, "").slice(-9); }
  function edit(id, change) {
    write(ORDERS, all().map(function (o) { if (o.id === id) change(o); return o; }));
  }

  app.client = {
    get: function () { var c = read(CLIENT, null); return c && ((c.name && c.phone) || OPEN) ? c : null; },
    /* Adresse et préférence : celles données, sinon celles de la dernière commande. */
    set: function (name, phone, place, mode) {
      var c = { name: name.trim(), phone: phone.trim(), place: place || "", mode: mode || "" };
      var last = digits(c.phone) && !mode ? all().filter(function (o) { return digits(o.phone) === digits(c.phone); }).pop() : null;
      if (last) { c.place = last.place; c.mode = last.mode; }
      write(CLIENT, c);
      return c;
    },
    /* Un nouveau numéro emporte les commandes de l'ancien. */
    update: function (name, phone, place, mode) {
      var old = this.get();
      if (old && digits(old.phone)) write(ORDERS, all().map(function (o) { if (digits(o.phone) === digits(old.phone)) o.phone = phone.trim(); return o; }));
      return this.set(name, phone, place, mode);
    },
    seed: function () { var c = this.get(); return Number(digits(c ? c.phone : "")) % 2147483645 + 1; },
    erase: function () {
      var gone = this.orders().map(function (o) { return o.id; });
      write(ORDERS, all().filter(function (o) { return gone.indexOf(o.id) < 0; }));
      this.leave();
    },
    leave: function () { try { localStorage.removeItem(CLIENT); } catch (e) { /* rien à effacer */ } },
    orders: function () {
      var c = this.get();
      return c ? all().filter(function (o) { return (OPEN && !digits(c.phone)) || digits(o.phone) === digits(c.phone); }).sort(function (a, b) { return b.at - a.at; }) : [];
    },
    /* Un même bon rouvert puis corrigé remplace sa version précédente. */
    /* Commandes fictives, montrées tant que l'appareil n'en a aucune. */
    examples: function () {
      if (!OPEN || all().length) return [];
      return [
        { days: 3, mode: "Retrait en boutique", items: [["tomate-cerise", 1], ["bananes", 1.5], ["galet-itremo", 0.5]] },
        { days: 12, mode: "Livraison à confirmer", place: "Ivandry", items: [["gelato-coco", 2], ["confiture-fraise", 1]] },
        { days: 26, mode: "Retrait en boutique", items: [["cafe-blend", 2], ["confiture-fraise", 3], ["bananes", 2], ["tomate-cerise", 0.5]] }
      ].map(function (x, i) {
        var sum = 0;
        var lines = x.items.filter(function (item) { return app.catalog[item[0]] && app.catalog[item[0]].price; }).map(function (item) {
          var p = app.catalog[item[0]], unit = p.unit === "pièce" && item[1] > 1 ? "pièces" : p.unit;
          sum += p.price * item[1];
          return { key: item[0], name: p.name, count: item[1], qty: String(item[1]).replace(".", ",") + " " + unit, total: app.cart.money(p.price * item[1]) };
        });
        return { id: "exemple-" + (i + 1), example: true, sent: true, at: Date.now() - x.days * app.hours.DAY, lines: lines, total: app.cart.money(sum), mode: x.mode, place: x.place || "", when: "" };
      });
    },
    save: function (order) {
      var list = all().filter(function (o) { return o.id !== order.id; });
      order.id = order.id || "c" + Date.now().toString(36);
      order.at = Date.now();
      order.sent = false;
      list.push(order);
      write(ORDERS, list.slice(-MAX));
      return order.id;
    },
    sent: function (id) { edit(id, function (o) { o.sent = true; }); },
    remove: function (id) { write(ORDERS, all().filter(function (o) { return o.id !== id; })); }
  };

  /* Connexion et déconnexion, communes à « Mon compte » et « Mes commandes ». */
  app.client.gate = function (page, show) {
    var form = page.querySelector('[data-form="client"]');
    function enter() {
      app.client.set(form.elements.name.value, form.elements.phone.value);
      form.querySelector(".form__status").className = "form__status";
      window.scrollTo({ top: 0, behavior: "instant" });
      show("title");
    }
    if (OPEN) form.addEventListener("submit", function (event) { event.preventDefault(); enter(); });
    else app.initForm(form, enter);
    page.querySelector("[data-orders-leave]").addEventListener("click", function () {
      app.client.leave();
      form.reset();
      window.scrollTo({ top: 0, behavior: "instant" });
      show("title");
    });
    window.addEventListener("storage", function (event) {
      if (event.key === CLIENT || event.key === ORDERS || event.key === null) show(null);
    });
    show(null);
  };

  app.initMesCommandes = function () {
    var page = document.querySelector("[data-orders]");
    if (!page) return;
    var list = page.querySelector("[data-orders-list]");
    var status = document.querySelector("[data-cart-status]"), hours = app.hours, asking = null;

    function el(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    }
    function button(label, className, action) {
      var b = el("button", className, label);
      b.type = "button";
      b.addEventListener("click", action);
      return b;
    }

    function card(o) {
      var item = el("li", "ticket"), paper = el("div", "ticket__paper"), head = el("div", "ticket__head"), title = el("div");
      item.id = o.id;
      var h = el("h2", "", hours.dateText(o.at).replace(/^./, function (c) { return c.toUpperCase(); }));
      h.tabIndex = -1;
      title.appendChild(h);
      title.appendChild(el("p", "ticket__state" + (o.sent ? " is-sent" : ""), o.example ? "Exemple de commande" : o.sent ? "E-mail envoyé" : "E-mail préparé, à envoyer"));
      head.appendChild(title);
      if (o.sent) {
        item.classList.add("is-ready");
        var stamp = el("span", "ticket__stamp"), logo = el("img");
        logo.src = "assets/images/logo-ilay-fody.png";
        logo.alt = "";
        stamp.appendChild(logo);
        head.appendChild(stamp);
      }
      paper.appendChild(head);

      var lines = el("ul", "ticket__lines");
      o.lines.forEach(function (line) {
        var li = el("li"), product = (app.catalog || {})[line.key], photo = el("img");
        // Un produit retiré du site garde sa place, sans photo.
        if (product) photo.src = product.image;
        else photo.hidden = true;
        photo.alt = "";
        li.appendChild(photo);
        [line.name, line.qty, line.total].forEach(function (text) { li.appendChild(el("span", "", text)); });
        lines.appendChild(li);
      });
      paper.appendChild(lines);
      var total = el("p", "ticket__total");
      total.appendChild(el("span", "", "Total estimé"));
      total.appendChild(el("strong", "", o.total));
      paper.appendChild(total);

      var facts = el("dl", "ticket__facts");
      [[o.mode, o.when ? o.when.charAt(0).toUpperCase() + o.when.slice(1) : "Dès que possible"], ["À livrer à", o.place]].forEach(function (fact) {
        if (!fact[1]) return;
        var row = el("div");
        row.appendChild(el("dt", "", fact[0]));
        row.appendChild(el("dd", "", fact[1]));
        facts.appendChild(row);
      });
      paper.appendChild(facts);

      if (o.sent) {
        paper.appendChild(button("Commander à nouveau", "btn btn--primary", function () {
          var gone = app.cart.add(o.lines);
          if (!gone.length) { window.location.href = "commande.html"; return; }
          note.textContent = gone.length === o.lines.length ? "Ces produits ne se commandent plus en ligne. Appelez-nous." : "Ajouté au panier, sauf : " + gone.join(", ") + ".";
          note.hidden = false;
        }));
      } else {
        paper.appendChild(button("Rouvrir l'e-mail", "btn btn--primary", function () { app.openMail(o.subject, o.body); }));
        paper.appendChild(button("Je l'ai envoyé", "btn btn--outline", function () { app.client.sent(o.id); show(o.id); }));
      }
      var note = el("p", "form__note");
      note.setAttribute("role", "status");
      note.hidden = true;
      paper.appendChild(note);
      var other = el("p", "ticket__other");
      if (asking === o.id) {
        other.appendChild(button("Oui, supprimer", "is-danger", function () {
          app.client.remove(o.id);
          asking = null;
          show("title");
          status.textContent = "Commande retirée de la liste.";
        }));
        other.appendChild(button("Garder", "", function () { asking = null; show(o.id); }));
      } else {
        other.appendChild(button("Retirer de la liste", "", function () {
          asking = o.id;
          show(null);
          document.getElementById(o.id).querySelector(".is-danger").focus();
        }));
      }
      if (!o.example) paper.appendChild(other);
      item.appendChild(paper);
      return item;
    }

    function show(focus) {
      var client = app.client.get(), orders = app.client.orders();
      if (client && !orders.length) orders = app.client.examples();
      page.querySelector("[data-orders-out]").hidden = !!client;
      page.querySelector("[data-orders-in]").hidden = !client;
      if (client) {
        page.querySelector("[data-orders-hello]").textContent = client.name ? "Bonjour " + client.name + "." : "Mes commandes";
        page.querySelector("[data-orders-phone]").textContent = client.phone;
        page.querySelector("[data-orders-with]").hidden = !client.phone;
        page.querySelector("[data-orders-none]").hidden = orders.length > 0;
        page.querySelector("[data-orders-info]").hidden = !orders.length;
      }
      list.textContent = "";
      orders.forEach(function (o) { list.appendChild(card(o)); });
      var target = focus === "title" ? page.querySelector(client ? "[data-orders-hello]" : "[data-orders-title]") : focus && document.getElementById(focus) && document.getElementById(focus).querySelector("h2");
      if (target) target.focus();
    }

    app.client.gate(page, show);
  };
})();
