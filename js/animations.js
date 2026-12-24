/* ==========================================================================
   animations.js
   Reveal-on-scroll with IntersectionObserver, reduced-motion aware.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});

  function initAnimations() {
    var elements = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!elements.length) return;

    // Editorial headings get a masked line reveal instead of a simple fade-up.
    elements.forEach(function (el) {
      if (!el.matches("h1, h2") || el.querySelector(".reveal-title__inner")) return;

      var mask = document.createElement("span");
      mask.className = "reveal-title__mask";

      var inner = document.createElement("span");
      inner.className = "reveal-title__inner";
      inner.innerHTML = el.innerHTML;

      mask.appendChild(inner);
      el.innerHTML = "";
      el.appendChild(mask);
      el.classList.add("reveal-title");
    });

    var prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach(function (el) {
        el.classList.add("is-visible");
      });
      initParallax(true);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.12
      }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });

    initParallax(false);
  }

  /* Subtle scroll parallax on decorative media (desktop, motion-safe). */
  function initParallax(reduced) {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
    if (!items.length || reduced || window.innerWidth < 768) return;

    var ticking = false;

    function update() {
      var viewport = window.innerHeight;

      items.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
        var offset = (rect.top + rect.height / 2 - viewport / 2) * speed;
        var clamped = Math.max(-42, Math.min(42, offset));
        el.style.transform = "translate3d(0, " + clamped.toFixed(2) + "px, 0)";
      });

      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  app.initAnimations = initAnimations;
})();
