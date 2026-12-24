/* ==========================================================================
   cart.js
   Smart, lightweight shopping basket for the home page selection.

   UX decisions
   - Progressive disclosure: quiet "Ajouter" pill → − qty + stepper once picked.
   - Unit-aware steps: 0,5 kg for products sold by weight, 1 for pieces.
   - Live line subtotal on the card and a persistent floating cart bar.
   - Accessible drawer with focus trap, Escape, and polite live announcements.
   - No backend: the order composes a pre-filled e-mail to the store.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var STORAGE_KEY = "ilayfody_cart_v1";
  var MAIL_TO = "sandrine@ilay-fody.com";

  function initCart() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-product]"));
    var bar = document.getElementById("cart-bar");
    var overlay = document.getElementById("cart-overlay");
    var drawer = overlay && overlay.querySelector(".cart-drawer");
    var list = overlay && overlay.querySelector("[data-cart-list]");
    var status = document.querySelector("[data-cart-status]");
    if (!cards.length || !bar || !overlay || !drawer || !list) return;

    /* Catalog is read from the markup — single source of truth ----------- */
    var catalog = {};
    var cardByKey = {};

    cards.forEach(function (card) {
      var key = card.getAttribute("data-id");
      if (!key) return;

      var product = {
        id: key,
        name: card.getAttribute("data-name") || card.querySelector(".product-card__title").textContent.trim(),
        price: parseFloat(card.getAttribute("data-price")) || 0,
        unit: card.getAttribute("data-unit") || "pièce",
        step: parseFloat(card.getAttribute("data-step")) || 1,
        image: (card.querySelector("img") && card.querySelector("img").getAttribute("src")) || ""
      };

      catalog[key] = product;
      cardByKey[key] = card;
    });

    var cart = load();
    var lastFocused = null;

    /* -------------------------------------------------------------------- */
    function load() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        var parsed = JSON.parse(raw);
        var clean = {};

        Object.keys(parsed).forEach(function (key) {
          var qty = Number(parsed[key]);
          if (catalog[key] && Number.isFinite(qty) && qty > 0) {
            clean[key] = normalize(key, qty);
          }
        });

        return clean;
      } catch (e) {
        return {};
      }
    }

    function save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      } catch (e) {
        // Private browsing / storage full: the basket still works in memory.
      }
    }

    function normalize(key, qty) {
      var step = catalog[key].step;
      var snapped = Math.round(qty / step) * step;
      return Math.round(snapped * 100) / 100;
    }

    /* Formatting ---------------------------------------------------------- */
    function formatPrice(value) {
      return Math.round(value).toLocaleString("fr-FR") + " Ar";
    }

    function formatQty(value) {
      var rounded = Math.round(value * 100) / 100;
      return Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(1).replace(".", ",");
    }

    function formatUnitQty(value, unit) {
      if (unit === "kg") return formatQty(value) + " kg";
      if (unit === "pièce") return formatQty(value) + " " + (value > 1 ? "pièces" : "pièce");
      return formatQty(value) + " " + unit;
    }

    function announce(message) {
      if (!status) return;
      status.textContent = "";
      window.setTimeout(function () {
        status.textContent = message;
      }, 30);
    }

    function bump(el) {
      if (!el) return;
      el.classList.remove("is-bumped");
      void el.offsetWidth;
      el.classList.add("is-bumped");
    }

    /* State mutation ------------------------------------------------------ */
    function getQty(key) {
      return cart[key] || 0;
    }

    function setQty(key, qty, silent) {
      var product = catalog[key];
      if (!product) return;

      var next = qty <= 0 ? 0 : normalize(key, qty);
      var previous = getQty(key);

      if (next <= 0) {
        delete cart[key];
      } else {
        cart[key] = next;
      }

      if (previous === next) return;

      save();
      render();

      if (!silent) {
        if (next === 0) {
          announce(product.name + " retiré du panier.");
        } else if (next > previous) {
          announce(product.name + " : " + formatUnitQty(next, product.unit) + " dans le panier.");
        } else {
          announce(product.name + " : " + formatUnitQty(next, product.unit) + " dans le panier.");
        }
        bump(document.querySelector("[data-cart-count]"));
      }
    }

    function total() {
      return Object.keys(cart).reduce(function (sum, key) {
        return sum + cart[key] * catalog[key].price;
      }, 0);
    }

    function count() {
      return Object.keys(cart).length;
    }

    /* Render: product cards ---------------------------------------------- */
    function renderCards() {
      cards.forEach(function (card) {
        var key = card.getAttribute("data-id");
        var product = catalog[key];
        var qty = getQty(key);
        var add = card.querySelector("[data-qty-add]");
        var stepper = card.querySelector(".qty__stepper");
        var value = card.querySelector("[data-qty-value]");
        var subtotal = card.querySelector("[data-subtotal]");

        if (!add || !stepper || !value) return;

        if (qty > 0) {
          add.hidden = true;
          stepper.hidden = false;
          value.textContent = formatQty(qty);
          if (subtotal) {
            subtotal.textContent = "Soit " + formatPrice(qty * product.price);
            subtotal.hidden = false;
          }
        } else {
          add.hidden = false;
          stepper.hidden = true;
          if (subtotal) subtotal.hidden = true;
        }
      });
    }

    /* Render: floating bar ------------------------------------------------ */
    function renderBar() {
      var n = count();
      var isVisible = n > 0;
      var countEl = bar.querySelector("[data-cart-count]");
      var totalEl = bar.querySelector("[data-cart-total]");
      var itemsEl = bar.querySelector("[data-cart-items]");

      if (countEl) countEl.textContent = String(n);
      if (totalEl) totalEl.textContent = formatPrice(total());
      if (itemsEl) itemsEl.textContent = n + (n > 1 ? " produits" : " produit");

      bar.classList.toggle("is-visible", isVisible);
      bar.setAttribute("aria-hidden", String(!isVisible));
      bar.inert = !isVisible;
      document.body.classList.toggle("has-cart", isVisible);
    }

    /* Render: cart drawer ------------------------------------------------- */
    function makeStepper(key, qty) {
      var wrapper = document.createElement("div");
      wrapper.className = "qty";

      var stepper = document.createElement("div");
      stepper.className = "qty__stepper qty__stepper--compact";
      stepper.hidden = false;

      var dec = document.createElement("button");
      dec.type = "button";
      dec.className = "qty__btn";
      dec.setAttribute("data-drawer-dec", key);
      dec.setAttribute("aria-label", "Diminuer la quantité de " + catalog[key].name);
      dec.innerHTML = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-minus"></use></svg>';

      var value = document.createElement("span");
      value.className = "qty__value";
      value.textContent = formatQty(qty);

      var inc = document.createElement("button");
      inc.type = "button";
      inc.className = "qty__btn";
      inc.setAttribute("data-drawer-inc", key);
      inc.setAttribute("aria-label", "Augmenter la quantité de " + catalog[key].name);
      inc.innerHTML = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-plus"></use></svg>';

      stepper.appendChild(dec);
      stepper.appendChild(value);
      stepper.appendChild(inc);
      wrapper.appendChild(stepper);

      return wrapper;
    }

    function renderDrawer() {
      var keys = Object.keys(cart);
      var drawerTotal = overlay.querySelector("[data-cart-drawer-total]");
      if (drawerTotal) drawerTotal.textContent = formatPrice(total());

      list.innerHTML = "";

      if (!keys.length) {
        var empty = document.createElement("div");
        empty.className = "cart-empty";
        empty.innerHTML =
          '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-shopping-cart"></use></svg>' +
          "<strong>Votre panier est vide</strong>" +
          "<p>Ajoutez un produit depuis la sélection pour commencer.</p>";
        list.appendChild(empty);
        return;
      }

      keys.forEach(function (key) {
        var product = catalog[key];
        var qty = cart[key];

        var row = document.createElement("div");
        row.className = "cart-item";

        var thumb = document.createElement("img");
        thumb.className = "cart-item__thumb";
        thumb.src = product.image;
        thumb.alt = "";
        thumb.loading = "lazy";
        thumb.decoding = "async";

        var main = document.createElement("div");
        main.className = "cart-item__main";

        var top = document.createElement("div");
        top.className = "cart-item__top";

        var name = document.createElement("p");
        name.className = "cart-item__name";
        name.textContent = product.name;

        var remove = document.createElement("button");
        remove.type = "button";
        remove.className = "cart-item__remove";
        remove.setAttribute("data-drawer-dec", key);
        remove.setAttribute("aria-label", "Retirer " + product.name + " du panier");
        remove.innerHTML = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-trash-2"></use></svg>';

        top.appendChild(name);
        top.appendChild(remove);

        var detail = document.createElement("p");
        detail.className = "cart-item__detail";
        detail.textContent =
          formatUnitQty(qty, product.unit) + " · " + formatPrice(product.price) + " / " + product.unit;

        var bottom = document.createElement("div");
        bottom.className = "cart-item__bottom";

        var lineTotal = document.createElement("span");
        lineTotal.className = "cart-item__total";
        lineTotal.textContent = formatPrice(qty * product.price);

        bottom.appendChild(makeStepper(key, qty));
        bottom.appendChild(lineTotal);

        main.appendChild(top);
        main.appendChild(detail);
        main.appendChild(bottom);

        row.appendChild(thumb);
        row.appendChild(main);
        list.appendChild(row);
      });
    }

    function render() {
      renderCards();
      renderBar();
      renderDrawer();
    }

    /* Drawer open / close ------------------------------------------------- */
    var BACKGROUND = ".site-header, main, .site-footer, .back-to-top";

    function setDrawer(open) {
      if (open === overlay.classList.contains("is-open")) return;

      overlay.classList.toggle("is-open", open);
      overlay.setAttribute("aria-hidden", String(!open));
      overlay.inert = !open;

      Array.prototype.forEach.call(document.querySelectorAll(BACKGROUND), function (el) {
        el.inert = open;
      });
      document.body.classList.toggle("menu-open", open);
      document.body.classList.toggle("cart-open", open);

      if (open) {
        lastFocused = document.activeElement;
        window.requestAnimationFrame(function () {
          var close = overlay.querySelector(".cart-drawer__close");
          if (close) close.focus();
        });
      } else if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    /* Order composition --------------------------------------------------- */
    function sendOrder() {
      var keys = Object.keys(cart);
      if (!keys.length) return;

      var lines = keys.map(function (key) {
        var p = catalog[key];
        var q = cart[key];
        return (
          "- " + p.name + " : " + formatUnitQty(q, p.unit) +
          " × " + formatPrice(p.price) + " / " + p.unit +
          " = " + formatPrice(q * p.price)
        );
      });

      var body = [
        "Bonjour Ilay Fody,",
        "",
        "Je souhaite commander :",
        lines.join("\n"),
        "",
        "Total estimé : " + formatPrice(total()),
        "",
        "Nom :",
        "Téléphone :",
        "Retrait en boutique ou lieu de livraison :",
        "Remarques :",
        "",
        "Merci !"
      ].join("\n");

      var mailto =
        "mailto:" + MAIL_TO +
        "?subject=" + encodeURIComponent("[Commande Ilay Fody] Ma sélection") +
        "&body=" + encodeURIComponent(body);

      setDrawer(false);
      window.location.href = mailto;
      announce("Votre messagerie s'ouvre avec la commande pré-remplie à destination de " + MAIL_TO + ".");
    }

    /* Event delegation --------------------------------------------------- */
    cards.forEach(function (card) {
      card.addEventListener("click", function (event) {
        var key = card.getAttribute("data-id");
        if (!catalog[key]) return;

        var target = event.target.closest("button");
        if (!target) return;

        var qty = getQty(key);

        if (target.hasAttribute("data-qty-add")) {
          setQty(key, 1);
          bump(card.querySelector("[data-qty-value]"));
        } else if (target.hasAttribute("data-qty-inc")) {
          setQty(key, qty + catalog[key].step);
          bump(card.querySelector("[data-qty-value]"));
        } else if (target.hasAttribute("data-qty-dec")) {
          setQty(key, qty - catalog[key].step);
        }
      });
    });

    list.addEventListener("click", function (event) {
      var target = event.target.closest("button[data-drawer-dec], button[data-drawer-inc]");
      if (!target) return;

      var key = target.getAttribute("data-drawer-dec") || target.getAttribute("data-drawer-inc");
      if (!catalog[key]) return;

      var delta = target.hasAttribute("data-drawer-inc") ? catalog[key].step : -catalog[key].step;
      setQty(key, getQty(key) + delta);
    });

    overlay.addEventListener("click", function (event) {
      if (event.target.closest("[data-cart-close]")) setDrawer(false);
      if (event.target.closest("[data-cart-clear]")) {
        cart = {};
        save();
        render();
        announce("Panier vidé.");
      }
      if (event.target.closest("[data-cart-order]")) sendOrder();
    });

    bar.addEventListener("click", function (event) {
      if (event.target.closest("[data-cart-open]")) setDrawer(true);
      if (event.target.closest("[data-cart-order]")) sendOrder();
    });

    /* "Commander" CTAs continue the user's intent: open the basket if it
       already has items, otherwise fall through to the contact section. */
    Array.prototype.forEach.call(document.querySelectorAll("[data-cart-smart-order]"), function (link) {
      link.addEventListener("click", function (event) {
        if (!count()) return;
        event.preventDefault();
        setDrawer(true);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (!overlay.classList.contains("is-open")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setDrawer(false);
        return;
      }

      if (event.key !== "Tab") return;

      var focusable = Array.prototype.slice
        .call(drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) {
          return el.offsetParent !== null;
        });

      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEY) return;
      cart = load();
      render();
    });

    /* Initial paint ------------------------------------------------------ */
    render();
  }

  app.initCart = initCart;
})();
