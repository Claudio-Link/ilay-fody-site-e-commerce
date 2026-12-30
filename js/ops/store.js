/* ==========================================================================
   store.js
   Données de la boutique, partagées par la caisse et la gestion.

   Tout est gardé dans le navigateur (localStorage) : aucun serveur.
   Chaque écriture relit d'abord le stockage, pour que deux onglets ouverts
   ne s'écrasent pas. Une écriture impossible lève une erreur : une vente
   non enregistrée ne doit jamais passer pour enregistrée.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var LIVE = "ilayfody_ops_v1", DEMO = "ilayfody_ops_demo_v1", FLAG = "ilayfody_ops_demo";
  var base = app.opsCatalog;
  var listeners = [];

  function isDemo() { return localStorage.getItem(FLAG) === "1"; }
  function key() { return isDemo() ? DEMO : LIVE; }

  var LISTS = ["sales", "sessions", "orders", "held", "moves", "clients", "credits", "returns", "closures"];

  function empty() {
    return {
      v: 2, seq: 0, products: {}, sales: [], sessions: [], orders: [], held: [], moves: [],
      clients: [], credits: [], returns: [], closures: [],
      settings: { sellers: [], nif: "", stat: "", footer: "La terre nourrit, les gens unissent." }
    };
  }

  /* Version 1 (un seul paiement par vente, sans client) → version 2. */
  function migrate(db) {
    if (!db || db.v !== 1 || !Array.isArray(db.sales) || !Array.isArray(db.sessions)) return db;
    var old = { especes: ["CASH", ""], mobile: ["OTHER", "Mobile money"], carte: ["OTHER", "Carte"] };
    db.sales.forEach(function (s) {
      var m = old[s.pay] || ["OTHER", ""], pay = function (amount) {
        return { at: s.at, session: s.session, method: m[0], amount: amount, ref: [m[1], s.ref].filter(Boolean).join(" ") };
      };
      s.payments = [pay(s.given)];
      if (s.given > s.total) s.payments.push(Object.assign(pay(s.total - s.given), { back: true }));
      Object.assign(s, { off: s.gross - s.total, deposit: 0, fee: 0, surplus: 0, client: null, clientName: "", mode: "IN_STORE", status: "DELIVERED", prints: 0 });
      s.lines.forEach(function (l) { l.deposit = 0; });
      delete s.pay; delete s.given; delete s.ref;
    });
    db.sessions.forEach(function (s) {
      if (!s.closedAt) return;
      s.by = { CASH: s.especes || 0, OTHER: (s.mobile || 0) + (s.carte || 0) };
      s.refunds = 0;
      delete s.especes; delete s.mobile; delete s.carte;
    });
    LISTS.forEach(function (k) { if (!db[k]) db[k] = []; });
    db.v = 2;
    return db;
  }

  function valid(db) {
    return !!db && db.v === 2 && Number.isFinite(db.seq) &&
      LISTS.every(function (k) { return Array.isArray(db[k]); }) &&
      ["products", "settings"].every(function (k) { return db[k] && typeof db[k] === "object" && !Array.isArray(db[k]); }) &&
      Array.isArray(db.settings.sellers) &&
      db.sales.every(function (s) { return s && Array.isArray(s.lines) && Array.isArray(s.payments) && Number.isFinite(s.total) && Number.isFinite(s.at); });
  }

  function read() {
    var raw = localStorage.getItem(key());
    if (!raw) return empty();
    var db = null;
    try { db = migrate(JSON.parse(raw)); } catch (e) { /* traité ci-dessous */ }
    if (valid(db)) return db;
    // Illisible : on met la copie de côté plutôt que de l'écraser.
    localStorage.setItem(key() + "_illisible_" + Date.now(), raw);
    localStorage.removeItem(key());
    return empty();
  }

  function write(db) {
    try {
      localStorage.setItem(key(), JSON.stringify(db));
    } catch (e) {
      throw new Error("Enregistrement impossible : le stockage de ce navigateur est plein ou bloqué. Exportez une sauvegarde depuis la gestion.");
    }
  }

  function update(fn) {
    var db = read();
    var result = fn(db);
    write(db);
    notify();
    return result;
  }

  function notify() { listeners.forEach(function (fn) { fn(); }); }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* Dates : toujours à l'heure d'Antananarivo (UTC+3, sans heure d'été),
     quel que soit le réglage de l'appareil. ---------------------------------- */
  var TZ = 3 * 3600e3, DAY = 86400e3;
  function dayKey(time) { return new Date(time + TZ).toISOString().slice(0, 10); }
  function moment(day, hour) { return Date.parse(day + "T" + hour + ":00+03:00"); }
  function weekday(day) { return new Date(day + "T00:00:00Z").getUTCDay(); } // 0 = dimanche
  function addDays(day, n) { return new Date(Date.parse(day + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10); }
  function lastDays(n) {
    var out = [], today = dayKey(Date.now());
    for (var i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
    return out;
  }

  /* Remise au client ---------------------------------------------------------- */
  var MODES = { IN_STORE: "Achat magasin", TO_PICKUP: "À récupérer", TO_DELIVER: "À livrer" };
  var SLOTS = [["11h30 - 12h30", "11:30", "12:30"], ["12h30 - 13h30", "12:30", "13:30"], ["16h30 - 17h30", "16:30", "17:30"], ["18h30 - 19h30", "18:30", "19:30"]];
  var ASAP = "Dès que possible";
  var CLOSES = { IN_STORE: ["magasin"], TO_PICKUP: ["magasin", "retrait"], TO_DELIVER: ["magasin", "livraison"] };

  /* Une fermeture vaut de son heure de début à son heure de fin : fermé à
     partir de 14h, le matin reste ouvert. */
  function closureAt(db, mode, time) {
    return db.closures.filter(function (c) {
      return CLOSES[mode].indexOf(c.type) >= 0 && time >= c.start && time < c.end &&
        (c.weekday === null || c.weekday === weekday(dayKey(time)));
    })[0] || null;
  }
  function slotFree(db, mode, day, slot) {
    if (moment(day, slot[2]) <= Date.now()) return false;
    return !closureAt(db, mode, Math.max(moment(day, slot[1]), day === dayKey(Date.now()) ? Date.now() : 0));
  }
  /* Raison pour laquelle un jour est refusé, ou "" s'il convient. */
  function dayBlocked(db, mode, day) {
    var wd = weekday(day);
    if (day < dayKey(Date.now())) return "Date passée";
    if (mode === "TO_PICKUP" && wd === 0) return "Pas de retrait le dimanche";
    if (mode === "TO_DELIVER") {
      if (wd !== 2 && wd !== 5) return "Livraison le mardi et le vendredi";
      if (Date.now() >= moment(addDays(day, -1), "12:00")) return "Trop tard : à commander la veille avant 12h";
    }
    if (SLOTS.some(function (x) { return slotFree(db, mode, day, x); })) return "";
    var c = SLOTS.map(function (x) { return closureAt(db, mode, moment(day, x[1])); }).filter(Boolean)[0];
    return c ? "Fermé" + (c.note ? " : " + c.note : "") : "Plus de créneau aujourd'hui";
  }
  function slotsFor(db, mode, day) {
    var free = SLOTS.filter(function (x) { return slotFree(db, mode, day, x); }).map(function (x) { return x[0]; });
    return free.length ? [ASAP].concat(free) : [];
  }

  /* Produits : catalogue du site + réglages de la boutique ------------------ */
  function products(db) {
    db = db || read();
    var known = {};
    var list = base.products.map(function (p) {
      known[p.id] = true;
      return Object.assign({ stock: null, min: null, deposit: 0, active: true, sitePrice: p.price, siteUnit: p.unit, onSite: true }, p, db.products[p.id]);
    });
    Object.keys(db.products).forEach(function (id) {
      if (!known[id]) list.push(Object.assign({ id: id, stock: null, min: null, deposit: 0, active: true, onSite: false }, db.products[id]));
    });
    return list;
  }

  function saveProduct(id, patch) {
    return update(function (db) {
      id = id || "p-" + uid();
      db.products[id] = Object.assign({}, db.products[id], patch);
      return id;
    });
  }

  function round3(n) { return Math.round(n * 1000) / 1000; }

  function shift(db, id, delta) {
    var p = products(db).filter(function (x) { return x.id === id; })[0];
    if (!p || p.stock === null) return;
    db.products[id] = Object.assign({}, db.products[id], { stock: round3(p.stock + delta) });
  }

  function moveStock(id, kind, qty) {
    update(function (db) {
      var p = products(db).filter(function (x) { return x.id === id; })[0];
      var before = p.stock || 0;
      var after = kind === "inventaire" ? qty : before + (kind === "perte" ? -qty : qty);
      db.products[id] = Object.assign({}, db.products[id], { stock: round3(after) });
      db.moves.unshift({ at: Date.now(), p: id, name: p.name, unit: p.unit, kind: kind, qty: qty, after: round3(after) });
      db.moves.length = Math.min(db.moves.length, 300);
    });
  }

  function isLow(p) { return p.active && p.stock !== null && p.stock <= (p.min || 0); }

  /* Ventes ------------------------------------------------------------------ */
  /* La remise porte sur les produits, jamais sur la consigne ni la livraison. */
  function totals(t) {
    var gross = 0, deposit = 0;
    t.lines.forEach(function (l) { gross += l.total; deposit += Math.round((l.deposit || 0) * l.qty); });
    var off = Math.round(gross * (t.pct || 0) / 100), fee = t.mode === "TO_DELIVER" ? t.fee || 0 : 0;
    return { gross: gross, off: off, deposit: deposit, fee: fee, total: gross - off + deposit + fee };
  }
  function paid(sale) { return sale.payments.reduce(function (s, p) { return s + p.amount; }, 0) - sale.surplus; }
  function due(sale) { return sale.void ? 0 : sale.total - paid(sale); }

  /* Clients, crédit, dette, consignes ------------------------------------------ */
  function find(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }
  function digits(t) { return String(t || "").replace(/\D/g, "").slice(-9); }

  function saveClient(data, id) {
    return update(function (db) {
      var twin = digits(data.phone).length === 9 && db.clients.filter(function (c) { return c.id !== id && digits(c.phone) === digits(data.phone); })[0];
      if (twin) throw new Error("Ce numéro est déjà celui de " + twin.name + ".");
      var c = id && find(db.clients, id);
      if (!c) { c = { id: uid(), at: Date.now(), credit: 0 }; db.clients.push(c); }
      Object.assign(c, { name: data.name, phone: data.phone || "", address: data.address || "" });
      return c.id;
    });
  }

  /* Seul endroit qui touche au solde : la somme du journal = le solde. */
  function moveCredit(db, clientId, amount, kind, saleId) {
    var c = find(db.clients, clientId);
    if (!c) throw new Error("Client introuvable.");
    if (c.credit + amount < 0) throw new Error("Le crédit de " + c.name + " ne suffit pas (" + c.credit.toLocaleString("fr-FR") + " Ar).");
    c.credit += amount;
    db.credits.push({ at: Date.now(), client: clientId, amount: amount, after: c.credit, kind: kind, sale: saleId || null });
  }

  function clientSales(db, id) { return db.sales.filter(function (s) { return s.client === id && !s.void; }); }
  /* Une commande pas encore remise n'est pas une dette. */
  function debt(db, id) {
    return clientSales(db, id).reduce(function (sum, s) { return sum + (s.status === "DELIVERED" ? due(s) : 0); }, 0);
  }

  function bottles(db, id) {
    var out = {};
    function add(x, qty) {
      var k = x.p + "|" + x.deposit;
      out[k] = out[k] || { key: k, p: x.p, name: x.name, deposit: x.deposit, max: 0 };
      out[k].max += qty;
    }
    clientSales(db, id).forEach(function (s) {
      if (s.status === "DELIVERED") s.lines.forEach(function (l) { if (l.deposit > 0) add(l, l.qty); });
    });
    db.returns.forEach(function (r) { if (r.client === id) r.items.forEach(function (i) { add(i, -i.qty); }); });
    return Object.keys(out).map(function (k) { return out[k]; });
  }

  function returnBottles(clientId, items, action) {
    return update(function (db) {
      var session = currentSession(db), have = bottles(db, clientId), total = 0;
      if (!session) throw new Error("Ouvrez la caisse avant d'enregistrer un retour.");
      items = items.filter(function (i) { return i.qty > 0; }).map(function (i) {
        var b = have.filter(function (x) { return x.key === i.key; })[0];
        if (!b || i.qty > b.max) throw new Error("Ce client n'a pas autant de contenants à rendre.");
        total += b.deposit * i.qty;
        return { p: b.p, name: b.name, deposit: b.deposit, qty: i.qty };
      });
      if (!items.length) throw new Error("Indiquez au moins un contenant.");
      var back = { id: uid(), at: Date.now(), client: clientId, session: session.id, items: items, total: total, action: action };
      db.returns.push(back);
      if (action === "CREDITER") moveCredit(db, clientId, total, "Retour de consigne");
      return back;
    });
  }

  function currentSession(db) {
    return (db || read()).sessions.filter(function (s) { return !s.closedAt; })[0] || null;
  }

  function openSession(seller, float) {
    return update(function (db) {
      if (currentSession(db)) throw new Error("Une caisse est déjà ouverte.");
      var s = { id: uid(), seller: seller, openedAt: Date.now(), float: float, closedAt: null };
      db.sessions.push(s);
      db.settings.sellers = [seller].concat(db.settings.sellers.filter(function (n) { return n !== seller; })).slice(0, 12);
      return s;
    });
  }

  /* Tiroir : tout ce qui est entré ou sorti pendant cette caisse. */
  function sessionReport(db, session) {
    var r = { count: 0, total: 0, voided: 0, by: {}, refunds: 0 };
    db.sales.forEach(function (s) {
      if (s.void) { if (s.void.session === session.id || s.session === session.id) r.voided++; return; }
      if (s.session === session.id) { r.count++; r.total += s.total; }
      s.payments.forEach(function (p) { if (p.session === session.id) r.by[p.method] = (r.by[p.method] || 0) + p.amount; });
    });
    db.returns.forEach(function (x) { if (x.session === session.id && x.action === "REMBOURSER") r.refunds += x.total; });
    r.expected = session.float + (r.by.CASH || 0) - r.refunds;
    return r;
  }

  function closeSession(counted) {
    return update(function (db) {
      var s = currentSession(db);
      if (!s) throw new Error("Aucune caisse n'est ouverte.");
      Object.assign(s, sessionReport(db, s), { counted: counted, closedAt: Date.now() });
      return s;
    });
  }

  /* list : [{ method, amount, ref }]. surplus : "change" (rendu en espèces) ou "credit". */
  function addPayments(db, sale, session, list, surplus) {
    var left = due(sale), sum = 0, credit = 0;
    list.forEach(function (p) {
      if (!Number.isInteger(p.amount) || p.amount <= 0) throw new Error("Un montant de règlement est invalide.");
      sum += p.amount;
      if (p.method === "CREDIT") credit += p.amount;
    });
    if (credit > left) throw new Error("Le crédit utilisé dépasse ce qui reste à payer.");
    if (credit) {
      moveCredit(db, sale.client, -credit, "Crédit utilisé", sale.id);
      list = list.filter(function (p) { return p.method !== "CREDIT"; }).concat({ method: "CREDIT", amount: credit });
    }
    list.forEach(function (p) {
      sale.payments.push({ at: Date.now(), session: session.id, method: p.method, amount: p.amount, ref: p.ref || "" });
    });
    var over = sum - left;
    if (over <= 0) return;
    if (surplus === "credit") {
      moveCredit(db, sale.client, over, "Trop-perçu", sale.id);
      sale.surplus += over;
    } else {
      sale.payments.push({ at: Date.now(), session: session.id, method: "CASH", amount: -over, ref: "", back: true });
    }
  }

  function needSession(db) {
    var session = currentSession(db);
    if (!session) throw new Error("La caisse a été clôturée. Rouvrez-la avant d'encaisser.");
    return session;
  }

  function sell(ticket, list, surplus) {
    return update(function (db) {
      var session = needSession(db), client = find(db.clients, ticket.client);
      if (!client) throw new Error("Choisissez un client enregistré avant d'encaisser.");
      if (!ticket.lines.length) throw new Error("Le ticket est vide.");
      var closed = ticket.mode === "IN_STORE" && closureAt(db, "IN_STORE", Date.now());
      if (closed) throw new Error("Le magasin est fermé en ce moment" + (closed.note ? " : " + closed.note : "") + ".");
      if (ticket.mode !== "IN_STORE") {
        var no = ticket.day ? dayBlocked(db, ticket.mode, ticket.day) : "choisissez une date";
        if (no) throw new Error("Date à revoir : " + no + ".");
        if (slotsFor(db, ticket.mode, ticket.day).indexOf(ticket.slot) < 0) throw new Error("Ce créneau n'est plus disponible.");
        if (ticket.mode === "TO_DELIVER" && !ticket.address) throw new Error("Indiquez l'adresse de livraison.");
      }
      var need = {};
      ticket.lines.forEach(function (l) { if (l.p) need[l.p] = (need[l.p] || 0) + l.qty; });
      products(db).forEach(function (p) {
        if (need[p.id] && p.stock !== null && round3(need[p.id]) > p.stock) throw new Error("Stock insuffisant pour " + p.name + ". Corrigez le stock dans la gestion s'il est faux.");
      });
      if (ticket.order) {
        var order = find(db.orders, ticket.order);
        if (order && order.status === "encaissee") throw new Error("Cette commande a déjà été encaissée.");
        if (order) order.status = "encaissee";
      }
      var t = totals(ticket), store = ticket.mode === "IN_STORE";
      var sale = {
        id: uid(), n: ++db.seq, at: Date.now(), seller: session.seller, session: session.id,
        client: client.id, clientName: client.name, clientPhone: client.phone,
        mode: ticket.mode, status: store ? "DELIVERED" : "PENDING",
        day: store ? null : ticket.day, slot: store ? "" : ticket.slot, address: ticket.mode === "TO_DELIVER" ? ticket.address : "", note: ticket.note || "",
        lines: ticket.lines.map(function (l) {
          return { p: l.p, name: l.name, rayon: l.rayon, unit: l.unit, qty: l.qty, price: l.price, deposit: l.deposit || 0, total: l.total };
        }),
        pct: ticket.pct || 0, gross: t.gross, off: t.off, deposit: t.deposit, fee: t.fee, total: t.total,
        payments: [], surplus: 0, prints: 0, order: ticket.order || null, void: null
      };
      addPayments(db, sale, session, list, surplus);
      sale.lines.forEach(function (l) { shift(db, l.p, -l.qty); });
      db.sales.push(sale);
      return sale;
    });
  }

  /* Encaisser plus tard une vente notée sans paiement, ou le reste d'un acompte. */
  function settle(id, list, surplus) {
    return update(function (db) {
      var session = needSession(db), sale = find(db.sales, id);
      if (!sale || due(sale) <= 0) throw new Error("Cette vente est déjà soldée.");
      if (!list.length) throw new Error("Indiquez un règlement.");
      addPayments(db, sale, session, list, surplus);
      return sale;
    });
  }
  function handOver(id) {
    update(function (db) {
      var sale = find(db.sales, id);
      if (sale && !sale.void) sale.status = "DELIVERED";
    });
  }
  function markPrinted(id) {
    update(function (db) {
      var sale = find(db.sales, id);
      if (sale) { sale.prints = (sale.prints || 0) + 1; sale.printedAt = Date.now(); }
    });
  }

  /* Annulable tant que tout son argent est dans la caisse ouverte : après la
     clôture, les espèces ont été comptées et ne doivent plus bouger. */
  function canVoid(db, sale) {
    var s = currentSession(db);
    return !sale.void && !!s && (s.id === sale.session || sale.status !== "DELIVERED") &&
      sale.payments.every(function (p) { return p.session === s.id; });
  }

  function voidSale(id, why) {
    update(function (db) {
      var sale = find(db.sales, id);
      if (!sale || !canVoid(db, sale)) throw new Error("Cette vente ne peut plus être annulée.");
      if (sale.surplus) moveCredit(db, sale.client, -sale.surplus, "Annulation du trop-perçu", id);
      var used = sale.payments.reduce(function (s, p) { return s + (p.method === "CREDIT" ? p.amount : 0); }, 0);
      if (used) moveCredit(db, sale.client, used, "Crédit restitué", id);
      sale.void = { at: Date.now(), why: why, session: currentSession(db).id };
      if (sale.client && bottles(db, sale.client).some(function (b) { return b.max < 0; })) {
        throw new Error("Les contenants consignés de cette vente ont déjà été rendus : elle ne peut plus être annulée.");
      }
      sale.lines.forEach(function (l) { shift(db, l.p, l.qty); });
      db.orders.forEach(function (o) { if (o.id === sale.order) o.status = "prete"; });
    });
  }

  function salesOn(db, day) {
    return db.sales.filter(function (s) { return !s.void && dayKey(s.at) === day; });
  }

  /* Rayon qui pèse le plus dans la vente : il donne la couleur du verre. */
  function mainRayon(sale) {
    var sums = {}, best = null;
    sale.lines.forEach(function (l) {
      sums[l.rayon] = (sums[l.rayon] || 0) + l.total;
      if (best === null || sums[l.rayon] > sums[best]) best = l.rayon;
    });
    return best;
  }

  /* Commandes du site : relit l'e-mail composé par js/cart.js --------------- */
  function parseOrder(text) {
    var order = { name: "", phone: "", mode: "Retrait en boutique", place: "", note: "", lines: [] };
    var list = products(), inNote = false, wish = "";
    text.split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/^[\s>]+/, "").replace(/[\u00a0\u202f]/g, " ").trim();
      var item = line.match(/^[-–•*]\s*(.+?)\s*:\s*(\d+(?:[.,]\d+)?)\s*(kg|pièces?)\s*=\s*([\d ]+)\s*Ar/i);
      var day = line.match(/^Jour souhaité\s*:\s*(.+)$/i);
      var field = line.match(/^(Nom|Téléphone|Lieu|Remarques)\s*:\s*(.*)$/i);
      if (item) {
        var qty = Number(item[2].replace(",", ".")), total = Number(item[4].replace(/ /g, ""));
        if (!(qty > 0)) return;
        var p = list.filter(function (x) { return x.name.toLowerCase() === item[1].toLowerCase(); })[0];
        order.lines.push({
          p: p ? p.id : null, name: p ? p.name : item[1], rayon: p ? p.rayon : "epicerie-fine",
          unit: item[3].toLowerCase() === "kg" ? "kg" : "pièce", qty: qty, price: Math.round(total / qty), total: total
        });
      } else if (day && !inNote) {
        wish = day[1];
      } else if (field) {
        var k = { nom: "name", "téléphone": "phone", lieu: "place", remarques: "note" }[field[1].toLowerCase()];
        order[k] = field[2];
        inNote = k === "note";
      } else if (/^Merci !?$/i.test(line)) {
        inNote = false;
      } else if (/^(Livraison à confirmer|Retrait en boutique)$/i.test(line)) {
        order.mode = line;
      } else if (inNote && line) {
        order.note += "\n" + line;
      }
    });
    if (wish) order.note = "Pour " + wish + (order.note ? "\n" + order.note : "");
    return order.lines.length ? order : null;
  }

  /* Sauvegarde --------------------------------------------------------------- */
  function exportAll() { return JSON.stringify(read(), null, 1); }
  function importAll(text) {
    var db = null;
    try { db = migrate(JSON.parse(text)); } catch (e) { /* traité ci-dessous */ }
    if (!valid(db)) throw new Error("Ce fichier n'est pas une sauvegarde Ilay Fody.");
    write(db);
    notify();
  }

  /* Exemple : un mois fictif, rangé à part des vraies données ----------------- */
  function demoData() {
    var seed = 20261;
    function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function pick(list) { return list[Math.floor(rand() * list.length)]; }

    var db = empty();
    db.settings.sellers = ["Vendeur A", "Vendeur B"];
    db.products = {
      "pain-campagne": { price: 9000, stock: 7, min: 4 },
      "tomate-cerise": { stock: 12.4, min: 3 },
      bananes: { stock: 2.5, min: 5 },
      "galet-itremo": { stock: 3.2, min: 1 },
      "cafe-blend": { stock: 18, min: 6 },
      "confiture-fraise": { stock: 3, min: 4 },
      "demo-jus": { name: "Jus consigné (exemple)", rayon: "glaces", price: 6000, unit: "pièce", deposit: 1000, stock: 24, min: 6 },
      "gelato-coco": { stock: 11, min: 4 },
      "demo-saucisse": { name: "Saucisse (exemple)", rayon: "boucherie", price: 42000, unit: "kg", stock: 6, min: 2 },
      "demo-savon": { name: "Savon (exemple)", rayon: "bien-etre", price: 8000, unit: "pièce", stock: 22, min: 5 }
    };
    var list = products(db).filter(function (p) { return p.price; });
    list = list.concat(list.filter(function (p) { return p.rayon === "fruits-legumes" || p.id === "pain-campagne"; }));

    db.clients = [["Client exemple 1", 0], ["Client exemple 2", 15000], ["Client exemple 3", 0], ["Client exemple 4", 0]].map(function (c, i) {
      return { id: "demo-c" + (i + 1), at: Date.now(), name: c[0], phone: "+261 00 00 000 0" + (i + 1), address: "Quartier d'exemple", credit: 0 };
    });
    moveCredit(db, "demo-c2", 15000, "Solde de départ");

    var days = lastDays(30), today = dayKey(Date.now());
    days.forEach(function (day) {
      var open = moment(day, "08:00"), close = open + 10 * 3600e3;
      var isToday = day === today;
      if (!isToday && weekday(day) === 0) return;
      if (isToday) {
        close = Math.min(close, Date.now());
        open = Math.min(open, close - 3600e3);
      }
      var session = { id: uid(), seller: pick(db.settings.sellers), openedAt: open, float: 50000, closedAt: null };
      db.sessions.push(session);
      var times = [], n = isToday ? 31 : 18 + Math.floor(rand() * 26);
      for (var i = 0; i < n; i++) times.push(open + rand() * (close - open));
      times.sort(function (a, b) { return a - b; }).forEach(function (at) {
        var lines = [], used = {}, count = 1 + Math.floor(rand() * 3.4);
        while (count--) {
          var p = pick(list);
          if (used[p.id]) continue;
          used[p.id] = true;
          var qty = p.unit === "kg" ? Math.round((0.15 + rand() * 1.1) * (p.price > 100000 ? 0.3 : 1) * 200) / 200 : 1 + Math.floor(rand() * 2);
          lines.push({ p: p.id, name: p.name, rayon: p.rayon, unit: p.unit, qty: qty, price: p.price, deposit: p.deposit, total: Math.round(qty * p.price) });
        }
        var t = totals({ lines: lines }), pay = pick(["CASH", "CASH", "CASH", "MVOLA", "ORANGE_MONEY", "AIRTEL_MONEY"]);
        var c = pick(db.clients), later = rand() < 0.02, given = pay === "CASH" ? Math.ceil(t.total / 5000) * 5000 : t.total;
        var row = function (amount, back) { return { at: Math.round(at), session: session.id, method: pay, amount: amount, ref: "", back: back }; };
        db.sales.push(Object.assign({
          id: uid(), n: ++db.seq, at: Math.round(at), seller: session.seller, session: session.id, lines: lines, pct: 0,
          client: c.id, clientName: c.name, clientPhone: c.phone, mode: "IN_STORE", status: "DELIVERED", day: null, slot: "", address: "", note: "",
          payments: later ? [] : given > t.total ? [row(given), row(t.total - given, true)] : [row(given)],
          surplus: 0, prints: rand() < 0.8 ? 1 : 0, order: null, void: null
        }, t));
      });
      if (!isToday) {
        var r = sessionReport(db, session);
        Object.assign(session, r, { counted: r.expected + pick([0, 0, 0, -500, 200, -1000]), closedAt: close + 600e3 });
      }
    });

    function order(name, status, ids, mode, note, hours) {
      db.orders.push({
        id: uid(), at: Date.now() - hours * 3600e3, name: name, phone: "+261 00 00 000 00", mode: mode, place: mode[0] === "L" ? "Quartier d'exemple" : "", note: note, status: status,
        lines: ids.map(function (x) {
          var p = products(db).filter(function (q) { return q.id === x[0]; })[0];
          return { p: p.id, name: p.name, rayon: p.rayon, unit: p.unit, qty: x[1], price: p.price, deposit: p.deposit, total: Math.round(p.price * x[1]) };
        })
      });
    }
    order("Client exemple 1", "recue", [["tomate-cerise", 1], ["pain-campagne", 2]], "Retrait en boutique", "Pas trop mûres, merci.", 1);
    order("Client exemple 2", "recue", [["gelato-coco", 2]], "Livraison à confirmer", "", 2);
    order("Client exemple 3", "preparation", [["bananes", 1.5], ["cafe-blend", 1], ["confiture-fraise", 1]], "Retrait en boutique", "", 4);
    order("Client exemple 4", "prete", [["galet-itremo", 0.5]], "Retrait en boutique", "Je passe avant 17h.", 6);
    return db;
  }

  function setDemo(on) {
    if (on) {
      localStorage.setItem(FLAG, "1");
      write(demoData());
    } else {
      localStorage.removeItem(FLAG);
      localStorage.removeItem(DEMO);
    }
    location.reload();
  }

  window.addEventListener("storage", function (e) {
    if (e.key === FLAG) location.reload();
    else if (e.key === key() || e.key === null) notify();
  });

  app.store = {
    rayons: base.rayons,
    rayon: function (id) { return base.rayons.filter(function (r) { return r.id === id; })[0] || { id: id, name: "Autre", color: "#727970" }; },
    read: read, update: update, uid: uid, onChange: function (fn) { listeners.push(fn); },
    isDemo: isDemo, setDemo: setDemo, dayKey: dayKey, lastDays: lastDays,
    products: products, saveProduct: saveProduct, moveStock: moveStock, isLow: isLow,
    addDays: addDays, moment: moment, weekday: weekday, MODES: MODES, ASAP: ASAP, dayBlocked: dayBlocked, slotsFor: slotsFor, closureAt: closureAt,
    totals: totals, paid: paid, due: due, find: find, digits: digits, saveClient: saveClient, clientSales: clientSales, debt: debt, bottles: bottles, returnBottles: returnBottles,
    currentSession: currentSession, openSession: openSession, closeSession: closeSession, sessionReport: sessionReport,
    sell: sell, settle: settle, handOver: handOver, markPrinted: markPrinted, canVoid: canVoid, voidSale: voidSale, salesOn: salesOn, mainRayon: mainRayon,
    parseOrder: parseOrder, exportAll: exportAll, importAll: importAll
  };
})();
