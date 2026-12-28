/* ==========================================================================
   caisse.js
   L'étal (chaque produit est un carreau du vitrail), le ticket, l'encaissement
   et la clôture.
   ========================================================================== */
(function () {
  "use strict";

  var app = window.IlayFody, store = app.store, ui = app.ui, desk = app.desk;
  var $ = ui.$, h = ui.h, icon = ui.icon, money = ui.money;
  var NOTES = desk.NOTES;
  var DRAFT = "ilayfody_ops_ticket" + (store.isDemo() ? "_demo" : "");

  var rayon = "", search = "", stock = "";
  var ticket = restore();

  function blank() { return { lines: [], pct: 0, order: null, label: "", client: null, mode: "IN_STORE", day: null, slot: "", address: "", fee: 0, note: "" }; }
  function restore() {
    try {
      var t = JSON.parse(localStorage.getItem(DRAFT));
      if (t && Array.isArray(t.lines)) return Object.assign(blank(), t);
    } catch (e) { /* brouillon illisible : ticket neuf */ }
    return blank();
  }
  function keep() {
    try { localStorage.setItem(DRAFT, JSON.stringify(ticket)); } catch (e) { /* le ticket reste en mémoire */ }
  }
  function sum() { return store.totals(ticket); }

  /* Ticket -------------------------------------------------------------------- */
  /* Refuse de dépasser un stock suivi. skip : ligne en cours de modification. */
  function enough(id, qty, skip) {
    var p = id && store.products().filter(function (x) { return x.id === id; })[0];
    if (!p || p.stock === null) return true;
    var taken = ticket.lines.reduce(function (s, l, i) { return s + (l.p === id && i !== skip ? l.qty : 0); }, 0);
    if (Math.round((taken + qty) * 1000) <= Math.round(p.stock * 1000)) return true;
    ui.toast("Stock maximum atteint pour " + p.name + " : " + ui.qty(p.stock, p.unit) + ".", true);
    return false;
  }

  function put(p, qty, total, at) {
    if (!enough(p.id, qty, at)) return false;
    var line = { p: p.id || null, name: p.name, rayon: p.rayon, unit: p.unit, price: p.price, deposit: p.deposit || 0, qty: qty, total: total === undefined ? Math.round(qty * p.price) : total };
    if (at !== undefined) {
      ticket.lines[at] = line;
    } else {
      // À la pièce et au même prix : on complète la ligne existante.
      var same = ticket.lines.filter(function (l) { return p.unit !== "kg" && l.p && l.p === line.p && l.price === line.price && (l.deposit || 0) === line.deposit; })[0];
      if (same) {
        same.qty += qty;
        same.total = Math.round(same.qty * same.price);
      } else ticket.lines.push(line);
    }
    changed();
    $("lines").scrollTop = $("lines").scrollHeight;
    return true;
  }

  function changed() {
    keep();
    renderTicket();
    renderCounts();
  }

  function renderTicket() {
    var t = sum(), n = ticket.lines.length;
    $("ticket-title").textContent = ticket.label || "Ticket";
    $("hold").hidden = !n;
    $("clear").hidden = !n && !ticket.client && ticket.mode === "IN_STORE";
    renderWho();

    ui.render($("lines"), n ? ticket.lines.map(function (l, i) {
      return h("div.line", { style: { "--glass": store.rayon(l.rayon).color } },
        h("div.line__main", null,
          h("strong", null, l.name),
          h("span", null, money(l.price + (l.deposit || 0)) + " / " + l.unit + (l.deposit ? ", dont consigne " + money(l.deposit) : ""))),
        l.unit === "kg"
          ? h("button.line__weight", { "aria-label": "Modifier le poids de " + l.name, on: { click: function () { weigh(l, i); } } }, ui.qty(l.qty, "kg"))
          : h("div.qty__stepper", null,
            h("button.qty__btn", { "aria-label": "Un " + l.name + " de moins", on: { click: function () { step(i, -1); } } }, icon("minus")),
            h("button.qty__value", { "aria-label": l.qty + " " + l.name + ", changer la quantité", on: { click: function () { quantity(i); } } }, l.qty),
            h("button.qty__btn", { "aria-label": "Un " + l.name + " de plus", on: { click: function () { step(i, 1); } } }, icon("plus"))),
        h("strong.line__total", null, money(l.total + Math.round((l.deposit || 0) * l.qty))),
        h("button.line__x", { "aria-label": "Retirer " + l.name, on: { click: function () { ticket.lines.splice(i, 1); changed(); } } }, icon("x")));
    }) : h("p.ticket__empty", null, "Touchez un carreau de l'étal pour commencer."));

    ui.render($("discount"), h("span", null, "Remise"), [0, 5, 10, 15].concat([0, 5, 10, 15].indexOf(ticket.pct) < 0 ? [ticket.pct] : []).map(function (pct) {
      return h("button", { "aria-pressed": String(ticket.pct === pct), disabled: !n, on: { click: function () { ticket.pct = pct; changed(); } } }, pct ? pct + " %" : "Aucune");
    }));
    $("total-label").textContent = "Total" + (t.off ? ", remise " + money(t.off) : "") + (t.fee ? ", livraison " + money(t.fee) : "");
    $("total").textContent = money(t.total);
    $("pay").disabled = !n;
    ui.render($("unfold"), h("span", null, n ? n + (n > 1 ? " articles" : " article") : "Ticket vide"), h("strong", null, money(t.total)));
  }

  function step(i, by) {
    var l = ticket.lines[i];
    if (by > 0 && !enough(l.p, l.qty + by, i)) return;
    l.qty += by;
    if (l.qty <= 0) ticket.lines.splice(i, 1);
    else l.total = Math.round(l.qty * l.price);
    changed();
  }

  /* Client et mode de remise, au-dessus des lignes. */
  function renderWho() {
    var db = store.read(), c = store.find(db.clients, ticket.client), owed = c ? store.debt(db, c.id) : 0;
    ui.render($("modes"), Object.keys(store.MODES).map(function (m) {
      return h("button", { "aria-pressed": String(ticket.mode === m), on: { click: function () { setMode(m); } } }, store.MODES[m]);
    }));
    ui.render($("handover"), ticket.mode !== "IN_STORE" && h("button.who", { on: { click: function () { setMode(ticket.mode); } } },
      h("span", null, h("strong", null, "Le " + ui.dayDate(ticket.day, { weekday: "long", day: "numeric", month: "long" }) + ", " + ticket.slot.toLowerCase()), ticket.address || "Retrait en boutique"), h("u", null, "Modifier")));
    ui.render($("client"), h("button.who" + (c ? "" : ".who--missing"), { on: { click: chooseClient } },
      h("span", null, h("strong", null, c ? c.name : "Choisir un client"), c ? [!c.credit && !owed && (c.phone || "Sans téléphone"), c.credit > 0 && h("em.good", null, "Crédit " + money(c.credit) + " "), owed > 0 && h("em.warn", null, "Doit " + money(owed))] : "Nécessaire pour encaisser"), h("u", null, c ? "Changer" : "Choisir")));
    ui.render($("note"), h("button.text-btn", { on: { click: editNote } }, ticket.note ? "Note : " + ticket.note : "Ajouter une note"));
  }
  function chooseClient() { desk.pickClient(function (id) { ticket.client = id; changed(); }); }
  function setMode(mode) {
    if (mode === "IN_STORE") { Object.assign(ticket, { mode: mode, day: null, slot: "", address: "", fee: 0 }); return changed(); }
    desk.handover(ticket, mode, function (x) { Object.assign(ticket, x); changed(); });
  }
  function editNote() {
    var note = h("textarea.field__textarea", { rows: 3, maxlength: 200, "data-first": true, placeholder: "Sac kraft, mûr à point…" });
    note.value = ticket.note;
    ui.dialog("Note de préparation", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) { e.preventDefault(); ticket.note = note.value.trim(); changed(); close(); } } },
        ui.field("Imprimée sur le ticket", note), h("div.sheet__actions", null, h("button.btn.btn--primary", { type: "submit" }, "Enregistrer")));
    });
  }
  function quantity(i) {
    var l = ticket.lines[i], input = h("input.big-input", { type: "text", inputmode: "numeric", autocomplete: "off", "data-first": true, "data-fresh": true, value: l.qty, "aria-label": "Quantité" });
    input.addEventListener("input", function () { input.removeAttribute("data-fresh"); input.value = input.value.replace(/\D/g, "").slice(0, 4); });
    ui.dialog(l.name, {}, function (close) {
      function set(v) {
        if (v > 0 && !enough(l.p, v, i)) return;
        step(i, v - l.qty);
        close();
      }
      return h("form.sheet__body", { on: { submit: function (e) { e.preventDefault(); set(Number(input.value) || 0); } } },
        h("div.big-row", null, input, h("span.big-unit", null, "pièces")),
        h("div.quick", null, [1, 2, 3, 5, 10].map(function (v) { return h("button", { on: { click: function () { set(v); } } }, v); })),
        ui.keypad(input), h("div.sheet__actions", null, h("button.btn.btn--primary.btn--lg", { type: "submit" }, "Valider")));
    });
  }

  /* L'étal en vitrail ----------------------------------------------------------- */
  function visible() {
    var words = fold(search).split(/\s+/).filter(Boolean);
    return store.products().filter(function (p) {
      if (!p.active || (rayon && p.rayon !== rayon) || (stock && level(p) !== stock)) return false;
      var text = fold(p.name + " " + store.rayon(p.rayon).name);
      return words.every(function (w) { return text.indexOf(w) >= 0; });
    });
  }
  function level(p) { return p.stock !== null && p.stock <= 0 ? "out" : store.isLow(p) ? "low" : "ok"; }
  function fold(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }

  /* Décalage stable d'un croisement de plombs : les carreaux ne bougent pas
     d'un rendu à l'autre, la main retrouve ses produits. */
  function wobble(i, j, k) {
    var n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return (n - Math.floor(n) - 0.5) * 2;
  }

  function renderStall() {
    var host = $("stall"), W = host.clientWidth, H = host.clientHeight;
    if (!W) return;
    var active = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute("data-key") : null;
    var list = visible();
    var cols = Math.max(2, Math.floor(W / 172)), J = 13;
    var cw = W / cols, rows = Math.max(Math.ceil((list.length + 1) / cols), Math.floor(H / 168));
    var rh = Math.max(156, H / rows);

    function corner(i, j) {
      return {
        x: i * cw + (i === 0 || i === cols ? 0 : wobble(i, j, 1) * J),
        y: j * rh + (j === 0 || j === rows ? 0 : wobble(i, j, 2) * J)
      };
    }

    var stage = h("div.stall__stage", { style: { height: rows * rh + "px" } });
    var leads = ui.s("svg", { class: "stall__leads", viewBox: "0 0 " + W + " " + rows * rh, "aria-hidden": "true" });
    var focus = ui.s("polygon", { class: "stall__focus", points: "" });

    for (var k = 0; k < rows * cols; k++) {
      var c = k % cols, r = Math.floor(k / cols);
      var pts = [corner(c, r), corner(c + 1, r), corner(c + 1, r + 1), corner(c, r + 1)];
      var left = c * cw - J, top = r * rh - J;
      var css = {
        left: left + "px", top: top + "px", width: cw + 2 * J + "px", height: rh + 2 * J + "px",
        "clip-path": "polygon(" + pts.map(function (p) { return (p.x - left).toFixed(1) + "px " + (p.y - top).toFixed(1) + "px"; }).join(",") + ")"
      };
      var points = pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
      stage.appendChild(k < list.length ? pane(list[k], css, points, focus) : k === list.length ? freePane(css, points, focus) : h("div.pane.pane--blank", { style: Object.assign({ "--tone": wobble(c, r, 5) * 0.5 + 0.5 }, css) }));
      leads.appendChild(ui.s("polygon", { points: points }));
    }
    leads.appendChild(focus);
    stage.appendChild(leads);
    var scroll = host.scrollTop;
    ui.render(host, stage);
    host.scrollTop = scroll;
    renderCounts();
    if (active) {
      var again = host.querySelector('[data-key="' + CSS.escape(active) + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }

  function events(run, points, focus) {
    return {
      click: run,
      focus: function (e) { if (e.currentTarget.matches(":focus-visible")) focus.setAttribute("points", points); },
      blur: function () { focus.setAttribute("points", ""); }
    };
  }

  function pane(p, css, points, focus) {
    var glass = store.rayon(p.rayon), low = store.isLow(p);
    return h("button.pane", { "data-key": p.id, style: Object.assign({ "--glass": glass.color }, css), on: events(function () { choose(p); }, points, focus) },
      p.img ? h("img.pane__img", { src: p.img, alt: "", style: { "object-position": p.pos || "50% 50%" } }) : null,
      h("b.pane__count", { hidden: true }),
      h("span.pane__label", null,
        h("strong", null, p.name),
        h("span", null, p.price ? money(p.price + (p.deposit || 0)) + " / " + p.unit : "Prix à saisir"),
        p.deposit > 0 && h("span", null, "dont consigne " + money(p.deposit)),
        low && h("em", null, p.stock <= 0 ? "Stock épuisé" : "Reste " + ui.qty(p.stock, p.unit))));
  }

  function freePane(css, points, focus) {
    return h("button.pane.pane--free", { "data-key": "libre", style: css, on: events(function () { askPrice(null); }, points, focus) },
      icon("plus"), h("span.pane__label", null, h("strong", null, "Article libre"), h("span", null, "Hors catalogue")));
  }

  function renderCounts() {
    Array.prototype.forEach.call($("stall").querySelectorAll(".pane[data-key]"), function (el) {
      var badge = el.querySelector(".pane__count"), id = el.getAttribute("data-key");
      if (!badge) return;
      var lines = ticket.lines.filter(function (l) { return l.p === id; });
      badge.hidden = !lines.length;
      if (lines.length) badge.textContent = ui.qty(lines.reduce(function (s, l) { return s + l.qty; }, 0), lines[0].unit).replace(/\s*pièces?$/, "");
    });
  }

  function renderRayons() {
    var levels = { ok: 0, low: 0, out: 0 };
    store.products().forEach(function (p) { if (p.active) levels[level(p)]++; });
    ui.render($("stock"), [["", "Tout le stock"], ["ok", "En stock (" + levels.ok + ")"], ["low", "Stock faible (" + levels.low + ")"], ["out", "En rupture (" + levels.out + ")"]].map(function (x) { return h("option", { value: x[0] }, x[1]); }));
    $("stock").value = stock;
    var present = {};
    store.products().forEach(function (p) { if (p.active) present[p.rayon] = true; });
    if (rayon && !present[rayon]) rayon = "";
    ui.render($("rayons"), [{ id: "", name: "Tout", color: "" }].concat(store.rayons.filter(function (r) { return present[r.id]; })).map(function (r) {
      return h("button.chip", { "aria-pressed": String(rayon === r.id), style: { "--glass": r.color || "transparent" }, on: { click: function () {
        rayon = r.id;
        $("stall").scrollTop = 0;
        renderRayons();
        renderStall();
      } } }, r.id && h("i", { "aria-hidden": "true" }), r.name);
    }));
  }

  /* Choisir un produit ------------------------------------------------------------- */
  function choose(p) {
    if (!p.price) return askPrice(p);
    if (p.unit === "kg") return weigh(p);
    put(p, 1);
  }

  /* Pesée : au poids, ou « pour 5 000 Ar de bananes ». */
  function weigh(p, at) {
    var byAmount = false;
    var input = h("input.big-input", { type: "text", inputmode: "numeric", autocomplete: "off", "data-first": true, "aria-label": "Poids en grammes" });
    var unit = h("span.big-unit", null, "g"), result = h("p.weigh__result", { "aria-live": "polite" });
    var ok = h("button.btn.btn--primary.btn--lg", { type: "submit" }, at === undefined ? "Ajouter au ticket" : "Modifier");
    var quick = h("div.quick"), tabs = h("div.segmented", { role: "group", "aria-label": "Saisir" });

    function value() {
      var v = ui.parse(input.value) || 0;
      if (byAmount) return { qty: Math.round(v / p.price * 1000) / 1000, total: Math.round(v) };
      return { qty: Math.round(v) / 1000, total: Math.round(Math.round(v) / 1000 * p.price) };
    }
    function sync() {
      input.removeAttribute("data-fresh");
      show();
    }
    function show() {
      var v = value(), good = v.qty > 0 && v.total > 0;
      ok.disabled = !good;
      ui.render(result, !good ? "Posez le produit sur la balance et saisissez l'affichage." : byAmount ? ["Peser ", h("strong", null, ui.qty(v.qty, "kg"))] : ["Soit ", h("strong", null, money(v.total))]);
    }
    function mode(amount) {
      byAmount = amount;
      input.value = "";
      input.setAttribute("aria-label", amount ? "Montant en ariary" : "Poids en grammes");
      unit.textContent = amount ? "Ar" : "g";
      ui.render(tabs, [["Au poids", false], ["Pour un montant", true]].map(function (m) {
        return h("button", { "aria-pressed": String(m[1] === amount), on: { click: function () { mode(m[1]); input.focus(); } } }, m[0]);
      }));
      ui.render(quick, (amount ? [2000, 5000, 10000, 20000] : [100, 250, 500, 1000]).map(function (v) {
        return h("button", { on: { click: function () { input.value = v; sync(); } } }, amount ? money(v) : ui.qty(v / 1000, "kg"));
      }));
      show();
    }
    input.addEventListener("input", sync);

    ui.dialog(p.name, {}, function (close) {
      mode(false);
      if (at !== undefined) {
        input.value = Math.round(p.qty * 1000);
        input.setAttribute("data-fresh", "");
        show();
      }
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var v = value();
        if (!(v.qty > 0 && v.total > 0)) return;
        if (put(at === undefined ? p : Object.assign({}, p, { id: p.p }), v.qty, v.total, at)) close();
      } } },
        h("p.sheet__sub", null, money(p.price) + " / kg"), tabs,
        h("div.big-row", null, input, unit), result, quick, ui.keypad(input), h("div.sheet__actions", null, ok));
    });
  }

  /* Produit sans prix connu, ou article hors catalogue. */
  function askPrice(p) {
    var name = h("input.field__input", { type: "text", maxlength: 60, autocomplete: "off", required: true, "data-first": !p });
    var price = h("input.field__input", { type: "text", inputmode: "numeric", autocomplete: "off", required: true, "data-first": !!p, placeholder: "12 000" });
    var section = h("select.field__select", null, store.rayons.map(function (r) { return h("option", { value: r.id }, r.name); }));
    var unit = h("select.field__select", null, h("option", { value: "pièce" }, "à la pièce"), h("option", { value: "kg" }, "au kilo"));
    var save = h("input", { type: "checkbox", checked: true });
    if (p) unit.value = p.unit;

    ui.dialog(p ? p.name : "Article libre", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var value = ui.parse(price.value);
        if (!value || value < 1) { ui.toast("Indiquez un prix en ariary.", true); price.focus(); return; }
        value = Math.round(value);
        var item = p ? Object.assign({}, p, { price: value, unit: unit.value }) : { id: null, name: name.value.trim(), rayon: section.value, unit: unit.value, price: value };
        if (!item.name) { name.focus(); return; }
        if (p && save.checked && !ui.attempt(function () { store.saveProduct(p.id, { price: value, unit: unit.value }); })) return;
        close();
        if (item.unit === "kg") weigh(item);
        else put(item, 1);
      } } },
        !p && ui.field("Nom", name), !p && ui.field("Rayon", section),
        h("div.pair", null, ui.field("Prix, en ariary", price), ui.field("Vendu", unit)),
        p && h("label.check", null, save, "Garder ce prix pour les prochaines ventes"),
        h("div.sheet__actions", null, h("button.btn.btn--primary.btn--lg", { type: "submit" }, "Ajouter au ticket")));
    });
  }

  /* Encaisser -------------------------------------------------------------------------- */
  function pay() {
    if (!ticket.lines.length) return;
    if (!store.find(store.read().clients, ticket.client)) return desk.pickClient(function (id) { ticket.client = id; changed(); pay(); });
    desk.pay({
      due: sum().total, client: ticket.client, lines: ticket.lines, later: true,
      run: function (list, surplus) {
        var sale = store.sell(ticket, list, surplus);
        ticket = blank();
        changed();
        $("ticket").classList.remove("is-open");
        return sale;
      },
      done: function () { $("search").blur(); }
    });
  }

  /* En attente, commandes prêtes ----------------------------------------------------------- */
  function hold() {
    var name = h("input.field__input", { type: "text", maxlength: 40, autocomplete: "off", "data-first": true, placeholder: "Dame au chapeau", value: ticket.label || (store.find(store.read().clients, ticket.client) || {}).name || "" });
    ui.dialog("Mettre en attente", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        if (ui.attempt(function () { park(name.value.trim()); })) close();
      } } }, ui.field("Un repère pour retrouver ce client", name),
        h("div.sheet__actions", null, h("button.btn.btn--primary", { type: "submit" }, "Mettre en attente")));
    });
  }
  function park(label) {
    store.update(function (db) {
      db.held.push(Object.assign({}, ticket, { id: store.uid(), at: Date.now(), label: label || "Client de " + ui.time(Date.now()) }));
    });
    ticket = blank();
    changed();
  }

  function takeOrder(order) {
    if (ticket.lines.length) park(ticket.label);
    var c = store.digits(order.phone).length === 9 && store.read().clients.filter(function (x) { return store.digits(x.phone) === store.digits(order.phone); })[0];
    var id = c ? c.id : order.name ? store.saveClient({ name: order.name, phone: order.phone, address: order.place }) : null;
    ticket = Object.assign(blank(), {
      lines: order.lines.map(function (l) { return Object.assign({ deposit: 0 }, l); }), order: order.id, label: "Commande de " + (order.name || "client"),
      client: id, note: order.note || "", address: order.place || ""
    });
    if (order.mode.indexOf("Livraison") === 0) window.setTimeout(function () { setMode("TO_DELIVER"); }, 0);
    changed();
  }

  function waiting() {
    var db = store.read();
    var ready = db.orders.filter(function (o) { return o.status === "prete" && o.id !== ticket.order; });
    ui.dialog("En attente", {}, function (close) {
      function entry(title, sub, total, run) {
        return h("li", null, h("button", { on: { click: function () { if (ui.attempt(run)) close(); } } }, h("span", null, h("strong", null, title), sub), h("b", null, money(total))));
      }
      return h("div.sheet__body", null,
        !db.held.length && !ready.length && h("p", null, "Personne n'attend. Un ticket mis de côté ou une commande prête apparaîtra ici."),
        db.held.length > 0 && h("h3", null, "Tickets de côté"),
        h("ul.waiting", null, db.held.map(function (t) {
          return entry(t.label, t.lines.length + (t.lines.length > 1 ? " articles, " : " article, ") + ui.time(t.at), store.totals(t).total, function () {
            if (ticket.lines.length) park(ticket.label);
            store.update(function (d) { d.held = d.held.filter(function (x) { return x.id !== t.id; }); });
            ticket = Object.assign(blank(), t);
            delete ticket.id; delete ticket.at;
            changed();
          });
        })),
        ready.length > 0 && h("h3", null, "Commandes prêtes"),
        h("ul.waiting", null, ready.map(function (o) {
          return entry(o.name || "Client", o.mode, store.totals({ lines: o.lines }).total, function () { takeOrder(o); });
        })));
    });
  }

  /* Clôture : on compte d'abord, l'écart se découvre ensuite. ------------------------------- */
  function closing() {
    var db = store.read(), session = store.currentSession(db);
    if (!session) return refresh();
    if (ticket.lines.length) return ui.toast("Encaissez, videz ou mettez en attente le ticket en cours avant de clôturer.", true);
    var report = store.sessionReport(db, session), counts = {}, coins = 0;
    var total = h("strong", null, money(0)), verdict = h("p.closing__gap", { "aria-live": "polite" }, "L'écart s'affiche une fois le tiroir compté.");
    var counted = 0, touched = false;
    var ok = h("button.btn.btn--primary.btn--lg", { type: "submit", disabled: true }, "Clôturer la caisse");

    function sync() {
      counted = coins + NOTES.reduce(function (s, n) { return s + n * (counts[n] || 0); }, 0);
      total.textContent = money(counted);
      ok.disabled = !touched;
    }
    function count(label, cls, set) {
      var input = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", placeholder: "0", "aria-label": label });
      input.addEventListener("input", function () {
        input.value = input.value.replace(/\D/g, "").slice(0, 8);
        touched = true;
        set(Number(input.value));
        sync();
        if (ok.dataset.sure) { delete ok.dataset.sure; ok.textContent = "Clôturer la caisse"; verdict.textContent = "Comptage modifié, revérifiez l'écart."; }
      });
      return h("label.count", null, h("span.note.note--" + cls, null, cls === "coin" ? "Pièces, en Ar" : Number(cls).toLocaleString("fr-FR")), input);
    }

    ui.dialog("Clôturer la caisse", { wide: true }, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var gap = counted - report.expected;
        if (!ok.dataset.sure) {
          ok.dataset.sure = "1";
          ok.textContent = "Confirmer la clôture";
          ui.render(verdict, "Attendu ", h("strong", null, money(report.expected)), ", écart ", h("strong", null, ui.signed(gap)), gap ? ". Recomptez si besoin avant de confirmer." : ". Le compte est bon.");
          return;
        }
        var closed;
        if (!ui.attempt(function () { closed = store.closeSession(counted); })) return;
        close();
        closedView(closed);
      } } },
        h("p", null, "Comptez les billets du tiroir, fond de caisse compris."),
        h("div.counts", null, NOTES.map(function (n) { return count("Nombre de billets de " + n, String(n), function (v) { counts[n] = v; }); }),
          count("Montant des pièces", "coin", function (v) { coins = v; })),
        h("p.closing__total", null, "Compté ", total), verdict, h("div.sheet__actions", null, ok));
    });
  }

  function closedView(s) {
    ui.dialog("Caisse clôturée", {}, function (close) {
      return h("div.sheet__body", null,
        h("dl.facts", null, [["Ventes", s.count], ["Total vendu", money(s.total)]].concat(ui.byRows(s).map(function (x) { return [x[0], money(x[1])]; }), s.refunds ? [["Consignes remboursées", "− " + money(s.refunds)]] : [], [["Écart de caisse", ui.signed(s.counted - s.expected)]]).map(function (f) {
          return h("div", null, h("dt", null, f[0]), h("dd", null, f[1]));
        })),
        h("div.sheet__actions", null, h("button.btn.btn--outline", { on: { click: function () { ui.printSession(s); } } }, icon("printer"), "Imprimer"),
          h("button.btn.btn--primary", { "data-first": true, on: { click: close } }, "Terminer")));
    });
  }

  /* État général -------------------------------------------------------------------------------- */
  function refresh() {
    var db = store.read(), session = store.currentSession(db), today = store.dayKey(Date.now());
    var sales = store.salesOn(db, today);
    $("opening").hidden = !!session;
    $("till").hidden = !session;
    if (!session) {
      ui.render($("sellers"), db.settings.sellers.map(function (n) { return h("option", { value: n }); }));
      $("opening-lead").textContent = sales.length ? "Le vitrail du jour compte déjà " + sales.length + (sales.length > 1 ? " morceaux" : " morceau") + ". On continue ?" : "Le vitrail du jour est vierge. Chaque vente en posera un morceau.";
      return;
    }
    $("who").textContent = session.seller;
    var sameDay = store.dayKey(session.openedAt) === today;
    $("who-since").textContent = "depuis " + (sameDay ? ui.time(session.openedAt) : "le " + ui.date(session.openedAt, { day: "numeric", month: "long" }) + ", à clôturer");
    $("day-count").textContent = sales.length + (sales.length > 1 ? " ventes" : " vente");
    $("day-total").textContent = money(sales.reduce(function (s, x) { return s + x.total; }, 0));
    ui.dayWindow($("day-strip"), sales, today, { tips: true, min: 40 });
    var n = db.held.length + db.orders.filter(function (o) { return o.status === "prete" && o.id !== ticket.order; }).length;
    $("waiting-count").hidden = !n;
    $("waiting-count").textContent = n;
    renderRayons();
    renderStall();
    renderTicket();
  }

  $("opening-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target.elements, float = ui.parse(f.float.value), seller = f.seller.value.trim();
    if (!seller) return f.seller.focus();
    if (float === null) { ui.toast("Indiquez le fond de caisse en chiffres, 0 si le tiroir est vide.", true); return f.float.focus(); }
    ui.attempt(function () { store.openSession(seller, Math.round(float)); });
  });
  $("search").addEventListener("input", function (e) { search = e.target.value; renderStall(); });
  $("search").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && search.trim() && visible().length) {
      e.preventDefault();
      choose(visible()[0]);
      e.target.value = search = "";
      renderStall();
    }
  });
  $("stock").addEventListener("change", function (e) { stock = e.target.value; renderStall(); });
  $("open-returns").addEventListener("click", function () { desk.returns(ticket.client); });
  $("open-follow").addEventListener("click", desk.follow);
  $("pay").addEventListener("click", pay);
  $("hold").addEventListener("click", hold);
  $("clear").addEventListener("click", function () {
    ui.confirm("Vider le ticket ?", !ticket.lines.length ? "Le client et le mode de remise seront effacés." : ticket.lines.length > 1 ? "Ses " + ticket.lines.length + " lignes seront effacées." : "Sa seule ligne sera effacée.", "Vider le ticket", function () { ticket = blank(); changed(); });
  });
  $("open-waiting").addEventListener("click", waiting);
  $("open-close").addEventListener("click", closing);
  $("unfold").addEventListener("click", function () { $("ticket").classList.add("is-open"); $("fold").focus(); });
  $("fold").addEventListener("click", function () { $("ticket").classList.remove("is-open"); $("unfold").focus(); });
  document.addEventListener("keydown", function (e) {
    if (document.querySelector("dialog[open]") || $("till").hidden) return;
    if (e.key === "/" && document.activeElement !== $("search")) { e.preventDefault(); $("search").focus(); }
    if (e.key === "F2") { e.preventDefault(); pay(); }
  });

  var timer;
  window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(refresh, 120); });
  store.onChange(refresh);
  app.initGlass();
  app.access.forget(); // passer en caisse referme la gestion : l'appareil est partagé
  refresh();

  // Arrivée depuis la gestion : caisse.html?commande=…
  var wanted = new URLSearchParams(location.search).get("commande");
  if (wanted) {
    history.replaceState(null, "", location.pathname);
    var order = store.read().orders.filter(function (o) { return o.id === wanted && o.status !== "encaissee"; })[0];
    if (order && ticket.order !== order.id) ui.attempt(function () { takeOrder(order); refresh(); });
  }
})();
