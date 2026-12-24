/* ==========================================================================
   main.js
   Entry point: boots each module once the DOM is ready.
   Load order in index.html: navigation → animations → interactions → main.
   ========================================================================== */
(function () {
  "use strict";

  var app = window.IlayFody || {};

  function boot() {
    ["initNavigation", "initAnimations", "initInteractions", "initCart"].forEach(function (name) {
      if (typeof app[name] === "function") {
        try {
          app[name]();
        } catch (error) {
          // A failing module must not block the others.
          console.error("[IlayFody] " + name + " failed:", error);
        }
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
