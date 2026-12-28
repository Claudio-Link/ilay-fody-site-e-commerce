/* ==========================================================================
   oiseau.js
   Le fody de l'écran de connexion. Il suit le texte pendant la saisie, se
   cache les yeux devant un mot de passe, et regarde d'un œil s'il est affiché.
   Il ne lit que la largeur du texte visible, jamais un mot de passe masqué.
   ========================================================================== */
(function () {
  "use strict";
  var gate = document.getElementById("gate"), bird = document.getElementById("fody");
  if (!gate || !bird) return;

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ruler = document.createElement("canvas").getContext("2d");
  var typedAt = 0, wings = window.IlayFody.wings(bird, calm);

  function clamp(n) { return Math.max(-1, Math.min(1, n)); }
  function look(x, y) {
    bird.style.setProperty("--gx", clamp(x).toFixed(3));
    bird.style.setProperty("--gy", clamp(y).toFixed(3));
  }
  /* Direction d'un point de l'écran, vue depuis les yeux. */
  function toward(x, y) {
    var r = bird.getBoundingClientRect();
    var dx = x - (r.left + r.width * 0.57), dy = y - (r.top + r.height * 0.17), far = Math.hypot(dx, dy) || 1;
    var force = Math.min(1, far / (r.width * 0.6)) / far;
    return [dx * force, dy * force];
  }
  function secret(el) { return /^(password|new|again)$/.test(el.name); }

  /* Place du curseur dans le champ, de 0 à 1. */
  function caret(el) {
    var css = getComputedStyle(el);
    ruler.font = css.fontWeight + " " + css.fontSize + " " + css.fontFamily;
    var end = el.selectionEnd == null ? el.value.length : el.selectionEnd;
    return Math.min(1, ruler.measureText(el.value.slice(0, end)).width / (el.clientWidth - 32));
  }

  function update() {
    var el = document.activeElement;
    if (!gate.contains(el)) { bird.removeAttribute("data-mood"); wings.mood(""); return; }
    var shown = el.type === "checkbox" ? el.checked : secret(el) && el.type === "text";
    var mood = el.type === "password" ? "hide" : shown ? "peek" : "";
    bird.setAttribute("data-mood", mood);
    wings.mood(mood);
    if (mood === "hide") return look(0, 0.35);
    var r = el.getBoundingClientRect(), to = toward(r.left + r.width / 2, r.top + r.height / 2);
    if (el.type === "text") to[0] = Math.max(-1, to[0]) + caret(el) * 0.75;
    look(to[0], to[1]);
  }

  function play(part, frames, ms) {
    if (calm.matches) return;
    bird.querySelectorAll(part).forEach(function (el) { el.animate(frames, { duration: ms, easing: "ease-in-out", composite: "add" }); });
  }
  function turn(list) { return list.map(function (d) { return { transform: "rotate(" + d + "deg)" }; }); }

  document.addEventListener("DOMContentLoaded", update); // champ déjà actif à l'ouverture
  gate.addEventListener("focusin", update);
  gate.addEventListener("focusout", function () { setTimeout(update); });
  gate.addEventListener("change", update);
  gate.addEventListener("click", update);
  gate.addEventListener("keyup", update); // flèches, début, fin
  gate.addEventListener("input", function (e) {
    typedAt = Date.now();
    update();
    if (e.target.type === "password") wings.squeeze();
    if (e.target.type !== "text") return;
    play(".fody__head", [{ transform: "none" }, { transform: "translateY(2px)" }, { transform: "none" }], 180);
    play(".fody__jaw", [{ transform: "none" }, { transform: "translateY(4px)" }, { transform: "none" }], 180);
  });
  /* Sans saisie depuis un moment, il suit la souris. */
  gate.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" || Date.now() - typedAt < 1500 || bird.getAttribute("data-mood")) return;
    look.apply(null, toward(e.clientX, e.clientY));
  });
  setInterval(function () { if (!gate.hidden && !document.hidden) wings.ruffle(); }, 9000);
  gate.addEventListener("refus", function () { play(".fody__head", turn([0, -9, 9, -7, 7, 0]), 520); });
  bird.addEventListener("pointerdown", function (e) {
    e.preventDefault(); // garde le curseur dans le champ
    if (bird.getAttribute("data-mood")) return;
    wings.flap();
  });
})();
