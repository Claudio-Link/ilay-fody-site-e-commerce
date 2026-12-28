/* ==========================================================================
   ui.js
   Outils d'affichage communs : éléments, formats, dialogues, vitrail, ticket.
   Tout texte passe par textContent : les noms saisis ne sont jamais du HTML.
   ========================================================================== */
(function () {
  "use strict";

  var app = window.IlayFody, store = app.store;
  var SVG = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(id) { return document.getElementById(id); }

  function fill(el, children) {
    children.forEach(function (c) {
      if (Array.isArray(c)) fill(el, c);
      else if (c === null || c === undefined || c === false) return;
      else el.appendChild(c.nodeType ? c : document.createTextNode(String(c).replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (kg|g|ml|L)(?![\wÀ-ÿ])/g, "$1\u00a0$2")));
    });
    return el;
  }

  /* h("p.classe", { attributs, on: { click } }, enfants…) */
  function h(tag, props) {
    var parts = tag.split("."), el = document.createElement(parts.shift());
    if (parts.length) el.className = parts.join(" ");
    if (el.tagName === "BUTTON") el.type = "button";
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (k === "on") Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === "style") Object.keys(v).forEach(function (s) { el.style.setProperty(s, v[s]); });
      else if (v === true) el.setAttribute(k, "");
      else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v);
    });
    return fill(el, Array.prototype.slice.call(arguments, 2));
  }

  function s(tag, attrs) {
    var el = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function icon(id) {
    var el = s("svg", { class: "icon", "aria-hidden": "true", focusable: "false" });
    el.appendChild(s("use", { href: "#i-" + id }));
    return el;
  }

  function render(el) {
    el.textContent = "";
    return fill(el, Array.prototype.slice.call(arguments, 1));
  }

  /* Formats ------------------------------------------------------------------ */
  function money(v) { return Math.round(v).toLocaleString("fr-FR") + "\u00a0Ar"; }
  function qty(v, unit) {
    if (unit === "kg") {
      return Math.abs(v) < 1 && v !== 0 ? Math.round(v * 1000) + "\u00a0g" : v.toLocaleString("fr-FR", { maximumFractionDigits: 3 }) + "\u00a0kg";
    }
    return v.toLocaleString("fr-FR") + "\u00a0" + (Math.abs(v) > 1 ? "pièces" : "pièce");
  }
  function time(t) { return new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Indian/Antananarivo" }); }
  function date(t, opts) { return new Date(t).toLocaleDateString("fr-FR", Object.assign({ timeZone: "Indian/Antananarivo" }, opts || { day: "numeric", month: "long", year: "numeric" })); }
  function dayDate(day, opts) { return date(day + "T12:00:00+03:00", opts); }
  /* « 12 500 » → 12500 ; null si ce n'est pas un nombre positif. */
  function parse(text) {
    var clean = String(text).replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
    return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
  }
  var PAY = { CASH: "Espèces", MVOLA: "MVola", ORANGE_MONEY: "Orange Money", AIRTEL_MONEY: "Airtel Money", CHEQUE: "Chèque", VIREMENT: "Virement", OTHER: "Autre", CREDIT: "Crédit client" };
  /* « Espèces », « Mixte », « À encaisser »… */
  function payLabel(sale) {
    var kinds = {};
    sale.payments.forEach(function (p) { if (!p.back) kinds[p.method] = true; });
    kinds = Object.keys(kinds);
    return !kinds.length ? (sale.total ? "Non réglé" : "Rien à régler") : kinds.length > 1 ? "Mixte" : PAY[kinds[0]];
  }

  /* Messages ------------------------------------------------------------------ */
  function toast(message, bad) {
    var el = h("p.toast" + (bad ? ".toast--bad" : ""), null, message);
    var host = document.querySelector("dialog[open]:last-of-type") || document.body;
    host.appendChild($("toasts"));
    $("toasts").appendChild(el);
    window.setTimeout(function () { el.remove(); }, bad ? 7000 : 3200);
  }
  function attempt(fn) {
    try { fn(); return true; } catch (e) { toast(e.message, true); return false; }
  }

  /* Dialogue natif : focus piégé et Échap gérés par le navigateur. */
  function dialog(title, opts, build) {
    var el = h("dialog.sheet" + (opts.wide ? ".sheet--wide" : ""), { "aria-label": title });
    function close() { el.close(); }
    el.addEventListener("close", function () {
      document.body.appendChild($("toasts"));
      el.remove();
      if (opts.onClose) opts.onClose();
    });
    fill(el, [
      h("header.sheet__head", null, h("h2", null, title), h("button.sheet__x", { "aria-label": "Fermer", on: { click: close } }, icon("x"))),
      build(close)
    ]);
    document.body.appendChild(el);
    el.showModal();
    var first = el.querySelector("[data-first]");
    if (first) { first.focus(); if (first.select) first.select(); }
    return el;
  }

  function confirmBox(title, text, action, run) {
    dialog(title, {}, function (close) {
      return h("div.sheet__body", null, h("p", null, text), h("div.sheet__actions", null,
        h("button.btn.btn--outline", { "data-first": true, on: { click: close } }, "Ne rien changer"),
        h("button.btn.btn--danger", { on: { click: function () { if (attempt(run)) close(); } } }, action)));
    });
  }

  function field(label, input, hint) {
    return h("label.field", null, h("span.field__label", null, label), input, hint && h("small.field__hint", null, hint));
  }

  /* Pavé numérique, pour les entiers (grammes, ariary). */
  function keypad(input) {
    return h("div.keypad", null, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "back"].map(function (k) {
      return h("button", {
        "aria-label": k === "back" ? "Effacer le dernier chiffre" : k,
        on: { click: function () {
          // Le premier chiffre tapé remplace une valeur déjà proposée.
          var v = input.hasAttribute("data-fresh") && k !== "back" ? "" : input.value.replace(/\D/g, "");
          input.value = k === "back" ? v.slice(0, -1) : (v + k).slice(0, 9);
          input.dispatchEvent(new Event("input"));
        } }
      }, k === "back" ? icon("back") : k);
    }));
  }

  /* Info-bulle ------------------------------------------------------------------ */
  function tip(el, strong, rest) {
    function show() {
      var t = $("tip"), r = el.getBoundingClientRect();
      render(t, h("strong", null, strong), h("span", null, rest));
      t.hidden = false;
      var x = Math.max(8, Math.min(window.innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2));
      var y = r.top - t.offsetHeight - 8;
      t.style.left = x + "px";
      t.style.top = (y < 8 ? r.bottom + 8 : y) + "px";
    }
    function hide() { $("tip").hidden = true; }
    el.addEventListener("pointerenter", show);
    el.addEventListener("pointerleave", hide);
    el.addEventListener("focus", show);
    el.addEventListener("blur", hide);
  }

  /* Le vitrail du jour -----------------------------------------------------------
     Un morceau de verre par vente, posé de gauche à droite dans l'ordre de la
     journée ; la couleur est celle du rayon dominant. La date sert de graine :
     aucun jour n'a le même dessin. opts : min (morceaux), fresh (vient d'être
     posé), onPick, tips. */
  function dayWindow(host, sales, day, opts) {
    opts = opts || {};
    var w = host.clientWidth, H = host.clientHeight;
    if (!w || !H) return;
    var seed = 7;
    day.split("").forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) % 2147483000; });

    var want = Math.max(opts.min || 40, Math.ceil(sales.length * 1.15));
    var size = Math.sqrt(w * H / want) * 1.12, cells, edge;
    do {
      size *= 0.95;
      edge = [];
      cells = app.mosaic(w, H, size, seed + 1).filter(function (c) {
        if (c.poly.length < 3) return false;
        if (c.x > 0 && c.x < w && c.y > 0 && c.y < H) return true;
        edge.push(c); // à cheval sur le cadre : trop rogné pour porter une vente
        return false;
      });
    } while (cells.length < want);
    cells.sort(function (a, b) { return a.x - b.x; });

    var total = sales.reduce(function (sum, x) { return sum + x.total; }, 0);
    var svg = s("svg", {
      class: "window", viewBox: "0 0 " + w + " " + H, role: "img",
      "aria-label": "Vitrail du " + dayDate(day, { day: "numeric", month: "long" }) + " : " + sales.length + (sales.length > 1 ? " ventes, " : " vente, ") + money(total)
    });
    var lead = Math.max(1.2, Math.min(4, size * 0.05));
    cells.concat(edge).forEach(function (c, i) {
      var sale = sales[i];
      var pane = s("polygon", {
        points: c.poly.map(function (v) { return v.x.toFixed(1) + "," + v.y.toFixed(1); }).join(" "),
        class: "window__pane" + (sale ? " is-lit" : ""), "stroke-width": lead
      });
      if (sale) {
        var r = store.rayon(store.mainRayon(sale));
        pane.style.fill = r.color;
        pane.style.fillOpacity = 0.86 + c.r * 0.14;
        if (sale.id === opts.fresh && !reduced) {
          pane.classList.add("is-fresh");
          pane.style.transformOrigin = c.x + "px " + c.y + "px";
        }
        if (opts.tips) tip(pane, money(sale.total), "n° " + sale.n + ", " + time(sale.at) + ", " + r.name);
        if (opts.onPick) pane.addEventListener("click", function () { opts.onPick(sale); });
      }
      svg.appendChild(pane);
    });
    render(host, svg);
  }

  /* Ticket imprimé (80 mm) ---------------------------------------------------------- */
  function row(a, b, strong) { return h("div.print__row" + (strong ? ".print__row--big" : ""), null, h("span", null, a), h("span", null, b)); }
  function printHead(cfg) {
    return [h("h1", null, "Ilay Fody"), h("p", null, "Androhibe, Centre de Gaïa"), h("p", null, "Antananarivo 101"), h("p", null, "+261 37 60 694 93"),
      cfg.nif && h("p", null, "NIF " + cfg.nif), cfg.stat && h("p", null, "STAT " + cfg.stat)];
  }
  var printing = 0;
  function printSale(sale) {
    if (Date.now() - printing < 2000) return; // double appui
    printing = Date.now();
    var db = store.read(), cfg = db.settings;
    sale = store.find(db.sales, sale.id) || sale;
    var left = store.due(sale);
    render($("print"), printHead(cfg), h("hr"),
      store.isDemo() && h("p", null, h("strong", null, "EXEMPLE, SANS VALEUR")),
      sale.void && h("p", null, h("strong", null, "VENTE ANNULÉE")),
      h("p", null, h("strong", null, store.MODES[sale.mode])),
      row("Ticket n° " + sale.n, date(sale.at, { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + time(sale.at)),
      sale.day && row(dayDate(sale.day, { weekday: "short", day: "numeric", month: "short" }), sale.slot),
      sale.clientName && row("Client", sale.clientName), sale.clientPhone && row("Téléphone", sale.clientPhone),
      sale.address && row("Adresse", sale.address),
      row("Servi par", sale.seller), h("hr"),
      sale.lines.map(function (l) {
        // Consigne comprise : la somme des lignes doit retomber sur le total.
        return h("div", null, h("div", null, l.name + (l.deposit ? " (dont consigne " + money(l.deposit) + ")" : "")),
          row(qty(l.qty, l.unit) + " × " + money(l.price + (l.deposit || 0)), money(l.total + Math.round((l.deposit || 0) * l.qty))));
      }), h("hr"),
      sale.off > 0 && row("Remise " + sale.pct + " %", "- " + money(sale.off)),
      sale.fee > 0 && row("Livraison", money(sale.fee)),
      row("Total", money(sale.total), true),
      sale.payments.map(function (p) { return row(p.back ? "Rendu" : PAY[p.method] + (p.ref ? " " + p.ref : ""), money(Math.abs(p.amount))); }),
      sale.surplus > 0 && row("Gardé en crédit", money(sale.surplus)),
      left > 0 && row("Reste à payer", money(left), true),
      sale.note && h("div", null, "Note : " + sale.note),
      h("hr"), h("p", null, cfg.footer), sale.prints > 0 && h("p", null, (sale.prints + 1) + "e impression"));
    window.print();
    attempt(function () { store.markPrinted(sale.id); });
  }
  function printSession(session) {
    render($("print"), printHead(store.read().settings), h("hr"), h("p", null, h("strong", null, "Clôture de caisse")),
      store.isDemo() && h("p", null, h("strong", null, "EXEMPLE, SANS VALEUR")),
      row("Caisse de", session.seller), row("Ouverte", date(session.openedAt, { day: "2-digit", month: "2-digit" }) + " " + time(session.openedAt)),
      row("Fermée", date(session.closedAt, { day: "2-digit", month: "2-digit" }) + " " + time(session.closedAt)), h("hr"),
      row("Ventes", session.count), row("Annulées", session.voided), byRows(session).map(function (x) { return row(x[0], money(x[1])); }),
      row("Total", money(session.total), true), h("hr"),
      row("Fond de caisse", money(session.float)), session.refunds > 0 && row("Consignes remboursées", "- " + money(session.refunds)), row("Attendu en caisse", money(session.expected)), row("Compté", money(session.counted)), row("Écart", signed(session.counted - session.expected)));
    window.print();
  }
  function byRows(session) { return Object.keys(PAY).filter(function (k) { return session.by[k]; }).map(function (k) { return [PAY[k], session.by[k]]; }); }
  function signed(v) { return v === 0 ? "aucun" : (v > 0 ? "+\u00a0" : "−\u00a0") + money(Math.abs(v)); }

  function download(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = h("a", { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* Bandeau d'exemple, vitraux fixes ---------------------------------------------------- */
  $("demo-bar").hidden = !store.isDemo();
  $("demo-off").addEventListener("click", function () { store.setDemo(false); });
  document.documentElement.classList.toggle("is-demo", store.isDemo());

  app.ui = {
    $: $, h: h, s: s, icon: icon, render: render, money: money, qty: qty, time: time, date: date, dayDate: dayDate, parse: parse, PAY: PAY, payLabel: payLabel, byRows: byRows,
    toast: toast, attempt: attempt, dialog: dialog, confirm: confirmBox, field: field, keypad: keypad, tip: tip,
    dayWindow: dayWindow, printSale: printSale, printSession: printSession, signed: signed, download: download
  };
})();
