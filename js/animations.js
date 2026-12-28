/* ==========================================================================
   animations.js
   Reveal-on-scroll with IntersectionObserver, reduced-motion aware.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});

  function initAnimations() {
    initWords();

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
  }

  /* Words light up as the sentence crosses the viewport. */
  function initWords() {
    var el = document.querySelector("[data-words]");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var words = el.textContent.trim().split(/\s+(?![:;?!])/).map(function (word) {
      var span = document.createElement("span");
      span.textContent = word;
      return span;
    });
    el.textContent = "";
    words.forEach(function (span) {
      el.appendChild(span);
      el.appendChild(document.createTextNode(" "));
    });

    var ticking = false;
    function update() {
      ticking = false;
      var rect = el.getBoundingClientRect();
      var vh = window.innerHeight;
      var ratio = (vh * 0.88 - rect.top) / (vh * 0.4 + rect.height * 0.5);
      words.forEach(function (span, i) {
        span.classList.toggle("is-lit", ratio * words.length > i);
      });
    }
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  app.initAnimations = initAnimations;
})();
