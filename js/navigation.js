/* ==========================================================================
   navigation.js
   Sticky header state, reading progress, accessible mobile menu.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});

  function initNavigation() {
    var header = document.getElementById("site-header");
    var toggle = document.querySelector(".menu-toggle");
    var menu = document.getElementById("mobile-menu");
    if (!header || !toggle || !menu) return;

    var body = document.body;
    var lastFocused = null;
    var isOpen = false;

    var FOCUSABLE =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function getFocusable() {
      return Array.prototype.slice
        .call(menu.querySelectorAll(FOCUSABLE))
        .filter(function (el) {
          return el.offsetParent !== null;
        });
    }

    function setMenu(open, restoreFocus) {
      if (open === isOpen) return;
      isOpen = open;

      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", String(!open));
      body.classList.toggle("menu-open", open);

      if (open) {
        lastFocused = document.activeElement;
        menu.inert = false;
        window.requestAnimationFrame(function () {
          var first = getFocusable()[0];
          if (first) first.focus();
        });
      } else {
        menu.inert = true;
        if (restoreFocus !== false) {
          (lastFocused || toggle).focus();
        }
      }
    }

    toggle.addEventListener("click", function () {
      setMenu(!isOpen);
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false);
        return;
      }

      if (event.key !== "Tab") return;

      var focusable = getFocusable();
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

    // Retour arrière (bfcache) : ne pas retrouver le menu ouvert.
    window.addEventListener("pagehide", function () {
      setMenu(false, false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && isOpen) {
        setMenu(false, false);
      }
    });

    /* Sticky header state + reading progress ---------------------------- */
    var progress = header.querySelector(".scroll-progress");
    var ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        header.classList.toggle("is-scrolled", window.scrollY > 8);

        if (progress) {
          var max = document.documentElement.scrollHeight - window.innerHeight;
          var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
          progress.style.setProperty("--scroll-progress", ratio.toFixed(4));
        }

        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });

    onScroll();
  }

  app.initNavigation = initNavigation;
})();
