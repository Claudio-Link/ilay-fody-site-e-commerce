/* ==========================================================================
   navigation.js
   Sticky header state, accessible mobile menu, active section links.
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

    menu.addEventListener("click", function (event) {
      var link = event.target.closest("a[href^='#']");
      if (!link) return;

      var targetId = link.getAttribute("href").slice(1);
      var target = document.getElementById(targetId);
      setMenu(false, false);

      if (target) {
        window.setTimeout(function () {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
          target.addEventListener(
            "blur",
            function () {
              target.removeAttribute("tabindex");
            },
            { once: true }
          );
        }, 320);
      }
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

        updateActive();

        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });

    /* Active section links ---------------------------------------------- */
    var links = Array.prototype.slice.call(
      document.querySelectorAll(".nav-link, .mobile-nav-link")
    );
    var sections = links
      .map(function (link) {
        return document.querySelector(link.getAttribute("href"));
      })
      .filter(Boolean);

    function updateActive() {
      if (!sections.length) return;

      var marker =
        window.scrollY + header.offsetHeight + Math.min(160, window.innerHeight * 0.2);
      var currentId = sections[0].id;

      sections.forEach(function (section) {
        if (section.offsetTop <= marker) currentId = section.id;
      });

      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      ) {
        currentId = sections[sections.length - 1].id;
      }

      links.forEach(function (link) {
        if (link.getAttribute("href") === "#" + currentId) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    onScroll();
  }

  app.initNavigation = initNavigation;
})();
