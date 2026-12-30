/* ==========================================================================
   cart.js
   Panier partagé par toutes les pages (localStorage), sans backend.

   - Bouton discret « Ajouter » → stepper − quantité + une fois choisi.
   - Pas adaptés à l'unité : 0,5 kg au poids, 1 à la pièce.
   - Tiroir accessible sur chaque page ; page Commande pour l'envoi.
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

      var main = make("div", "cart-item__main");
      var top = make("div", "cart-item__top");
      var name = make("a", "cart-item__name", p.name);
      name.href = rootPath + "produit/" + key + ".html";
      top.appendChild(name);
      top.appendChild(iconButton("cart-item__remove", "remove", key, "Retirer " + p.name + " du panier", "trash-2"));

      var bottom = make("div", "cart-item__bottom");
      var stepper = make("div", "qty__stepper");
      stepper.appendChild(iconButton("qty__btn", "dec", key, "Diminuer la quantité de " + p.name, "minus"));
      stepper.appendChild(make("span", "qty__value", number(qty)));
      stepper.appendChild(iconButton("qty__btn", "inc", key, "Augmenter la quantité de " + p.name, "plus"));
      bottom.appendChild(stepper);
      bottom.appendChild(make("span", "cart-item__total", money(qty * p.price)));

      main.appendChild(top);
      main.appendChild(make("p", "cart-item__detail", money(p.price) + " / " + p.unit));
      main.appendChild(bottom);
      row.appendChild(thumb);
      row.appendChild(main);
      return row;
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
      $$("[data-cart-filled]").forEach(function (el) { el.hidden = !keys.length; });
      $$("[data-cart-empty]").forEach(function (el) { el.hidden = keys.length > 0; });

      $$("[data-cart-list]").forEach(function (list) {
        // Garde le focus clavier sur le même bouton après reconstruction.
        var active = list.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
        list.textContent = "";
        keys.forEach(function (key) { list.appendChild(line(key)); });

        if (!keys.length && drawer.contains(list)) {
          var empty = make("div", "cart-empty");
          empty.appendChild(make("strong", "", "Votre panier est vide"));
          empty.appendChild(make("p", "", "Ajoutez un produit pour commencer."));
          var link = make("a", "btn btn--primary", "Voir nos produits");
          link.href = rootPath + "produits.html";
          empty.appendChild(link);
          list.appendChild(empty);
        }
        if (active) {
          var again = $$("button", list).filter(function (b) { return b.getAttribute("aria-label") === active; })[0];
          var fallback = drawer.contains(list) ? drawer.querySelector(".cart-drawer__close") : null;
          if (again || fallback) (again || fallback).focus();
        }
      });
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

    /* Commande ---------------------------------------------------------------- */
    function orderText() {
      var f = orderForm.elements;
      var out = ["Bonjour Ilay Fody,", "", "Je souhaite commander :"];
      Object.keys(cart).forEach(function (key) {
        var p = catalog[key];
        out.push("- " + p.name + " : " + unitQty(cart[key], p.unit) + " = " + money(cart[key] * p.price));
      });
      out.push("", "Total estimé : " + money(total()), "");
      out.push("Nom : " + f.name.value.trim(), "Téléphone : " + f.phone.value.trim(), f.mode.value);
      if (f.place.required) out.push("Lieu : " + f.place.value.trim());
      if (f.note.value.trim()) out.push("Remarques : " + f.note.value.trim());
      out.push("", "Merci !");
      return out.join("\n");
    }

    if (orderForm) {
      var delivery = orderForm.querySelector("[data-delivery]");
      var syncMode = function () {
        var needsPlace = orderForm.elements.mode.value.indexOf("Livraison") === 0;
        delivery.hidden = !needsPlace;
        orderForm.elements.place.required = needsPlace;
      };
      orderForm.addEventListener("change", syncMode);
      syncMode();

      app.initForm(orderForm, function () {
        app.openMail("[Commande Ilay Fody] " + orderForm.elements.name.value.trim(), orderText());
        app.setStatus(orderForm, "Votre messagerie s'ouvre avec la commande. Envoyez l'e-mail pour la transmettre. Si rien ne s'ouvre, copiez le récapitulatif et écrivez à " + app.mailTo + ".", true);
      });

      orderForm.querySelector("[data-order-copy]").addEventListener("click", function () {
        var fail = function () {
          app.setStatus(orderForm, "La copie n'a pas fonctionné. Appelez-nous et nous noterons votre commande.", false);
        };
        if (!navigator.clipboard) return fail();
        navigator.clipboard.writeText(orderText()).then(function () {
          app.setStatus(orderForm, "Récapitulatif copié. Collez-le dans un message à " + app.mailTo + ".", true);
        }, fail);
      });
    }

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
      });

      if (button.hasAttribute("data-cart-open") && !orderForm) {
        event.preventDefault();
        setDrawer(true);
      }
      if (button.hasAttribute("data-cart-close")) setDrawer(false);
      if (button.hasAttribute("data-cart-clear")) {
        cart = {};
        save();
        render();
        drawer.querySelector(".cart-drawer__close").focus();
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
