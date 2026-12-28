/* ==========================================================================
   glass.js
   Le vitrail du logo, dessiné en canvas (pavage de Voronoï), et la scène
   d'accueil : le verre s'efface puis la caméra parcourt la boutique au scroll.
   Sans mouvement (prefers-reduced-motion) la scène reste une image fixe,
   suivie des trois étapes dans le flux normal.
   ========================================================================== */
(function () {
  "use strict";

  var app = (window.IlayFody = window.IlayFody || {});
  var LEAD = "#0b2417";
  var DEEP = ["#174d32", "#14452c", "#1a5437", "#123f28"];
  /* Verre clair de la caisse et de la gestion : canvas[data-tone="light"]. */
  var LIGHT = ["#ffffff", "#fdfcf8", "#f8f9f5", "#f3f6ef"], LIGHT_LEAD = "#d3dccd";
  var COLORS = ["#c9281c", "#e4502a", "#ef8a1f", "#f5b52a", "#f8d24a", "#2f8a45", "#a51d18", "#efa34a"];

  function randomizer(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, v) {
    var t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* Garde la partie du polygone plus proche de p que de q. */
  function clip(poly, p, q) {
    var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    var nx = q.x - p.x, ny = q.y - p.y;
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      var da = (a.x - mx) * nx + (a.y - my) * ny;
      var db = (b.x - mx) * nx + (b.y - my) * ny;
      if (da <= 0) out.push(a);
      if (da * db < 0) {
        var t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return out;
  }

  function mosaic(w, h, size, seed) {
    var rand = randomizer(seed);
    var cols = Math.ceil(w / size) + 2, rows = Math.ceil(h / size) + 2;
    var grid = [], cells = [], i, j;
    for (j = 0; j < rows; j++) {
      grid.push([]);
      for (i = 0; i < cols; i++) {
        grid[j].push({
          x: (i - 0.5 + (j % 2) * 0.5 + (rand() - 0.5) * 0.85) * size,
          y: (j - 0.5 + (rand() - 0.5) * 0.85) * size
        });
      }
    }
    for (j = 0; j < rows; j++) {
      for (i = 0; i < cols; i++) {
        var p = grid[j][i], r = size * 2;
        var poly = [
          { x: p.x - r, y: p.y - r }, { x: p.x + r, y: p.y - r },
          { x: p.x + r, y: p.y + r }, { x: p.x - r, y: p.y + r }
        ];
        for (var dj = -2; dj <= 2; dj++) {
          for (var di = -2; di <= 2; di++) {
            var row = grid[j + dj];
            if ((di || dj) && row && row[i + di]) poly = clip(poly, p, row[i + di]);
          }
        }
        cells.push({
          x: p.x, y: p.y, poly: poly, r: rand(),
          color: COLORS[Math.floor(rand() * COLORS.length)],
          deep: DEEP[Math.floor(rand() * DEEP.length)]
        });
      }
    }
    return cells;
  }

  function paint(ctx, cell, size, fill, alpha, scale, light, lead) {
    if (alpha <= 0.01 || scale <= 0.02 || cell.poly.length < 3) return;
    ctx.beginPath();
    cell.poly.forEach(function (v, i) {
      var x = cell.x + (v.x - cell.x) * scale, y = cell.y + (v.y - cell.y) * scale;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.fill();
    if (light > 0) {
      var g = ctx.createLinearGradient(cell.x - size * 0.6, cell.y - size * 0.6, cell.x + size * 0.5, cell.y + size * 0.6);
      g.addColorStop(0, "rgba(255,255,255," + light + ")");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.strokeStyle = lead || LEAD;
    ctx.lineWidth = Math.max(2, size * 0.035);
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function prepare(canvas) {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* Rectangle du texte à garder sur verre sombre, relatif au canvas. */
  function copyRect(canvas, copy) {
    if (!copy) return null;
    var c = canvas.getBoundingClientRect(), r = copy.getBoundingClientRect();
    return { left: r.left - c.left, right: r.right - c.left, top: r.top - c.top, bottom: r.bottom - c.top };
  }

  /* Vitraux fixes : hero de page, citation, liseré du footer --------------- */
  function drawStatic(canvas) {
    var s = prepare(canvas);
    if (!s.w || !s.h) return;
    var mode = canvas.getAttribute("data-glass"), pale = canvas.getAttribute("data-tone") === "light";
    var size = mode === "band" ? 46 : clamp(s.w / 12, 58, 120);
    var copy = copyRect(canvas, canvas.parentNode.querySelector("[data-glass-copy]"));
    mosaic(s.w, s.h, size, mode === "frame" ? 77 : 41).forEach(function (cell) {
      var deep = mode === "deep";
      if (copy && mode === "side") {
        deep = s.w < 768 ? cell.y > copy.top - size * 0.75 : cell.x < copy.right + size * (0.4 + cell.r * 0.7);
      } else if (copy) {
        deep = cell.x > copy.left - size && cell.x < copy.right + size &&
          cell.y > copy.top - size * 1.1 && cell.y < copy.bottom + size * 1.1;
      }
      paint(s.ctx, cell, size, !deep ? cell.color : pale ? LIGHT[DEEP.indexOf(cell.deep)] : cell.deep, 1, 1, deep ? 0.03 : 0.26, pale ? LIGHT_LEAD : LEAD);
    });
  }

  /* Scène d'accueil -------------------------------------------------------- */
  function initScene(root, reduced) {
    var view = root.querySelector(".scene__view");
    var stage = root.querySelector(".scene__stage");
    var photo = root.querySelector(".scene__photo");
    var canvas = root.querySelector(".scene__glass");
    var copy = root.querySelector(".scene__copy");
    var stops = Array.prototype.slice.call(root.querySelectorAll(".scene__stop"));
    var IW = 1920, IH = 774, STEP = 0.9, HOLD = 0.45;
    var s, cells, size, narrow, fit, opening = reduced ? 1 : 0, startTime = 0;
    var pointer = null, queued = false, lastU = -1;

    if (!reduced) {
      root.classList.add("is-pinned");
      root.style.setProperty("--travel", stops.length * STEP + HOLD);
    }

    var shots = stops.map(function (li) {
      return { x: +li.dataset.x, y: +li.dataset.y, z: +li.dataset.z };
    });

    function layout() {
      s = prepare(canvas);
      narrow = s.w < 768;
      size = clamp(s.w / 13, 54, 118);
      copy.style.transform = "";
      var rect = copyRect(canvas, copy);
      // Téléphone : la photo recule jusqu'à ce que les visages (dans ses 320 premiers
      // pixels) tiennent au-dessus du verre.
      fit = narrow ? Math.max(s.w / IW, (rect.top + size) / IH, (rect.top - size * 1.75) / 320) : Infinity;
      // Le texte garde sa place d'origine même si la page est rechargée en cours de scroll.
      cells = mosaic(s.w, s.h, size, 23);
      cells.forEach(function (c) {
        var d = narrow
          ? (rect.top - size * 0.55 - c.y) / (s.h * 0.1)
          : (c.x - rect.right - size * 0.5) / (s.w * 0.17);
        d += (c.r - 0.5) * 0.7 * (d > 0 ? 1 : 0);
        c.kind = d <= 0 ? "deep" : d < 0.8 ? "color" : "clear";
        c.order = clamp(narrow ? 1 - c.y / s.h : c.x / s.w, 0, 1);
      });
      lastU = -1;
      update();
    }

    function camera(u) {
      var from = { x: narrow ? 0.665 : 0.68, y: narrow ? 0.4 : 0.42, z: 1 }, shot = from;
      shots.forEach(function (to, i) {
        var end = (i + 1) * STEP, t = smooth(end - 0.5, end, u);
        shot = { x: shot.x + (to.x - shot.x) * t, y: shot.y + (to.y - shot.y) * t, z: shot.z + (to.z - shot.z) * t };
      });
      var away = smooth(0.4, STEP, u);
      var scale = Math.max(s.w / IW, s.h / IH) * (narrow ? Math.min(shot.z, 1.4) : shot.z);
      if (fit < scale) scale = fit + (scale - fit) * smooth(0, 0.28, u);
      var ax = narrow ? 0.5 : 0.74 - 0.12 * away;
      var ay = narrow ? 0.34 : 0.45;
      var tx = clamp(s.w * ax - shot.x * IW * scale, s.w - IW * scale, 0);
      var ty = clamp(s.h * ay - shot.y * IH * scale, Math.min(0, s.h - IH * scale), 0);
      photo.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + scale.toFixed(4) + ")";
    }

    function drawGlass(u) {
      var ctx = s.ctx;
      ctx.clearRect(0, 0, s.w, s.h);
      canvas.style.visibility = u > 0.85 ? "hidden" : "visible";
      if (u > 0.85) return;
      cells.forEach(function (c) {
        var leave = c.kind === "deep" ? 0.28 + (1 - c.order) * 0.25 : 0.06 + (1 - c.order) * 0.2;
        var scale = 1 - smooth(leave, leave + 0.28, u);
        var open = smooth((1 - c.order) * 0.55, (1 - c.order) * 0.55 + 0.45, opening);
        var light = c.kind === "deep" ? 0.03 : 0.24;
        if (pointer) {
          var d = Math.hypot(pointer.x - c.x, pointer.y - c.y);
          light += Math.max(0, 1 - d / (size * 2.4)) * (c.kind === "deep" ? 0.1 : 0.4);
        }
        var alpha = c.kind === "deep" ? 1 : c.kind === "color" ? 1 - 0.14 * open : 1;
        if (c.kind === "clear") scale *= 1 - open;
        paint(ctx, c, size, c.kind === "deep" ? c.deep : c.color, alpha, scale, light);
      });
      ctx.globalAlpha = 1;
    }

    function update() {
      queued = false;
      var u = reduced ? 0 : Math.max(0, stage.offsetTop) / s.h;
      if (u !== lastU) {
        camera(u);
        if (!reduced) {
          var fade = 1 - smooth(0.08, 0.36, u);
          copy.style.opacity = fade;
          copy.style.transform = "translateY(" + (-40 * (1 - fade)).toFixed(1) + "px)";
          copy.style.pointerEvents = fade < 0.5 ? "none" : "";
          stops.forEach(function (li, i) {
            var at = (i + 1) * STEP;
            var last = i === stops.length - 1;
            li.classList.toggle("is-active", u > at - 0.16 && (last || u < at + 0.42));
          });
        }
      }
      if (u !== lastU || opening < 1 || pointer) drawGlass(u);
      lastU = u;
    }

    function request() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }

    function open(now) {
      if (!startTime) startTime = now;
      opening = clamp((now - startTime) / 1700, 0, 1);
      drawGlass(Math.max(0, lastU));
      if (opening < 1) window.requestAnimationFrame(open);
    }

    window.addEventListener("scroll", request, { passive: true });

    if (!reduced) {
      if (window.matchMedia("(hover: hover)").matches) {
        view.parentNode.addEventListener("pointermove", function (e) {
          if (lastU > 0.85) return;
          var r = canvas.getBoundingClientRect();
          pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
          request();
        });
      }
      // Au clavier, un lien d'étape amène la caméra jusqu'à lui.
      stops.forEach(function (li, i) {
        li.addEventListener("focusin", function () {
          if (li.classList.contains("is-active")) return;
          var top = root.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: top + (i + 1) * STEP * s.h - parseFloat(getComputedStyle(stage).top), behavior: "instant" });
        });
      });
      copy.addEventListener("focusin", function () {
        if (lastU > 0.3) window.scrollTo({ top: 0, behavior: "instant" });
      });
    }

    layout();
    observe(canvas, layout);
    if (!reduced) window.requestAnimationFrame(open);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  }

  /* Redessine quand la taille change vraiment. */
  function observe(el, draw) {
    if (!("ResizeObserver" in window)) return;
    var w = el.clientWidth, h = el.clientHeight;
    new ResizeObserver(function () {
      if (el.clientWidth === w && el.clientHeight === h) return;
      w = el.clientWidth;
      h = el.clientHeight;
      draw();
    }).observe(el);
  }

  app.mosaic = mosaic; // réutilisé par la caisse et la gestion (js/ops/ui.js)

  app.initGlass = function () {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var scene = document.querySelector("[data-scene]");
    if (scene) initScene(scene, reduced);

    Array.prototype.forEach.call(document.querySelectorAll("canvas[data-glass]"), function (canvas) {
      function draw() { drawStatic(canvas); }
      draw();
      observe(canvas, draw);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    });
  };
})();
