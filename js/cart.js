/* ==========================================================================
   cart.js
   Panier partagé par toutes les pages (localStorage), sans backend.

   - Bouton discret « Ajouter » → stepper − quantité + une fois choisi.
   - Pas adaptés à l'unité : 0,5 kg au poids, 1 à la pièce.
   - Tiroir accessible sur chaque page ; page Commande : js/commande.js.
   - Un retrait s'annule ; « Et avec ceci ? » propose ce qui manque au panier.
   - Le catalogue vient de js/catalog.js (généré depuis src/data.mjs).
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var STORAGE_KEY = "ilayfody_cart_v1";

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function initCart() {
    var catalog = app.catalog || {};
    var rootPath = document.documentElement.getAttribute("data-root") || "";
    var overlay = document.getElementById("cart-overlay");
    var drawer = overlay.querySelector(".cart-drawer");
    var status = document.querySelector("[data-cart-status]");
    var orderForm = document.querySelector('[data-form="order"]');
    var cart = load();
    var undo = null; // { cart, text } : l'état d'avant le dernier retrait
    var lastFocused = null;

    /* État ---------------------------------------------------------------- */
    function known(key) {
      return Object.prototype.hasOwnProperty.call(catalog, key) && catalog[key].price;
    }

    function normalize(key, qty) {
      var step = catalog[key].step;
      return Math.round(Math.round(qty / step) * step * 100) / 100;
    }

    function load() {
      var clean = {};
      try {
        var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        Object.keys(parsed).forEach(function (key) {
          var qty = Number(parsed[key]);
          if (known(key) && Number.isFinite(qty) && qty > 0) clean[key] = normalize(key, qty);
        });
      } catch (e) { /* stockage indisponible ou illisible */ }
      return clean;
    }

    function save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      } catch (e) { /* le panier reste utilisable en mémoire */ }
    }

    function getQty(key) { return cart[key] || 0; }

    function setQty(key, qty) {
      if (!known(key)) return;
      var next = qty <= 0 ? 0 : normalize(key, qty);
      if (next === getQty(key)) return;
      undo = next ? null : { cart: Object.assign({}, cart), text: catalog[key].name + " : retiré du panier." };
      if (next) cart[key] = next;
      else delete cart[key];
      save();
      render();
      var p = catalog[key];
      announce(next ? p.name + " : " + unitQty(next, p.unit) + " dans le panier." : p.name + " retiré du panier.");
      $$("[data-cart-count]").forEach(bump);
    }

    function total() {
      return Object.keys(cart).reduce(function (sum, key) {
        return sum + cart[key] * catalog[key].price;
      }, 0);
    }

    /* Formats -------------------------------------------------------------- */
    function money(value) { return Math.round(value).toLocaleString("fr-FR") + " Ar"; }
    function number(value) { return String(value).replace(".", ","); }
    function unitQty(value, unit) {
      return number(value) + " " + (unit === "pièce" && value > 1 ? "pièces" : unit);
    }

    function announce(message) {
      status.textContent = "";
      window.setTimeout(function () { status.textContent = message; }, 30);
    }

    function bump(el) {
      el.classList.remove("is-bumped");
      void el.offsetWidth;
      el.classList.add("is-bumped");
    }

    /* Rendu ---------------------------------------------------------------- */
    function make(tag, className, text) {
      var el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    }

    function iconButton(className, action, key, label, iconId) {
      var button = make("button", className);
      button.type = "button";
      button.setAttribute("data-line-" + action, key);
      button.setAttribute("aria-label", label);
      button.innerHTML = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-' + iconId + '"></use></svg>';
      return button;
    }

    function line(key) {
      var p = catalog[key], qty = cart[key];
      var row = make("div", "cart-item");
      var thumb = make("img", "cart-item__thumb");
      thumb.src = rootPath + p.image;
      thumb.alt = "";

      var name = make("a", "cart-item__name", p.name);
      name.href = rootPath + "produit/" + key + ".html";
      var main = make("div", "cart-item__main");
      main.appendChild(name);
      main.appendChild(make("p", "cart-item__detail", money(p.price) + " / " + p.unit));

      var stepper = make("div", "qty__stepper");
      stepper.appendChild(iconButton("qty__btn", "dec", key, "Diminuer la quantité de " + p.name, "minus"));
      stepper.appendChild(make("span", "qty__value", number(qty) + (p.unit === "kg" ? "\u00a0kg" : "")));
      stepper.appendChild(iconButton("qty__btn", "inc", key, "Augmenter la quantité de " + p.name, "plus"));

      row.appendChild(thumb);
      row.appendChild(main);
      row.appendChild(iconButton("cart-item__remove", "remove", key, "Retirer " + p.name + " du panier", "trash-2"));
      var foot = make("div", "cart-item__foot");
      foot.appendChild(stepper);
      foot.appendChild(make("span", "cart-item__total", money(qty * p.price)));
      row.appendChild(foot);
      return row;
    }

    /* « Et avec ceci ? » : trois produits qui ne sont pas encore au panier. */
    function suggest(box) {
      var keys = Object.keys(catalog).filter(function (key) { return known(key) && !cart[key]; }).slice(0, 3);
      box.hidden = !keys.length;
      box.textContent = "";
      box.appendChild(make("h3", "more__title", Object.keys(cart).length ? "Et avec ceci ?" : "Pour commencer"));
      var list = make("ul", "more__list");
      keys.forEach(function (key) {
        var p = catalog[key], item = make("li"), button = make("button", "more__item"), photo = make("span", "more__photo"), img = make("img");
        button.type = "button";
        button.setAttribute("data-line-add", key);
        button.setAttribute("aria-label", "Ajouter " + p.name + ", " + money(p.price) + " / " + p.unit);
        img.src = rootPath + p.image;
        img.alt = "";
        photo.appendChild(img);
        photo.insertAdjacentHTML("beforeend", '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-plus"></use></svg>');
        button.appendChild(photo);
        button.appendChild(make("span", "more__name", p.name));
        button.appendChild(make("span", "more__price", money(p.price) + " / " + p.unit));
        item.appendChild(button);
        list.appendChild(item);
      });
      box.appendChild(list);
    }

    /* Le bouton visible dans la zone où l'on agit (tiroir ou page). */
    function focusIn(selector) {
      var zone = overlay.classList.contains("is-open") ? drawer : document.querySelector("main");
      var target = $$(selector, zone).filter(function (el) { return el.offsetParent !== null; })[0];
      if (target) target.focus({ preventScroll: true });
    }

    function render() {
      var keys = Object.keys(cart);

      $$("[data-qty]").forEach(function (control) {
        var qty = getQty(control.getAttribute("data-qty"));
        control.querySelector("[data-qty-add]").hidden = qty > 0;
        control.querySelector(".qty__stepper").hidden = qty === 0;
        if (!qty) return;
        var sold = catalog[control.getAttribute("data-qty")].unit;
        control.querySelector("[data-qty-value]").textContent = number(qty) + (sold === "kg" ? "\u00a0kg" : "");
      });
      $$("[data-subtotal]").forEach(function (el) {
        var key = el.getAttribute("data-subtotal"), qty = getQty(key);
        el.hidden = !qty;
        if (qty) el.textContent = "Soit " + money(qty * catalog[key].price);
      });

      $$("[data-cart-count]").forEach(function (el) {
        el.textContent = String(keys.length);
        el.hidden = !keys.length;
      });
      $$("[data-cart-total]").forEach(function (el) { el.textContent = money(total()); });
      $$("[data-cart-label]").forEach(function (el) { el.textContent = keys.length + (keys.length > 1 ? " produits" : " produit"); el.hidden = !keys.length; });
      $$("[data-cart-undo]").forEach(function (el) {
        el.hidden = !undo;
        if (undo) el.querySelector("span").textContent = undo.text;
      });
      $$("[data-cart-more]").forEach(suggest);
      $$("[data-cart-filled]").forEach(function (el) { el.hidden = !keys.length; });
      $$("[data-cart-empty]").forEach(function (el) { el.hidden = keys.length > 0; });

      $$("[data-cart-list]").forEach(function (list) {
        // Garde le focus clavier sur le même bouton après reconstruction.
        var active = list.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
        list.textContent = "";
        keys.forEach(function (key) { list.appendChild(line(key)); });

        if (active) {
          var again = $$("button", list).filter(function (b) { return b.getAttribute("aria-label") === active; })[0];
          if (again) again.focus();
        }
      });
      if (app.onCart) app.onCart();
    }

    /* Tiroir ----------------------------------------------------------------- */
    function setDrawer(open) {
      if (open === overlay.classList.contains("is-open")) return;
      if (open) lastFocused = document.activeElement;

      overlay.classList.toggle("is-open", open);
      overlay.setAttribute("aria-hidden", String(!open));
      overlay.inert = !open;
      $$(".site-header, main, .site-footer, .back-to-top").forEach(function (el) { el.inert = open; });
      document.body.classList.toggle("menu-open", open);

      if (open) drawer.querySelector(".cart-drawer__close").focus();
      else if (lastFocused) lastFocused.focus();
    }

    /* Ce que la page Commande utilise (js/commande.js). */
    app.cart = {
      total: total, money: money,
      lines: function () {
        return Object.keys(cart).map(function (key) {
          var p = catalog[key];
          return { key: key, name: p.name, count: cart[key], qty: unitQty(cart[key], p.unit), total: money(cart[key] * p.price) };
        });
      },
      /* Ajoute d'anciennes lignes ; renvoie les noms de ce qui ne se vend plus en ligne. */
      add: function (lines) {
        var gone = [];
        lines.forEach(function (line) {
          if (known(line.key)) cart[line.key] = normalize(line.key, getQty(line.key) + line.count);
          else gone.push(line.name);
        });
        undo = null;
        save();
        render();
        return gone;
      },
      empty: function () { cart = {}; undo = null; save(); render(); }
    };

    /* Événements ------------------------------------------------------------- */
    document.addEventListener("click", function (event) {
      var button = event.target.closest("button, [data-cart-open], [data-cart-close]");
      if (!button) return;

      var control = button.closest("[data-qty]");
      if (control) {
        var key = control.getAttribute("data-qty");
        if (!known(key)) return;
        if (button.hasAttribute("data-qty-add")) {
          setQty(key, 1);
          control.querySelector("[data-qty-inc]").focus();
        } else {
          setQty(key, getQty(key) + (button.hasAttribute("data-qty-inc") ? 1 : -1) * catalog[key].step);
          if (!getQty(key)) control.querySelector("[data-qty-add]").focus();
        }
        return;
      }

      ["inc", "dec", "remove"].forEach(function (action) {
        var k = button.getAttribute("data-line-" + action);
        if (!k || !known(k)) return;
        setQty(k, action === "remove" ? 0 : getQty(k) + (action === "inc" ? 1 : -1) * catalog[k].step);
        if (!getQty(k)) focusIn("[data-cart-undo] button");
      });
      var added = button.getAttribute("data-line-add");
      if (added) {
        if (!getQty(added)) setQty(added, 1);
        focusIn('[data-line-inc="' + added + '"]');
      }
      if (button.hasAttribute("data-undo") && undo) {
        cart = undo.cart;
        undo = null;
        save();
        render();
        announce("Panier rétabli.");
        focusIn("[data-line-inc]");
      }

      if (button.hasAttribute("data-cart-open") && !orderForm) {
        event.preventDefault();
        setDrawer(true);
      }
      if (button.hasAttribute("data-cart-close")) setDrawer(false);
      if (button.hasAttribute("data-cart-clear")) {
        undo = { cart: cart, text: "Panier vidé." };
        cart = {};
        save();
        render();
        focusIn("[data-cart-undo] button");
        announce("Panier vidé.");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!overlay.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setDrawer(false);
        return;
      }
      if (event.key !== "Tab") return;

      var focusable = $$("a[href], button", drawer).filter(function (el) { return el.offsetParent !== null; });
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    function refresh() {
      cart = load();
      undo = null;
      render();
    }
    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY || event.key === null) refresh();
    });
    window.addEventListener("pagehide", function () { setDrawer(false); });
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) refresh();
    });

    render();
  }

  app.initCart = initCart;
})();
