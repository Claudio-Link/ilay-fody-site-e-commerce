/* ==========================================================================
   encaissement.js
   Les dialogues d'argent de la caisse : client, retrait ou livraison,
   règlement (simple, mixte, différé), consignes rendues, suivi et Z.
   Les règles sont dans store.js ; ici, seulement la saisie.
   ========================================================================== */
(function () {
  "use strict";

  var app = window.IlayFody, store = app.store, ui = app.ui;
  var h = ui.h, icon = ui.icon, money = ui.money;
  var NOTES = [20000, 10000, 5000, 2000, 1000, 500, 200, 100];
  var MOBILE = ["MVOLA", "ORANGE_MONEY", "AIRTEL_MONEY"];

  function fold(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function text(props) { return h("input.field__input", Object.assign({ type: "text", autocomplete: "off" }, props)); }
  function segmented(label, list, value, run) {
    return h("div.segmented", { role: "group", "aria-label": label }, list.map(function (x) {
      return h("button", { "aria-pressed": String(x[0] === value), on: { click: function () { run(x[0]); } } }, x[1]);
    }));
  }
  function formatAmount(input) {
    var d = input.value.replace(/\D/g, "").slice(0, 9);
    input.value = d && Number(d).toLocaleString("fr-FR");
  }

  /* Client -------------------------------------------------------------------- */
  function pickClient(done) {
    var search = h("input", { type: "search", placeholder: "Nom ou téléphone", autocomplete: "off", "data-first": true, "aria-label": "Chercher un client" });
    var list = h("div"), create = h("div");
    ui.dialog("Client", {}, function (close) {
      function choose(id) { close(); done(id); }
      function draw() {
        var db = store.read(), q = fold(search.value).trim(), num = search.value.replace(/\D/g, "");
        var found = db.clients.filter(function (c) { return !q || fold(c.name).indexOf(q) >= 0 || (num.length > 2 && c.phone.replace(/\D/g, "").indexOf(num) >= 0); });
        ui.render(list, found.length ? h("ul.waiting", null, found.slice(-12).reverse().map(function (c) {
          var owed = store.debt(db, c.id);
          return h("li", null, h("button", { on: { click: function () { choose(c.id); } } }, h("span", null, h("strong", null, c.name), c.phone || "Sans téléphone"),
            h("b", null, c.credit > 0 && h("em.good", null, "Crédit " + money(c.credit)), owed > 0 && h("em.warn", null, "Doit " + money(owed)))));
        })) : h("p", null, db.clients.length ? "Aucun client à ce nom." : "Aucun client enregistré pour l'instant."));
      }
      function form() {
        var raw = search.value.trim(), isPhone = /^[+\d\s.-]{6,}$/.test(raw);
        ui.render(create, clientForm({ name: isPhone ? "" : raw, phone: isPhone ? raw : "" }, "Enregistrer et choisir", choose));
        create.querySelector("input").focus();
      }
      search.addEventListener("input", function () { ui.render(create, addButton()); draw(); });
      function addButton() { return h("button.btn.btn--outline", { on: { click: form } }, icon("plus"), "Nouveau client"); }
      ui.render(create, addButton());
      draw();
      return h("div.sheet__body", null, h("label.ops-search", null, icon("search"), search), list, create);
    });
  }

  function clientForm(c, label, done) {
    var name = text({ required: true, maxlength: 60, value: c.name || "" }), phone = text({ type: "tel", inputmode: "tel", maxlength: 24, value: c.phone || "" }), address = text({ maxlength: 100, value: c.address || "" });
    return h("form.stack", { novalidate: true, on: { submit: function (e) {
      e.preventDefault();
      if (!name.value.trim()) { ui.toast("Indiquez un nom.", true); return name.focus(); }
      var id;
      if (ui.attempt(function () { id = store.saveClient({ name: name.value.trim(), phone: phone.value.trim(), address: address.value.trim() }, c.id); })) done(id);
    } } }, ui.field("Nom", name), ui.field("Téléphone", phone), ui.field("Adresse ou quartier (facultatif)", address),
      h("button.btn.btn--primary", { type: "submit" }, label));
  }

  /* Retrait ou livraison ---------------------------------------------------------- */
  function handover(ticket, mode, done) {
    var db = store.read(), client = store.find(db.clients, ticket.client), deliver = mode === "TO_DELIVER";
    var today = store.dayKey(Date.now()), start = store.addDays(today, -((store.weekday(today) + 6) % 7));
    var day = ticket.mode === mode && ticket.day && !store.dayBlocked(db, mode, ticket.day) ? ticket.day : null, slot = ticket.slot;
    for (var i = 0; !day && i < 28; i++) if (!store.dayBlocked(db, mode, store.addDays(today, i))) day = store.addDays(today, i);
    var address = text({ maxlength: 120, value: ticket.address || (client && client.address) || "", list: "places" });
    var fee = text({ inputmode: "numeric", value: (ticket.fee || 0).toLocaleString("fr-FR") });
    var cal = h("div.cal"), why = h("p", { "aria-live": "polite" }), slots = h("div.quick.quick--wrap", { role: "group", "aria-label": "Créneau" });
    fee.addEventListener("input", function () { formatAmount(fee); });

    function draw() {
      ui.render(cal, ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(function (d) { return h("span", { "aria-hidden": "true" }, d); }),
        Array.from({ length: 28 }, function (_, k) {
          var d = store.addDays(start, k), no = store.dayBlocked(db, mode, d);
          return h("button" + (no ? ".is-blocked" : ""), {
            "aria-pressed": String(d === day), "aria-disabled": String(!!no), "aria-label": ui.dayDate(d, { weekday: "long", day: "numeric", month: "long" }) + (no ? ", " + no : ""),
            on: { click: function () { if (no) { why.textContent = ui.dayDate(d, { weekday: "long", day: "numeric" }) + " : " + no + "."; return; } day = d; draw(); } }
          }, Number(d.slice(8)));
        }));
      var free = day ? store.slotsFor(db, mode, day) : [];
      if (free.indexOf(slot) < 0) slot = free[0] || "";
      why.textContent = day ? "Le " + ui.dayDate(day, { weekday: "long", day: "numeric", month: "long" }) : "Aucune date libre dans les quatre semaines.";
      ui.render(slots, free.map(function (x) { return h("button", { "aria-pressed": String(x === slot), on: { click: function () { slot = x; draw(); } } }, x); }));
    }
    draw();
    ui.dialog(deliver ? "Livraison" : "Retrait en boutique", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        if (!day || !slot) return ui.toast("Choisissez une date et un créneau.", true);
        if (deliver && !address.value.trim()) { ui.toast("Indiquez l'adresse de livraison.", true); return address.focus(); }
        close();
        done({ mode: mode, day: day, slot: slot, address: deliver ? address.value.trim() : "", fee: deliver ? ui.parse(fee.value) || 0 : 0 });
      } } }, cal, why, slots,
        deliver && [ui.field("Adresse ou quartier", address), h("datalist", { id: "places" }, ["Analakely", "Ivandry", "Ankorondrano", "Ambatobe", "Mahamasina"].map(function (p) { return h("option", { value: p }); })),
          ui.field("Frais de livraison, en ariary", fee), h("div.quick", null, [0, 3000, 5000, 8000].map(function (v) { return h("button", { on: { click: function () { fee.value = v.toLocaleString("fr-FR"); } } }, money(v)); }))],
        h("div.sheet__actions", null, h("button.btn.btn--primary.btn--lg", { type: "submit" }, "Valider")));
    });
  }

  /* Règlement ---------------------------------------------------------------------- */
  function split(amount) {
    var out = [];
    NOTES.forEach(function (n) { var k = Math.floor(amount / n); if (k) out.push([k, n]); amount -= k * n; });
    return { notes: out, coins: amount };
  }
  function changeView(amount) {
    var c = split(amount);
    return h("ul.change", { "aria-label": "Billets à rendre" }, c.notes.map(function (n) {
      return h("li", null, h("b", null, n[0] + " ×"), h("span.note.note--" + n[1], null, n[1].toLocaleString("fr-FR")));
    }), c.coins > 0 && h("li", null, h("span.note.note--coin", null, money(c.coins) + " en pièces")));
  }

  /* o : { title, due, client, lines, later (vente sans règlement permise), run(liste, surplus) → vente, done(vente) } */
  function pay(o) {
    var client = store.find(store.read().clients, o.client), method = "CASH", added = [], surplus = "change", sold = null, busy = false;
    var amount = h("input.big-input", { type: "text", inputmode: "numeric", autocomplete: "off", placeholder: "0", "data-first": true });
    var phone = text({ type: "tel", inputmode: "tel", maxlength: 24 }), ref = text({ maxlength: 40 });
    var methods = h("div.methods.methods--many", { role: "group", "aria-label": "Moyen de paiement" });
    var panel = h("div.pay__panel"), result = h("div.pay__result", { "aria-live": "polite" }), side = h("div.pay__due");
    var ok = h("button.btn.btn--primary.btn--lg", { type: "submit" }), add = h("button.btn.btn--outline", { on: { click: addLine } }, icon("plus"), "Ajouter un autre moyen");
    var later = h("button.text-btn", { on: { click: function () { finish([]); } } }, "Enregistrer sans encaisser");

    function addedSum() { return added.reduce(function (s, p) { return s + p.amount; }, 0); }
    function typed() { return Math.round(ui.parse(amount.value) || 0); }
    function left() { return o.due - addedSum(); }
    function creditMax() { return Math.max(0, Math.min(client ? client.credit : 0, left())); }
    function creditUsed() { return added.some(function (p) { return p.method === "CREDIT"; }); }
    function current() {
      var extra = MOBILE.indexOf(method) >= 0 ? [phone.value.trim(), ref.value.trim()] : method === "CASH" || method === "CREDIT" ? [] : [ref.value.trim()];
      return typed() > 0 ? [{ method: method, amount: typed(), ref: extra.filter(Boolean).join(" ") }] : [];
    }
    function tooMuchCredit() { return method === "CREDIT" && typed() > creditMax(); }

    function show() {
      var rest = left() - typed(), any = added.length || typed() > 0;
      ui.render(side, h("ul.pay__recap", null, o.lines.map(function (l) { return h("li", null, h("span", null, l.name), ui.qty(l.qty, l.unit)); })),
        added.length > 0 && h("ul.pay__added", { "aria-label": "Règlements ajoutés" }, added.map(function (p, i) {
          return h("li", null, h("span", null, ui.PAY[p.method], h("b", null, money(p.amount))), h("button", { "aria-label": "Retirer " + ui.PAY[p.method], on: { click: function () { added.splice(i, 1); pick(method); } } }, icon("x")));
        })),
        h("span", null, "À payer"), h("strong", null, money(o.due)), added.length > 0 && h("span", null, "Reste " + money(Math.max(0, left()))));
      ok.disabled = busy || tooMuchCredit() || (!any && o.due > 0);
      ok.textContent = o.due === 0 ? "Valider la vente" : rest > 0 && any ? "Valider, reste " + money(rest) : "Valider la vente";
      add.hidden = !(typed() > 0 && rest > 0) || tooMuchCredit();
      later.hidden = !o.later || !!any || o.due === 0;
      ui.render(result, tooMuchCredit() ? h("p", null, "Le crédit utilisable est de ", h("strong", null, money(creditMax()))) :
        !any ? h("p", null, o.due === 0 ? "Rien à encaisser." : method === "CASH" ? "Touchez les billets reçus." : "Saisissez le montant reçu.") :
        rest > 0 ? h("p", null, "Reste à payer ", h("strong", null, money(rest))) :
        rest === 0 ? h("p", null, h("strong", null, "Compte juste")) :
        [segmented("Trop-perçu", [["change", "Rendre " + money(-rest)], ["credit", "Garder en crédit"]], surplus, function (v) { surplus = v; show(); }), surplus === "change" && changeView(-rest)]);
    }
    function pick(id) {
      if (id === "CREDIT" && creditUsed()) id = "CASH";
      method = id;
      amount.value = id === "CASH" || left() <= 0 ? "" : (id === "CREDIT" ? creditMax() : left()).toLocaleString("fr-FR");
      amount.setAttribute("aria-label", "Montant en " + ui.PAY[id]);
      ref.value = "";
      if (MOBILE.indexOf(id) >= 0) phone.value = client ? client.phone : "";
      ui.render(methods, Object.keys(ui.PAY).map(function (k) {
        var off = k === "CREDIT" && (creditUsed() || !client || client.credit <= 0);
        return h("button", { "aria-pressed": String(k === id), disabled: off, on: { click: function () { pick(k); } } }, ui.PAY[k], k === "CREDIT" && h("small", null, client ? money(client.credit) : ""));
      }));
      ui.render(panel, h("div.big-row", null, amount, h("span.big-unit", null, "Ar reçus")),
        id === "CASH" && h("div.notes", null, NOTES.map(function (n) {
          return h("button.note.note--" + n, { "aria-label": "Ajouter un billet de " + n + " ariary", on: { click: function () { amount.value = (typed() + n).toLocaleString("fr-FR"); show(); } } }, n.toLocaleString("fr-FR"));
        })),
        h("div.quick", null, h("button", { on: { click: function () { amount.value = (id === "CREDIT" ? creditMax() : Math.max(0, left())).toLocaleString("fr-FR"); show(); } } }, "Solde restant"),
          h("button", { on: { click: function () { amount.value = ""; show(); amount.focus(); } } }, "Effacer")),
        MOBILE.indexOf(id) >= 0 && h("div.pair", null, ui.field("Téléphone", phone), ui.field("Référence du SMS", ref)),
        ["CHEQUE", "VIREMENT", "OTHER"].indexOf(id) >= 0 && ui.field("Référence ou précision", ref));
      show();
    }
    function addLine() {
      added = added.concat(current());
      pick("CASH");
      amount.focus();
    }
    function finish(list) {
      if (busy) return;
      busy = true;
      ui.attempt(function () { sold = o.run(list, surplus); });
      busy = false;
      if (sold) box.close(); else show();
    }
    amount.addEventListener("input", function () { formatAmount(amount); show(); });

    var box = ui.dialog(o.title || "Encaisser", { wide: true, onClose: function () { if (sold) finished(sold, o.done); } }, function () {
      pick("CASH");
      return h("form.pay", { novalidate: true, on: { submit: function (e) {
        e.preventDefault();
        if (!ok.disabled) finish(added.concat(current()));
      } } }, side, h("div.pay__main", null, methods, panel, result, h("div.sheet__actions", null, add, ok), later));
    });
  }

  function finished(sale, done) {
    var last = Math.max.apply(null, sale.payments.map(function (p) { return p.at; }).concat(0));
    var back = -sale.payments.reduce(function (s, p) { return s + (p.back && p.at >= last - 50 ? p.amount : 0); }, 0), left = store.due(sale);
    var win = h("div.done__window"), day = store.dayKey(sale.at);
    ui.dialog("Vente n° " + sale.n, { wide: true, onClose: done }, function (close) {
      return h("div.done", null, win, h("div.done__text", null,
        h("p.done__title", null, back > 0 ? "Rendez " + money(back) : left > 0 ? "Reste " + money(left) : "C'est réglé."),
        back > 0 && changeView(back),
        sale.surplus > 0 && h("p", null, money(sale.surplus) + " gardés en crédit pour " + sale.clientName + "."),
        h("p", null, left > 0 ? "À retrouver dans le suivi, au nom de " + sale.clientName + "." : sale.status === "PENDING" ? "À préparer pour le " + ui.dayDate(sale.day, { weekday: "long", day: "numeric", month: "long" }) + ", " + sale.slot.toLowerCase() + "."
          : "Un morceau de plus au vitrail du jour, couleur " + store.rayon(store.mainRayon(sale)).name.toLowerCase() + "."),
        h("div.sheet__actions", null, h("button.btn.btn--outline", { on: { click: function () { ui.printSale(sale); } } }, icon("printer"), "Imprimer le ticket"),
          h("button.btn.btn--primary", { "data-first": true, on: { click: close } }, "Client suivant"))));
    });
    ui.dayWindow(win, store.salesOn(store.read(), day), day, { fresh: sale.id });
  }

  function settle(sale, done) {
    pay({
      title: "Encaisser la vente n° " + sale.n, due: store.due(sale), client: sale.client, lines: sale.lines,
      run: function (list, surplus) { return store.settle(sale.id, list, surplus); }, done: done
    });
  }

  /* Consignes rendues : jamais plus que ce que le client doit, à la valeur d'achat. */
  function returns(clientId) {
    if (!clientId) return pickClient(returns);
    var db = store.read(), client = store.find(db.clients, clientId), list = store.bottles(db, clientId).filter(function (b) { return b.max > 0; });
    var counts = {}, total = h("strong"), rows = h("ul.bottles"), action = "CREDITER", choice = h("div");
    var ok = h("button.btn.btn--primary.btn--lg", { type: "submit" }, "Valider le retour");
    function draw() {
      var sum = list.reduce(function (s, b) { return s + (counts[b.key] || 0) * b.deposit; }, 0);
      total.textContent = money(sum);
      ok.disabled = !sum;
      ui.render(choice, segmented("Que faire du montant", [["CREDITER", "Créditer le client"], ["REMBOURSER", "Rembourser en caisse"]], action, function (v) { action = v; draw(); }));
      ui.render(rows, list.map(function (b) {
        var n = counts[b.key] || 0;
        function set(v) { counts[b.key] = Math.max(0, Math.min(b.max, v)); draw(); }
        return h("li.bottle", null, h("span", null, h("strong", null, b.name), money(b.deposit) + " l'unité, " + b.max + " à rendre"),
          h("div.qty__stepper", null, h("button.qty__btn", { "aria-label": "Un de moins", on: { click: function () { set(n - 1); } } }, icon("minus")), h("span.qty__value", null, n), h("button.qty__btn", { "aria-label": "Un de plus : " + b.name, on: { click: function () { set(n + 1); } } }, icon("plus"))),
          h("button.text-btn", { on: { click: function () { set(b.max); } } }, "Tout"));
      }));
    }
    draw();
    ui.dialog("Consignes de " + client.name, {}, function (close) {
      var other = h("button.text-btn", { on: { click: function () { close(); pickClient(returns); } } }, "Changer de client");
      if (!list.length) return h("div.sheet__body", null, h("p", null, "Aucun contenant consigné à rendre pour ce client."), other);
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var back;
        if (!ui.attempt(function () { back = store.returnBottles(clientId, list.map(function (b) { return { key: b.key, qty: counts[b.key] || 0 }; }), action); })) return;
        close();
        ui.toast(action === "CREDITER" ? money(back.total) + " ajoutés au crédit de " + client.name + "." : "Rendez " + money(back.total) + " à " + client.name + ".");
      } } }, rows, h("p.closing__total", null, "Montant ", total), choice, h("div.sheet__actions", null, ok), other);
    });
  }

  /* Suivi et Z -------------------------------------------------------------------------- */
  function follow() {
    var tab = "sales", day = store.dayKey(Date.now()), filter = "", host = h("div.sheet__body");
    function again() { if (host.isConnected) draw(); }
    function card(s, db) {
      var left = store.due(s);
      return h("li.sale-row", null, h("div", null, h("strong", null, "n° " + s.n + ", " + (s.clientName || "Sans client")), h("b", null, money(s.total))),
        h("p", null, store.MODES[s.mode] + (s.day ? ", " + ui.dayDate(s.day, { weekday: "short", day: "numeric", month: "short" }) + " " + s.slot.toLowerCase() : ", " + ui.time(s.at)) + (s.address ? ", " + s.address : "")),
        h("p", null, ui.payLabel(s) + (s.prints ? ", ticket imprimé" + (s.prints > 1 ? " " + s.prints + " fois" : "") : ", ticket non imprimé"), left > 0 ? h("em.warn", null, " Reste " + money(left)) : h("em.good", null, " Soldé")),
        h("div.row", null,
          left > 0 && h("button.btn.btn--primary.btn--sm", { on: { click: function () { settle(s, again); } } }, "Encaisser le reste"),
          s.status === "PENDING" && h("button.btn.btn--outline.btn--sm", { on: { click: function () { if (ui.attempt(function () { store.handOver(s.id); })) draw(); } } }, s.mode === "TO_DELIVER" ? "Livrée" : "Remise au client"),
          h("button.text-btn", { on: { click: function () { ui.printSale(s); draw(); } } }, "Imprimer")));
    }
    function draw() {
      var db = store.read(), good = db.sales.filter(function (s) { return !s.void; });
      var date = h("input.field__input", { type: "date", value: day, "aria-label": "Jour" });
      date.addEventListener("change", function () { if (date.value) { day = date.value; draw(); } });
      var shop = good.filter(function (s) { return s.mode !== "TO_DELIVER" && store.dayKey(s.at) === day; });
      ui.render(host, segmented("Vue", [["sales", "Magasin"], ["deliveries", "Livraisons"], ["z", "Z du jour"]], tab, function (v) { tab = v; draw(); }),
        tab !== "deliveries" && date,
        tab === "sales" ? salesView(shop, good, db) : tab === "deliveries" ? deliveries(good, db) : zView(shop));
    }
    function list(items, db, empty) { return items.length ? h("ul", null, items.slice(0, 60).map(function (s) { return card(s, db); })) : h("p", null, empty); }
    function salesView(shop, good, db) {
      var open = good.filter(function (s) { return s.mode !== "TO_DELIVER" && store.due(s) > 0; });
      var shown = filter === "due" ? open : shop.filter(function (s) { return !filter || s.mode === filter; });
      return [h("div.quick.quick--wrap", null, [["", "Tout"], ["IN_STORE", "Achats"], ["TO_PICKUP", "Retraits"], ["due", "À encaisser, tous les jours (" + open.length + ")"]].map(function (f) {
        return h("button", { "aria-pressed": String(filter === f[0]), on: { click: function () { filter = f[0]; draw(); } } }, f[1]);
      })), list(shown.slice().reverse(), db, "Aucune vente ici.")];
    }
    function deliveries(good, db) {
      var todo = good.filter(function (s) { return s.mode === "TO_DELIVER" && (s.status === "PENDING" || store.due(s) > 0); }).sort(function (a, b) { return a.day < b.day ? -1 : 1; });
      return [h("p", null, "Les livraisons ne comptent pas dans le Z du magasin."), list(todo, db, "Aucune livraison en cours.")];
    }
    function zView(shop) {
      var by = {}, cats = {}, sum = { total: 0, paid: 0, due: 0, printed: 0, surplus: 0, extra: 0 };
      shop.forEach(function (s) {
        sum.total += s.total; sum.paid += store.paid(s); sum.due += store.due(s); sum.surplus += s.surplus; sum.printed += s.prints ? 1 : 0; sum.extra += s.deposit;
        s.payments.forEach(function (p) { by[p.method] = (by[p.method] || 0) + p.amount; });
        s.lines.forEach(function (l) { cats[l.rayon] = (cats[l.rayon] || 0) + l.total * (s.gross ? (s.gross - s.off) / s.gross : 1); });
      });
      function facts(list) { return h("dl.facts", null, list.map(function (f) { return h("div", null, h("dt", null, f[0]), h("dd", null, f[1])); })); }
      return [h("p", null, "Achats magasin et retraits enregistrés ce jour-là, sans les livraisons."),
        facts([["Ventes", shop.length], ["Total", money(sum.total)], ["Encaissé", money(sum.paid)], ["Reste à encaisser", money(sum.due)], ["Tickets imprimés", sum.printed + " sur " + shop.length]]),
        sum.paid > 0 && [h("h3", null, "Par moyen de paiement"), facts(ui.byRows({ by: by }).concat(sum.surplus ? [["Trop-perçu gardé en crédit", -sum.surplus]] : []).map(function (x) { return [x[0], (x[1] < 0 ? "− " : "") + money(Math.abs(x[1]))]; }))],
        shop.length > 0 && [h("h3", null, "Par rayon, remises déduites"), facts(Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).map(function (k) { return [store.rayon(k).name, money(cats[k])]; }).concat(sum.extra ? [["Consignes", money(sum.extra)]] : []))]];
    }
    draw();
    ui.dialog("Suivi et Z de caisse", { wide: true }, function () { return host; });
  }

  app.desk = { NOTES: NOTES, pickClient: pickClient, clientForm: clientForm, handover: handover, pay: pay, returns: returns, follow: follow };
})();
