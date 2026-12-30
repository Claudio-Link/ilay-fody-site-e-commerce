/* ==========================================================================
   gestion.js
   Back office : la journée, les commandes du site, les produits et le stock,
   le journal des ventes, les réglages.
   ========================================================================== */
(function () {
  "use strict";

  var app = window.IlayFody, store = app.store, ui = app.ui;
  var h = ui.h, icon = ui.icon, money = ui.money;
  var main = ui.$("contenu");
  var state = { range: 7, query: "", rayon: "", day: "", pay: "" };
  var STATUS = [["recue", "À confirmer"], ["preparation", "En préparation"], ["prete", "Prêtes"], ["encaissee", "Encaissées"]];

  function plural(n, one, many) { return n + " " + (n > 1 ? many : one); }
  function sumOf(sales) { return sales.reduce(function (s, x) { return s + x.total; }, 0); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function swatch(id) { return h("i.swatch", { "aria-hidden": "true", style: { "--glass": store.rayon(id).color } }); }
  function head(title, sub) {
    return h("header.view__head", null, h("div", null, h("h1", null, title), sub && h("p", null, sub)),
      h("div.view__actions", null, Array.prototype.slice.call(arguments, 2)));
  }
  function button(label, cls, run, ico) { return h("button.btn." + cls, { on: { click: run } }, ico && icon(ico), label); }

  /* Aujourd'hui ---------------------------------------------------------------- */
  function viewDay() {
    var db = store.read(), today = store.dayKey(Date.now()), sales = store.salesOn(db, today);
    var session = store.currentSession(db), total = sumOf(sales);
    var low = store.products(db).filter(store.isLow);
    var todo = db.orders.filter(function (o) { return o.status === "recue" || o.status === "preparation"; });
    var waiting = sales.reduce(function (s, x) { return s + store.due(x); }, 0);
    var last = store.lastDays(8)[0], before = sumOf(store.salesOn(db, last));

    var win = h("div.day__window");
    var used = store.rayons.filter(function (r) { return sales.some(function (s) { return store.mainRayon(s) === r.id; }); });

    ui.render(main,
      head(cap(ui.date(Date.now(), { weekday: "long", day: "numeric", month: "long" })), session ? "Caisse ouverte par " + session.seller + " depuis " + (store.dayKey(session.openedAt) === today ? ui.time(session.openedAt) : "le " + ui.date(session.openedAt, { day: "numeric", month: "long" })) + "." : "La caisse est fermée."),
      !db.sales.length && !store.isDemo() && h("section.welcome", null,
        h("h2", null, "Votre premier vitrail attend"),
        h("p", null, "Chaque vente encaissée posera ici un morceau de verre, à la couleur de son rayon. Le soir, la fenêtre raconte la journée."),
        h("div.row", null, h("a.btn.btn--accent", { href: "caisse.html" }, "Ouvrir la caisse"), button("Essayer avec un exemple", "btn--ghost-light", function () { store.setDemo(true); }))),
      h("section.day", { "aria-label": "Ventes du jour" },
        h("div.day__figures", null,
          h("p.day__total", null, h("span", null, "Ventes du jour"), h("strong", null, money(total))),
          h("p", null, plural(sales.length, "vente", "ventes") + (sales.length ? ", panier moyen de " + money(total / sales.length) : "")),
          waiting > 0 && h("p", null, "Reste à encaisser : " + money(waiting)),
          before > 0 && h("p", null, cap(ui.dayDate(last, { weekday: "long" })) + " dernier, journée entière : " + money(before))),
        win,
        used.length > 0 && h("ul.legend", { "aria-label": "Couleurs des rayons" }, used.map(function (r) { return h("li", null, swatch(r.id), r.name); }))),
      h("div.duo", null,
        h("section", null, h("h2", null, "Commandes à traiter"),
          todo.length ? h("ul.rows", null, todo.slice(0, 5).map(function (o) {
            return h("li", null, h("a", { href: "#commandes" }, h("span", null, h("strong", null, o.name || "Client"), (o.status === "recue" ? "À confirmer" : "En préparation") + ", " + o.mode.toLowerCase()), h("b", null, money(sumLines(o)))));
          })) : h("p.quiet", null, "Rien en attente.")),
        h("section", null, h("h2", null, "Stock à surveiller"),
          low.length ? h("ul.rows", null, low.slice(0, 5).map(function (p) {
            return h("li", null, h("button", { on: { click: function () { stockSheet(p); } } }, h("span", null, h("strong", null, p.name), "Seuil d'alerte : " + ui.qty(p.min || 0, p.unit)), h("b.warn", null, icon("alert"), p.stock <= 0 ? "Épuisé" : "Reste " + ui.qty(p.stock, p.unit))));
          })) : h("p.quiet", null, "Aucun produit suivi n'est sous son seuil."))),
      trend(db));

    ui.dayWindow(win, sales, today, { min: 60, tips: true, onPick: saleSheet });
    var week = store.lastDays(7), most = Math.max.apply(null, week.map(function (d) { return store.salesOn(db, d).length; }));
    main.querySelectorAll("[data-day]").forEach(function (el) {
      // Même nombre de morceaux partout : les fenêtres se comparent d'un coup d'œil.
      ui.dayWindow(el, store.salesOn(db, el.dataset.day), el.dataset.day, { min: Math.max(24, Math.ceil(most * 1.15)) });
    });
  }

  function sumLines(o) { return o.lines.reduce(function (s, l) { return s + l.total; }, 0); }

  /* Période : tout ce qui suit le sélecteur porte sur les mêmes jours. */
  function trend(db) {
    var days = store.lastDays(state.range), set = {};
    days.forEach(function (d) { set[d] = []; });
    db.sales.forEach(function (s) { var d = store.dayKey(s.at); if (!s.void && set[d]) set[d].push(s); });
    var all = days.reduce(function (l, d) { return l.concat(set[d]); }, []);
    if (!all.length) return null;

    var byRayon = {}, byProduct = {};
    all.forEach(function (s) {
      var k = s.gross ? (s.gross - s.off) / s.gross : 1; // la remise se répartit sur les lignes
      s.lines.forEach(function (l) {
        byRayon[l.rayon] = (byRayon[l.rayon] || 0) + l.total * k;
        var id = l.name + "|" + l.unit, p = byProduct[id] = byProduct[id] || { name: l.name, unit: l.unit, rayon: l.rayon, qty: 0, total: 0 };
        p.qty += l.qty;
        p.total += l.total * k;
      });
    });
    var rayons = Object.keys(byRayon).sort(function (a, b) { return byRayon[b] - byRayon[a]; });
    var top = Object.keys(byProduct).map(function (k) { return byProduct[k]; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 6);
    var max = Math.max.apply(null, days.map(function (d) { return sumOf(set[d]); }));

    return h("section.trend", { "aria-labelledby": "trend-title" },
      h("div.trend__head", null, h("h2", { id: "trend-title" }, "Les " + state.range + " derniers jours"),
        h("div.segmented", { role: "group", "aria-label": "Période" }, [7, 30].map(function (n) {
          return h("button", { "aria-pressed": String(state.range === n), "data-key": "range" + n, on: { click: function () { state.range = n; refresh(); } } }, n + " jours");
        }))),
      h("p.trend__sum", null, h("strong", null, money(sumOf(all))), " en " + plural(all.length, "vente", "ventes")),
      state.range === 7
        ? h("ol.week", null, days.map(function (d) {
          return h("li", null, h("div.week__window", { "data-day": d }), h("strong", null, cap(ui.dayDate(d, { weekday: "short", day: "numeric" }))), h("span", null, set[d].length ? money(sumOf(set[d])) : "Pas de vente"));
        }))
        : h("ol.bars", { "aria-label": "Ventes par jour" }, days.map(function (d, i) {
          var v = sumOf(set[d]);
          var li = h("li", { tabindex: "0", "aria-label": ui.dayDate(d, { weekday: "long", day: "numeric", month: "long" }) + " : " + money(v) },
            v === max && h("b", null, money(v)), h("i", { style: { "--part": (v / max).toFixed(4) } }), h("span", null, i % 5 === 4 ? ui.dayDate(d, { day: "numeric", month: "short" }) : ""));
          ui.tip(li, money(v), cap(ui.dayDate(d, { weekday: "long", day: "numeric", month: "long" })) + ", " + plural(set[d].length, "vente", "ventes"));
          return li;
        })),
      h("div.duo", null,
        h("div", null, h("h3", null, "Par rayon"), h("ul.shares", null, rayons.map(function (r) {
          return h("li", null, h("span", null, store.rayon(r).name), h("b", null, money(byRayon[r])),
            h("i", { style: { width: Math.max(0.5, byRayon[r] / byRayon[rayons[0]] * 100) + "%", "--glass": store.rayon(r).color } }));
        }))),
        h("div", null, h("h3", null, "Produits les plus vendus"), h("ol.rows", null, top.map(function (p) {
          return h("li", null, h("div", null, h("span", null, h("strong", null, swatch(p.rayon), p.name), ui.qty(Math.round(p.qty * 1000) / 1000, p.unit)), h("b", null, money(p.total))));
        })))));
  }

  /* Commandes ------------------------------------------------------------------------ */
  function viewOrders() {
    var db = store.read();
    ui.render(main,
      head("Commandes", "Le site envoie chaque commande par e-mail. Collez l'e-mail ici, il devient une fiche à suivre.", button("Coller une commande", "btn--primary", pasteSheet, "plus")),
      h("div.board", null, STATUS.map(function (st) {
        var list = db.orders.filter(function (o) { return o.status === st[0]; }).sort(function (a, b) { return st[0] === "encaissee" ? b.at - a.at : a.at - b.at; });
        return h("section.board__col", { "aria-labelledby": "col-" + st[0] },
          h("h2", { id: "col-" + st[0] }, st[1], h("span", null, list.length)),
          list.length ? list.slice(0, 30).map(orderCard) : h("p.quiet", null, "Aucune commande."));
      })));
  }

  function orderCard(o) {
    var next = { recue: ["preparation", "Confirmée, à préparer"], preparation: ["prete", "Commande prête"] }[o.status];
    var tel = (o.phone || "").replace(/[^\d+]/g, "");
    return h("article.order-card", null,
      h("header", null, h("h3", null, o.name || "Client"), h("b", null, money(sumLines(o)))),
      h("p", null, o.mode + (o.place ? ", " + o.place : "")),
      h("ul", null, o.lines.map(function (l) { return h("li", null, swatch(l.rayon), l.name, h("span", null, ui.qty(l.qty, l.unit))); })),
      o.note && h("p.order-card__note", null, o.note),
      tel && h("a.text-btn", { href: "tel:" + tel }, o.phone),
      o.status !== "encaissee" && h("div.row", null,
        next ? button(next[1], "btn--primary.btn--sm", function () { ui.attempt(function () { setStatus(o.id, next[0]); }); })
          : h("a.btn.btn--accent.btn--sm", { href: "caisse.html?commande=" + encodeURIComponent(o.id) }, "Encaisser"),
        h("button.text-btn.text-btn--danger", { on: { click: function () {
          ui.confirm("Supprimer la commande ?", "La fiche de " + (o.name || "ce client") + " sera effacée. L'e-mail reste dans votre messagerie.", "Supprimer", function () {
            store.update(function (d) { d.orders = d.orders.filter(function (x) { return x.id !== o.id; }); });
          });
        } } }, "Supprimer")));
  }
  function setStatus(id, status) {
    store.update(function (db) { db.orders.forEach(function (o) { if (o.id === id && o.status !== "encaissee") o.status = status; }); });
  }

  function pasteSheet() {
    var area = h("textarea.field__textarea", { rows: 9, "data-first": true, placeholder: "Bonjour Ilay Fody,\n\nJe souhaite commander :\n- Bananes : 1,5 kg = 16 500 Ar\n…" });
    var preview = h("div.preview", { "aria-live": "polite" }), found = null;
    var ok = h("button.btn.btn--primary", { type: "submit", disabled: true }, "Créer la fiche");
    area.addEventListener("input", function () {
      found = store.parseOrder(area.value);
      ok.disabled = !found;
      ui.render(preview, found ? [h("strong", null, (found.name || "Sans nom") + ", " + money(sumLines(found))), h("p", null, found.lines.map(function (l) { return l.name + " " + ui.qty(l.qty, l.unit); }).join(", "))]
        : area.value.trim() ? "Aucun produit reconnu. Collez l'e-mail en entier, avec les lignes qui commencent par un tiret." : "");
    });
    ui.dialog("Coller une commande", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        if (found && ui.attempt(function () {
          store.update(function (db) { db.orders.push(Object.assign({ id: store.uid(), at: Date.now(), status: "recue" }, found)); });
        })) close();
      } } }, ui.field("Texte de l'e-mail", area), preview, h("div.sheet__actions", null, ok));
    });
  }

  /* Produits et stock ------------------------------------------------------------------- */
  function differs(p) { return p.onSite && p.price && (p.price !== p.sitePrice || p.unit !== p.siteUnit); }

  function viewProducts() {
    var all = store.products(), changed = all.filter(differs);
    var list = h("div");
    function draw() {
      var q = state.query.trim().toLowerCase();
      var shown = all.filter(function (p) { return (!state.rayon || p.rayon === state.rayon) && p.name.toLowerCase().indexOf(q) >= 0; });
      ui.render(list, shown.length ? h("div.table-wrap", null, h("table.table.table--stack", null,
        h("thead", null, h("tr", null, ["Produit", "Prix", "Stock", ""].map(function (t) { return h("th", { scope: "col" }, t || h("span.sr-only", null, "Actions")); }))),
        h("tbody", null, shown.map(function (p) {
          return h("tr" + (p.active ? "" : ".is-off"), null,
            h("td", null, h("div.cell-product", null, p.img ? h("img", { src: p.img, alt: "", loading: "lazy" }) : h("i.cell-glass", { style: { "--glass": store.rayon(p.rayon).color } }),
              h("span", null, h("strong", null, p.name), h("small", null, swatch(p.rayon), store.rayon(p.rayon).name + (p.active ? "" : ", retiré de la caisse"))))),
            h("td.num", null, p.price ? [h("strong", null, money(p.price)), " / " + p.unit] : "À saisir",
              p.deposit > 0 && h("small", null, "+ consigne " + money(p.deposit)),
              differs(p) && h("small", null, p.sitePrice ? "Site : " + money(p.sitePrice) + " / " + p.siteUnit : "Sans prix sur le site")),
            h("td.num", null, p.stock === null ? h("span.quiet", null, "Non suivi") : [h("strong" + (store.isLow(p) ? ".warn" : ""), null, store.isLow(p) && icon("alert"), ui.qty(p.stock, p.unit)), p.min ? h("small", null, "Alerte à " + ui.qty(p.min, p.unit)) : null]),
            h("td.actions", null, h("button.text-btn", { "aria-label": "Stock de " + p.name, on: { click: function () { stockSheet(p); } } }, "Stock"), h("button.text-btn", { "aria-label": "Modifier " + p.name, on: { click: function () { productSheet(p); } } }, "Modifier")));
        })))) : h("p.quiet", null, "Aucun produit ne correspond."));
    }
    var search = h("input", { type: "search", placeholder: "Chercher un produit", value: state.query, "data-key": "search", autocomplete: "off" });
    search.addEventListener("input", function () { state.query = search.value; draw(); });

    ui.render(main,
      head("Produits", "Les changements arrivent aussitôt en caisse.", button("Ajouter un produit", "btn--primary", function () { productSheet(null); }, "plus")),
      changed.length > 0 && h("section.notice", null, h("p", null, h("strong", null, changed.length > 1 ? changed.length + " prix diffèrent du site public." : "Un prix diffère du site public."), " Exportez-les, placez le fichier dans src/ puis relancez node src/build.mjs."),
        button("Exporter prix.json", "btn--outline.btn--sm", function () {
          var out = {};
          all.forEach(function (p) { if (p.onSite && p.price) out[p.id] = { price: p.price, unit: p.unit }; });
          ui.download("prix.json", JSON.stringify(out, null, 2) + "\n", "application/json");
        }, "download")),
      h("div.filters", null, h("label.ops-search", null, icon("search"), h("span.sr-only", null, "Chercher un produit"), search), rayonSelect(state.rayon, function (v) { state.rayon = v; draw(); })),
      list, movesList());
    draw();
  }

  function rayonSelect(value, run) {
    var sel = h("select.field__select", { "aria-label": "Rayon", "data-key": "rayon" }, h("option", { value: "" }, "Tous les rayons"), store.rayons.map(function (r) { return h("option", { value: r.id }, r.name); }));
    sel.value = value;
    sel.addEventListener("change", function () { run(sel.value); });
    return sel;
  }

  function movesList() {
    var moves = store.read().moves.slice(0, 8), label = { reception: "Réception", perte: "Perte", inventaire: "Inventaire" };
    return moves.length > 0 && h("section.after", null, h("h2", null, "Derniers mouvements de stock"), h("ul.rows", null, moves.map(function (m) {
      return h("li", null, h("div", null, h("span", null, h("strong", null, m.name), label[m.kind] + ", " + ui.date(m.at, { day: "numeric", month: "long" }) + " à " + ui.time(m.at)),
        h("b", null, (m.kind === "perte" ? "− " : m.kind === "reception" ? "+ " : "") + ui.qty(m.qty, m.unit))));
    })));
  }

  function text(value, props) { return h("input.field__input", Object.assign({ type: "text", autocomplete: "off", value: value === null || value === undefined ? "" : value }, props)); }
  function comma(v) { return v === null || v === undefined ? "" : String(v).replace(".", ","); }

  function productSheet(p) {
    var name = text(p && p.name, { required: true, maxlength: 60, "data-first": true });
    var price = text(p && p.price, { inputmode: "numeric", placeholder: "Vide : demandé en caisse" });
    var min = text(comma(p && p.min), { inputmode: "decimal", placeholder: "Aucun" });
    var deposit = text(p && p.deposit ? p.deposit : "", { inputmode: "numeric", placeholder: "Aucune" });
    var unit = h("select.field__select", null, h("option", { value: "pièce" }, "à la pièce"), h("option", { value: "kg" }, "au kilo"));
    var section = h("select.field__select", null, store.rayons.map(function (r) { return h("option", { value: r.id }, r.name); }));
    var active = h("input", { type: "checkbox", checked: !p || p.active });
    if (p) { unit.value = p.unit; section.value = p.rayon; }
    ui.dialog(p ? p.name : "Nouveau produit", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var v = price.value.trim() ? ui.parse(price.value) : null, m = min.value.trim() ? ui.parse(min.value) : null;
        if (!name.value.trim()) return name.focus();
        if (price.value.trim() && !(v >= 1)) { ui.toast("Le prix doit être un nombre, en ariary.", true); return price.focus(); }
        if (min.value.trim() && m === null) { ui.toast("Le seuil doit être un nombre.", true); return min.focus(); }
        var d = deposit.value.trim() ? ui.parse(deposit.value) : 0;
        if (d === null) { ui.toast("La consigne doit être un nombre, en ariary.", true); return deposit.focus(); }
        if (d && unit.value === "kg") { ui.toast("Une consigne ne va qu'avec une vente à la pièce.", true); return deposit.focus(); }
        var patch = { name: name.value.trim(), rayon: section.value, price: v && Math.round(v), unit: unit.value, min: m, deposit: Math.round(d), active: active.checked };
        // Changer d'unité rend l'ancien stock faux : on repart d'un inventaire.
        if (p && p.unit !== unit.value) patch.stock = null;
        if (ui.attempt(function () { store.saveProduct(p && p.id, patch); })) { close(); ui.toast(patch.name + " enregistré."); }
      } } },
        ui.field("Nom", name), ui.field("Rayon", section),
        h("div.pair", null, ui.field("Prix, en ariary", price), ui.field("Vendu", unit)),
        ui.field("Consigne par pièce, en ariary", deposit, "S'ajoute au prix, rendue au retour du contenant."),
        ui.field("Seuil d'alerte du stock", min, p && p.stock !== null ? "Changer l'unité de vente remet le suivi du stock à zéro." : "Le stock se suit dès la première réception ou le premier inventaire."),
        h("label.check", null, active, "Proposé en caisse"),
        h("div.sheet__actions", null, h("button.btn.btn--primary", { type: "submit" }, "Enregistrer")));
    });
  }

  function stockSheet(p) {
    var kind = p.stock === null ? "inventaire" : "reception";
    var qty = text("", { inputmode: "decimal", "data-first": true, required: true });
    var tabs = h("div.segmented", { role: "group", "aria-label": "Mouvement" }), after = h("p", { "aria-live": "polite" });
    function show() {
      ui.render(tabs, [["reception", "Réception"], ["perte", "Perte"], ["inventaire", "Inventaire"]].map(function (k) {
        return h("button", { "aria-pressed": String(k[0] === kind), on: { click: function () { kind = k[0]; show(); qty.focus(); } } }, k[1]);
      }));
      var v = ui.parse(qty.value), now = p.stock || 0;
      ui.render(after, v === null ? { reception: "Ce qui vient d'arriver s'ajoute au stock.", perte: "Casse, invendu, dégustation : se retire du stock.", inventaire: "Ce que vous comptez en rayon remplace le stock." }[kind]
        : ["Stock après : ", h("strong", null, ui.qty(Math.round((kind === "inventaire" ? v : kind === "perte" ? now - v : now + v) * 1000) / 1000, p.unit))]);
    }
    qty.addEventListener("input", show);
    ui.dialog("Stock, " + p.name, {}, function (close) {
      show();
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var v = ui.parse(qty.value);
        if (v === null || (v === 0 && kind !== "inventaire")) { ui.toast("Indiquez une quantité.", true); return qty.focus(); }
        if (ui.attempt(function () { store.moveStock(p.id, kind, v); })) { close(); ui.toast("Stock de " + p.name + " mis à jour."); }
      } } },
        h("p", null, "Aujourd'hui : ", h("strong", null, p.stock === null ? "non suivi" : ui.qty(p.stock, p.unit))), tabs,
        ui.field(p.unit === "kg" ? "Quantité, en kilos" : "Quantité, en pièces", qty), after,
        h("div.sheet__actions", null, h("button.btn.btn--primary", { type: "submit" }, "Enregistrer")));
    });
  }

  /* Ventes ---------------------------------------------------------------------------------- */
  function viewSales() {
    var db = store.read();
    var list = db.sales.filter(function (s) { return (!state.day || store.dayKey(s.at) === state.day) && (!state.pay || s.payments.some(function (p) { return p.method === state.pay; })); }).reverse();
    var good = list.filter(function (s) { return !s.void; });
    var day = h("input.field__input", { type: "date", value: state.day, max: store.dayKey(Date.now()), "aria-label": "Jour", "data-key": "day" });
    day.addEventListener("change", function () { state.day = day.value; refresh(); });
    var pay = h("select.field__select", { "aria-label": "Paiement", "data-key": "pay" }, h("option", { value: "" }, "Tous les paiements"), Object.keys(ui.PAY).map(function (k) { return h("option", { value: k }, ui.PAY[k]); }));
    pay.value = state.pay;
    pay.addEventListener("change", function () { state.pay = pay.value; refresh(); });
    var closed = db.sessions.filter(function (s) { return s.closedAt; }).reverse().slice(0, 14);

    ui.render(main,
      head("Ventes", good.length ? plural(good.length, "vente", "ventes") + " pour " + money(sumOf(good)) + "." : "", list.length > 0 && button("Exporter en CSV", "btn--outline", function () { csv(list); }, "download")),
      h("div.filters", null, day, pay, (state.day || state.pay) && h("button.text-btn", { on: { click: function () { state.day = state.pay = ""; refresh(); } } }, "Tout afficher")),
      list.length ? h("div.table-wrap", null, h("table.table.table--stack", null,
        h("thead", null, h("tr", null, ["Vente", "Articles", "Paiement", "Total"].map(function (t) { return h("th", { scope: "col" }, t); }))),
        h("tbody", null, list.slice(0, 200).map(function (s) {
          return h("tr" + (s.void ? ".is-off" : ""), null,
            h("td", null, h("button.text-btn", { on: { click: function () { saleSheet(s); } } }, "n° " + s.n), h("small", null, ui.date(s.at, { day: "numeric", month: "short" }) + " à " + ui.time(s.at) + ", " + (s.clientName || s.seller))),
            h("td.cell-wide", null, s.lines.map(function (l) { return l.name; }).join(", ")),
            h("td", null, ui.payLabel(s), store.due(s) > 0 && h("small.warn", null, "Reste " + money(store.due(s)))),
            h("td.num", null, h("strong", null, money(s.total)), s.void && h("small", null, "Annulée")));
        })))) : h("p.quiet", null, db.sales.length ? "Aucune vente pour ces critères." : "Les ventes encaissées s'inscriront ici."),
      list.length > 200 && h("p.quiet", null, "Les 200 plus récentes sont affichées. L'export CSV les contient toutes."),
      closed.length > 0 && h("section.after", null, h("h2", null, "Clôtures de caisse"), h("div.table-wrap", null, h("table.table", null,
        h("thead", null, h("tr", null, ["Jour", "Ventes", "Total", "Espèces comptées", "Écart", ""].map(function (t) { return h("th", { scope: "col" }, t || h("span.sr-only", null, "Actions")); }))),
        h("tbody", null, closed.map(function (s) {
          var gap = s.counted - s.expected;
          return h("tr", null, h("td", null, h("strong", null, ui.date(s.openedAt, { day: "numeric", month: "long" })), h("small", null, s.seller)), h("td.num", null, s.count), h("td.num", null, money(s.total)), h("td.num", null, money(s.counted)),
            h("td.num", null, gap ? h("strong.warn", null, ui.signed(gap)) : "Aucun"),
            h("td.actions", null, h("button.text-btn", { "aria-label": "Imprimer la clôture du " + ui.date(s.openedAt), on: { click: function () { ui.printSession(s); } } }, "Imprimer")));
        }))))));
  }

  function saleSheet(sale) {
    var db = store.read();
    sale = db.sales.filter(function (s) { return s.id === sale.id; })[0] || sale;
    ui.$("tip").hidden = true;
    ui.dialog("Vente n° " + sale.n, {}, function (close) {
      return h("div.sheet__body", null,
        h("p", null, ui.date(sale.at) + " à " + ui.time(sale.at) + ", par " + sale.seller + "."),
        h("p", null, store.MODES[sale.mode] + (sale.clientName ? ", " + sale.clientName : "") + (sale.day ? ", " + ui.dayDate(sale.day, { weekday: "long", day: "numeric", month: "long" }) + " " + sale.slot.toLowerCase() : "") + (sale.address ? ", " + sale.address : "") + "."),
        sale.void && h("p.warn", null, "Annulée à " + ui.time(sale.void.at) + (sale.void.why ? " : " + sale.void.why : ".")),
        h("dl.facts", null, sale.lines.map(function (l) { return h("div", null, h("dt", null, l.name + ", " + ui.qty(l.qty, l.unit)), h("dd", null, money(l.total + Math.round((l.deposit || 0) * l.qty)))); }),
          sale.pct > 0 && h("div", null, h("dt", null, "Remise de " + sale.pct + " %"), h("dd", null, "− " + money(sale.off))),
          sale.fee > 0 && h("div", null, h("dt", null, "Livraison"), h("dd", null, money(sale.fee))),
          h("div", null, h("dt", null, h("strong", null, "Total")), h("dd", null, money(sale.total))),
          sale.payments.map(function (p) { return h("div", null, h("dt", null, (p.back ? "Rendu" : ui.PAY[p.method]) + (p.ref ? ", " + p.ref : "")), h("dd", null, money(Math.abs(p.amount)))); }),
          sale.surplus > 0 && h("div", null, h("dt", null, "Gardé en crédit"), h("dd", null, money(sale.surplus))),
          store.due(sale) > 0 && h("div", null, h("dt", null, "Reste à payer"), h("dd.warn", null, money(store.due(sale))))),
        h("div.sheet__actions", null, button("Imprimer", "btn--outline", function () { ui.printSale(sale); }, "printer"),
          store.canVoid(db, sale) && button("Annuler la vente", "btn--danger", function () { close(); voidSheet(sale); })),
        !sale.void && !store.canVoid(db, sale) && h("small.quiet", null, "Annulation impossible : la caisse qui a reçu son argent n'est pas ouverte."));
    });
  }

  function voidSheet(sale) {
    var why = text("", { required: true, maxlength: 80, "data-first": true });
    ui.dialog("Annuler la vente n° " + sale.n, {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        if (!why.value.trim()) return why.focus();
        if (ui.attempt(function () { store.voidSale(sale.id, why.value.trim()); })) { close(); ui.toast("Vente annulée, stock remis en rayon."); }
      } } }, h("p", null, refundText(sale) + " Les articles suivis reviennent en stock."), ui.field("Motif", why),
        h("div.sheet__actions", null, h("button.btn.btn--danger", { type: "submit" }, "Annuler la vente")));
    });
  }

  function refundText(sale) {
    var by = {};
    sale.payments.forEach(function (p) { by[p.method] = (by[p.method] || 0) + p.amount; });
    var credit = by.CREDIT;
    by.CREDIT = 0;
    // Le trop-perçu gardé en crédit est repris : l'argent versé se rend en entier.
    var parts = ui.byRows({ by: by }).map(function (x) { return money(x[1]) + " (" + x[0].toLowerCase() + ")"; });
    return (parts.length ? "Rendez " + parts.join(" et ") + " au client." : "Rien à rendre.") + (credit ? " Son crédit de " + money(credit) + " lui est restitué." : "");
  }

  function csv(list) {
    function cell(v) {
      v = String(v);
      if (/^[=+\-@\t]/.test(v)) v = "'" + v; // un tableur ne doit pas y lire une formule
      return '"' + v.replace(/"/g, '""') + '"';
    }
    var rows = [["Vente", "Date", "Heure", "Vendeur", "Produit", "Rayon", "Quantité", "Unité", "Prix unitaire", "Montant avant remise", "Consigne", "Remise %", "Livraison (vente)", "Total (vente)", "Reste à payer (vente)", "Client", "Remise au client", "Paiement", "Références", "Annulée"]];
    list.slice().reverse().forEach(function (s) {
      s.lines.forEach(function (l) {
        rows.push([s.n, store.dayKey(s.at), ui.time(s.at), s.seller, l.name, store.rayon(l.rayon).name, String(l.qty).replace(".", ","), l.unit, l.price, l.total, Math.round((l.deposit || 0) * l.qty), s.pct, s.fee, s.total, store.due(s), s.clientName, store.MODES[s.mode], ui.payLabel(s), s.payments.map(function (p) { return p.ref; }).filter(Boolean).join(" / "), s.void ? "oui" : "non"]);
      });
    });
    ui.download("ventes-ilay-fody-" + (state.day || store.dayKey(Date.now())) + ".csv", "\ufeff" + rows.map(function (r) { return r.map(cell).join(";"); }).join("\r\n"), "text/csv");
  }

  /* Clients ------------------------------------------------------------------------------------- */
  function viewClients() {
    var db = store.read(), list = h("div"), search = h("input", { type: "search", placeholder: "Nom ou téléphone", autocomplete: "off", "aria-label": "Chercher un client" });
    var all = db.clients.map(function (c) { return { c: c, debt: store.debt(db, c.id), bottles: store.bottles(db, c.id).reduce(function (s, b) { return s + b.max; }, 0) }; })
      .sort(function (a, b) { return b.debt - a.debt || a.c.name.localeCompare(b.c.name, "fr"); });
    function draw() {
      var q = search.value.trim().toLowerCase();
      var shown = all.filter(function (x) { return (x.c.name + " " + x.c.phone).toLowerCase().indexOf(q) >= 0; });
      ui.render(list, shown.length ? h("div.table-wrap", null, h("table.table.table--stack", null,
        h("thead", null, h("tr", null, ["Client", "Doit", "Crédit", "Consignes"].map(function (t) { return h("th", { scope: "col" }, t); }))),
        h("tbody", null, shown.slice(0, 200).map(function (x) {
          return h("tr", null, h("td", null, h("button.text-btn", { on: { click: function () { clientSheet(x.c.id); } } }, x.c.name), h("small", null, x.c.phone || "Sans téléphone")),
            h("td.num", null, x.debt > 0 ? h("strong.warn", null, "Doit " + money(x.debt)) : "Rien"), h("td.num", null, x.c.credit ? "Crédit " + money(x.c.credit) : "Aucun"), h("td.num", null, x.bottles > 0 ? x.bottles + " à rendre" : "Aucune"));
        })))) : h("p.quiet", null, all.length ? "Aucun client ne correspond." : "Les clients enregistrés en caisse apparaîtront ici."));
    }
    search.addEventListener("input", draw);
    var owed = all.reduce(function (s, x) { return s + x.debt; }, 0);
    ui.render(main, head("Clients", owed ? "En tout, " + money(owed) + " restent dus. L'encaissement se fait en caisse, dans Suivi et Z." : "", button("Ajouter un client", "btn--primary", function () { editClient({}); }, "plus")),
      h("div.filters", null, h("label.ops-search", null, icon("search"), search)), list);
    draw();
  }
  function editClient(c) {
    ui.dialog(c.id ? c.name : "Nouveau client", {}, function (close) {
      return h("div.sheet__body", null, app.desk.clientForm(c, "Enregistrer", function () { close(); ui.toast("Client enregistré."); }));
    });
  }
  function clientSheet(id) {
    var db = store.read(), c = store.find(db.clients, id), open = store.clientSales(db, id).filter(function (s) { return store.due(s) > 0; });
    var moves = db.credits.filter(function (m) { return m.client === id; }).reverse().slice(0, 12);
    ui.dialog(c.name, {}, function (close) {
      return h("div.sheet__body", null, h("p", null, [c.phone, c.address].filter(Boolean).join(", ") || "Aucune coordonnée."),
        h("dl.facts", null, h("div", null, h("dt", null, "Doit"), h("dd", null, money(store.debt(db, id)))), h("div", null, h("dt", null, "Crédit"), h("dd", null, money(c.credit)))),
        open.length > 0 && [h("h3", null, "Ventes non soldées"), h("dl.facts", null, open.map(function (s) { return h("div", null, h("dt", null, "n° " + s.n + ", " + ui.date(s.at, { day: "numeric", month: "long" }) + (s.status === "PENDING" ? ", pas encore remise" : "")), h("dd", null, money(store.due(s)))); }))],
        moves.length > 0 && [h("h3", null, "Mouvements de crédit"), h("dl.facts", null, moves.map(function (m) { return h("div", null, h("dt", null, m.kind + ", " + ui.date(m.at, { day: "numeric", month: "short" })), h("dd", null, ui.signed(m.amount))); }))],
        h("div.sheet__actions", null, button("Modifier", "btn--outline", function () { close(); editClient(c); })));
    });
  }

  /* Fermetures : horodatées, à l'heure d'Antananarivo. */
  var CLOSED = { magasin: "Tout le magasin", retrait: "Retraits", livraison: "Livraisons" };
  var WEEK = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function stamp(t) { return ui.date(t, { weekday: "short", day: "numeric", month: "short" }) + " " + ui.time(t); }
  function closures() {
    var list = store.read().closures.filter(function (c) { return c.end > Date.now(); }).sort(function (a, b) { return a.start - b.start; });
    return h("section", null, h("h2", null, "Fermetures"), h("p", null, "La caisse refuse les dates et créneaux fermés. Fermé à partir de 14h : le matin reste ouvert."),
      list.length > 0 && h("ul.rows", null, list.map(function (c) {
        return h("li", null, h("div", null, h("span", null, h("strong", null, CLOSED[c.type] + (c.weekday === null ? "" : ", chaque " + WEEK[c.weekday])), "Du " + stamp(c.start) + " au " + stamp(c.end) + (c.note ? ", " + c.note : "")),
          h("button.text-btn.text-btn--danger", { "aria-label": "Supprimer la fermeture du " + stamp(c.start), on: { click: function () { ui.attempt(function () { store.update(function (db) { db.closures = db.closures.filter(function (x) { return x.id !== c.id; }); }); }); } } }, "Supprimer")));
      })), h("div.row", null, button("Ajouter une fermeture", "btn--outline", closureSheet, "plus"),
        button("Exporter fermetures.json", "btn--outline", function () {
          var out = list.map(function (c) { return { type: c.type, start: c.start, end: c.end, weekday: c.weekday, note: c.note }; });
          ui.download("fermetures.json", JSON.stringify(out, null, 2) + "\n", "application/json");
        }, "download")),
      h("p", null, "Pour les annoncer sur le site : exportez le fichier, placez-le dans src/ puis relancez node src/build.mjs."));
  }
  function closureSheet() {
    var today = store.dayKey(Date.now());
    var type = h("select.field__select", null, Object.keys(CLOSED).map(function (k) { return h("option", { value: k }, CLOSED[k]); }));
    var from = text(today + "T14:00", { type: "datetime-local", required: true }), to = text(store.addDays(today, 1) + "T08:00", { type: "datetime-local", required: true });
    var week = h("select.field__select", null, h("option", { value: "" }, "Toute la période"), [1, 2, 3, 4, 5, 6, 0].map(function (d) { return h("option", { value: d }, "Seulement le " + WEEK[d]); }));
    var note = text("", { maxlength: 80, placeholder: "Congés de fin d'année" });
    function read(el) { var m = el.value.match(/^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/); return m ? store.moment(m[1], m[2]) : NaN; }
    ui.dialog("Fermeture", {}, function (close) {
      return h("form.sheet__body", { on: { submit: function (e) {
        e.preventDefault();
        var a = read(from), b = read(to);
        if (!(b > a)) return ui.toast("La fin doit venir après le début.", true);
        if (ui.attempt(function () { store.update(function (db) { db.closures.push({ id: store.uid(), type: type.value, start: a, end: b, weekday: week.value === "" ? null : Number(week.value), note: note.value.trim() }); }); })) close();
      } } }, ui.field("Ce qui ferme", type), ui.field("Début", from), ui.field("Fin", to), ui.field("Jours concernés", week), ui.field("Annonce (facultatif)", note),
        h("div.sheet__actions", null, h("button.btn.btn--primary", { type: "submit" }, "Enregistrer")));
    });
  }

  /* Réglages ------------------------------------------------------------------------------------ */
  function viewSettings() {
    var cfg = store.read().settings;
    var nif = text(cfg.nif, { maxlength: 40 }), stat = text(cfg.stat, { maxlength: 40 }), foot = text(cfg.footer, { maxlength: 90 });
    var file = h("input.sr-only", { type: "file", accept: "application/json,.json", id: "restore", tabindex: "-1", "aria-hidden": "true" });
    file.addEventListener("change", function () {
      if (!file.files[0]) return;
      file.files[0].text().then(function (t) {
        file.value = "";
        ui.confirm("Restaurer cette sauvegarde ?", "Elle remplace toutes les données actuelles de ce navigateur. Exportez-les d'abord si vous en avez besoin.", "Remplacer les données", function () { store.importAll(t); ui.toast("Sauvegarde restaurée."); });
      }, function () { ui.toast("Le fichier n'a pas pu être lu.", true); });
    });

    ui.render(main, head("Réglages"),
      h("div.settings", null, closures(),
        h("section", null, h("h2", null, "Ticket imprimé"),
          h("form", { on: { submit: function (e) {
            e.preventDefault();
            if (ui.attempt(function () { store.update(function (db) { Object.assign(db.settings, { nif: nif.value.trim(), stat: stat.value.trim(), footer: foot.value.trim() }); }); })) ui.toast("Ticket enregistré.");
          } } }, h("div.pair", null, ui.field("NIF", nif), ui.field("STAT", stat)), ui.field("Mot de la fin", foot), h("button.btn.btn--primary", { type: "submit" }, "Enregistrer"))),
        h("section", null, h("h2", null, "Sauvegarde"),
          h("p", null, "Ventes, stock et commandes vivent dans ce navigateur, sur cet appareil. Effacer ses données de navigation les efface aussi : exportez une copie chaque soir."),
          h("div.row", null, button("Exporter une sauvegarde", "btn--primary", function () { ui.download("ilay-fody-" + store.dayKey(Date.now()) + ".json", store.exportAll(), "application/json"); }, "download"),
            file, button("Restaurer", "btn--outline", function () { file.click(); }))),
        h("section", null, h("h2", null, "Accès"),
          app.access.open
            ? h("p", null, "Le mot de passe n'est pas vérifié : le bouton « Se connecter » ouvre la gestion à toute personne qui a accès à cette page.")
            : [h("p", null, "Connecté en tant que " + app.access.user() + ". La gestion se referme après 15 minutes sans activité, et dès que vous passez en caisse."),
              h("p", null, "Ce mot de passe vaut pour ce navigateur. Il écarte les curieux, pas une personne experte qui aurait l'ordinateur en main : gardez aussi une session d'ordinateur verrouillée.")],
          h("div.row", null, !app.access.open && button("Changer le mot de passe", "btn--primary", app.access.changeSheet), button("Se déconnecter", "btn--outline", app.access.logout))),
        h("section", null, h("h2", null, "Mode exemple"),
          h("p", null, "Un mois de ventes fictives pour s'exercer. Il est rangé à part et n'entre jamais dans vos chiffres."),
          store.isDemo() ? button("Quitter l'exemple", "btn--outline", function () { store.setDemo(false); }) : button("Lancer l'exemple", "btn--outline", function () { store.setDemo(true); }))));
  }

  /* Navigation ------------------------------------------------------------------------------------ */
  var VIEWS = { jour: viewDay, commandes: viewOrders, produits: viewProducts, ventes: viewSales, clients: viewClients, reglages: viewSettings };
  function current() { var id = location.hash.slice(1); return VIEWS[id] ? id : "jour"; }

  function refresh() {
    var id = current(), db = store.read();
    var key = main.contains(document.activeElement) ? document.activeElement.getAttribute("data-key") : null;
    ui.$("tip").hidden = true;
    main.className = "desk__main view--" + id;
    VIEWS[id]();
    if (key && main.querySelector('[data-key="' + key + '"]')) main.querySelector('[data-key="' + key + '"]').focus();
    document.querySelectorAll("[data-view]").forEach(function (a) {
      if (a.dataset.view === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    var badge = { commandes: db.orders.filter(function (o) { return o.status === "recue"; }).length, produits: store.products(db).filter(store.isLow).length };
    Object.keys(badge).forEach(function (k) {
      var el = document.querySelector('[data-badge="' + k + '"]');
      el.hidden = !badge[k];
      ui.render(el, badge[k], h("span.sr-only", null, k === "commandes" ? " à confirmer" : " en stock bas"));
    });
  }

  function start() {
    window.addEventListener("hashchange", function () { refresh(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
    var timer, width = window.innerWidth;
    window.addEventListener("resize", function () {
      if (window.innerWidth === width || current() !== "jour") return;
      width = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(refresh, 150);
    });
    store.onChange(refresh);
    refresh();
  }

  app.access.guard(start); // rien ne s'affiche avant la connexion
})();
