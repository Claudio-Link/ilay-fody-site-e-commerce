/* ==========================================================================
   aile.js
   Les ailes du fody (écran de connexion) : trois os et des plumes séparées.

   Une pose = [bras, avant-bras, main, plumes du coude, du poignet, du bout,
   taille des os, taille des plumes]. Angles en degrés : 90 vers le bas,
   180 vers la gauche, 270 vers le haut. Entre deux poses, l'épaule part la
   première et le bout des plumes suit avec retard, comme sur une vraie aile.
   Au repos, le dessin exact du logo reprend la place et plus rien ne tourne.
   ========================================================================== */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", RAD = Math.PI / 180;
  var BONES = [22, 30, 20], SHOULDER = [153, 87];
  var LAG = [0, 14, 30, 26, 38, 54, 0, 0]; // ms
  var PRIMARIES = 7, SECONDARIES = 6;

  var REST = [112, 111, 106, 101, 103, 105, 1, 1];
  var TUCKED = [70, 70, 75, 75, 75, 75, 0.7, 0.7];       // aile cachée derrière le corps
  var LIFT = [121, 124, 113, 106, 111, 121, 1, 1];
  var SWING = [88, 50, 24, 12, -20, -12, 0.75, 0.82];      // passe devant la poitrine
  var FAN_WIDE = [55, 0, -16, -124, -92, -50, 0.62, 0.98];
  var FAN = [58, 4, -10, -115, -91, -60, 0.6, 0.93];     // éventail devant les yeux
  var FAN_TIGHT = [56, 2, -12, -110, -90, -66, 0.6, 0.96];
  var PEEK = [40, 4, -6, -64, -76, -70, 0.8, 1.05];      // un œil dépasse
  var UP = [214, 230, 238, 128, 166, 222, 1, 1];
  var MID = [181, 186, 180, 90, 114, 170, 1.08, 1.12];
  var DOWN = [146, 134, 116, 80, 92, 110, 1.02, 1.05];
  var FLEX = [192, 236, 172, 108, 128, 150, 0.8, 0.94]; // remontée, poignet plié

  function make(tag, attrs, host) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    host.appendChild(el);
    return el;
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(n, m) { return Math.max(-m, Math.min(m, n)); }
  function go(p, deg, l) { return [p[0] + Math.cos(deg * RAD) * l, p[1] + Math.sin(deg * RAD) * l]; }

  /* Une plume : lame étroite à la base, bout arrondi, nervure. bend plie vers le bout. */
  function feather(p, deg, l, w, bend, plain) {
    var ux = Math.cos(deg * RAD), uy = Math.sin(deg * RAD);
    function at(s, side) {
      var off = side * w + bend * l * s * s;
      return (p[0] + ux * l * s - uy * off).toFixed(2) + " " + (p[1] + uy * l * s + ux * off).toFixed(2);
    }
    return "M" + at(0, 0.28) + "C" + at(0.3, 0.5) + " " + at(0.62, 0.62) + " " + at(0.84, 0.46) + "C" + at(0.94, 0.36) + " " + at(1, 0.16) + " " + at(1, 0) +
      "C" + at(1, -0.2) + " " + at(0.92, -0.42) + " " + at(0.8, -0.48) + "C" + at(0.6, -0.56) + " " + at(0.3, -0.45) + " " + at(0, -0.28) + "Z" + (plain ? "" :
      "M" + at(0.12, 0) + "L" + at(0.5, 0) + "L" + at(0.9, 0));
  }

  /* host : groupe SVG vide. art : dessin du logo, montré au repos. */
  function Wing(host, art, home) {
    var i, n = PRIMARIES + SECONDARIES, rows = [[], [], []];
    var hues = [["#5a2616", "#43190f"], ["#b5551f", "#a34a1b"], ["#8f3012", "#7f2a10"]];
    // Du bout vers le corps : chaque plume recouvre la suivante. Les petites
    // plumes du dessus sont deux fois moins nombreuses, le dessin reste lisible.
    rows.forEach(function (row, r) {
      for (i = n - 1; i >= 0; i--) if (!r || i % 2 === 0) row[i] = make("path", { fill: r === 0 && i < SECONDARIES ? (i % 2 ? "#8a4526" : "#7e3d2e") : hues[r][r ? (i / 2) % 2 : i % 2], "stroke-width": r ? 1 : 1.3 }, host);
    });
    var edge = make("path", { fill: "none", "stroke-width": 11 }, host), arm = make("path", { fill: "none", stroke: "#a8281a", "stroke-width": 8 }, host);
    var pose = home.slice(), old = null, line = null, from = 0, frame = 0, last = 0, self = this;

    function draw(dt) {
      var B = pose[6], L = pose[7];
      var elbow = go(SHOULDER, pose[0], BONES[0] * B), wrist = go(elbow, pose[1], BONES[1] * B), tip = go(wrist, pose[2], BONES[2] * B);
      for (i = 0; i < n; i++) {
        var hand = i >= SECONDARIES, t = hand ? (i - SECONDARIES) / (PRIMARIES - 1) : i / SECONDARIES;
        var p = hand ? [mix(wrist[0], tip[0], t), mix(wrist[1], tip[1], t)] : [mix(elbow[0], wrist[0], t), mix(elbow[1], wrist[1], t)];
        var k = hand ? 4 : 3, deg = mix(pose[k], pose[k + 1], t);
        var speed = old && dt ? (deg - mix(old[k], old[k + 1], t)) / dt : 0; // degrés par ms
        var bend = clamp(-speed * 0.16, 0.24) + 0.05;
        var l = (hand ? 58 + 12 * Math.sin((0.25 + t * 0.6) * Math.PI) : mix(44, 57, t)) * L;
        rows[0][i].setAttribute("d", feather(p, deg, l, hand ? 10 : 12, bend));
        if (i % 2) continue;
        rows[1][i].setAttribute("d", feather(p, deg, l * 0.52, 17, bend * 0.5, true));
        rows[2][i].setAttribute("d", feather(p, deg, l * 0.29, 16, 0, true));
      }
      var d = "M" + SHOULDER + "Q" + elbow + " " + [(elbow[0] + wrist[0]) / 2, (elbow[1] + wrist[1]) / 2] + "Q" + wrist + " " + tip;
      edge.setAttribute("d", d); arm.setAttribute("d", d);
      var away = 0;
      for (i = 0; i < 6; i++) away = Math.max(away, Math.abs(pose[i] - home[i]));
      host.style.opacity = Math.min(1, away / 3);
      host.style.visibility = away < 0.05 ? "hidden" : "visible";
      if (art) art.style.opacity = 1 - Math.min(1, Math.max(0, away - 2) / 7);
    }

    /* Courbe lisse passant par chaque pose du mouvement. */
    function sample(c, ms) {
      var j = 0, end = line.length - 1;
      if (ms <= 0) return line[0][1][c];
      if (ms >= line[end][0]) return line[end][1][c];
      while (ms > line[j + 1][0]) j++;
      var a = line[j], b = line[j + 1], z = line[j - 1], y = line[j + 2], span = b[0] - a[0], t = (ms - a[0]) / span;
      var va = z ? (b[1][c] - z[1][c]) / (b[0] - z[0]) * span : 0, vb = y ? (y[1][c] - a[1][c]) / (y[0] - a[0]) * span : 0;
      var t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[1][c] + (t3 - 2 * t2 + t) * va + (3 * t2 - 2 * t3) * b[1][c] + (t3 - t2) * vb;
    }
    function step(now) {
      var ms = now - from, end = line[line.length - 1][0] + 60;
      old = pose.slice();
      for (var c = 0; c < 8; c++) pose[c] = sample(c, ms - LAG[c]);
      draw(Math.max(4, now - last));
      last = now;
      if (self.onmove) self.onmove(pose, old);
      if (ms < end) { frame = requestAnimationFrame(step); return; }
      frame = 0; old = null;
      draw(0);
    }
    /* list : [[durée en ms, pose], …] */
    this.play = function (list) {
      var at = 0;
      line = [[0, pose.slice()]].concat(list.map(function (x) { at += x[0]; return [at, x[1]]; }));
      cancelAnimationFrame(frame);
      from = last = performance.now();
      frame = requestAnimationFrame(step);
    };
    this.set = function (p) { cancelAnimationFrame(frame); frame = 0; pose = p.slice(); old = null; draw(0); };
    this.busy = function () { return !!frame; };
    draw(0);
  }

  window.IlayFody.wings = function (bird, calm) {
    var near = new Wing(bird.querySelector("#aile"), bird.querySelector(".fody__wing"), REST);
    var far = new Wing(bird.querySelector("#aile-loin"), null, TUCKED);
    var mood = "";
    // L'aile qui pousse l'air vers le bas soulève le corps.
    near.onmove = function (p, o) { bird.style.setProperty("--lift", mood ? 0 : clamp((p[1] - 111) / 120, 1).toFixed(3)); };

    function beats(n, home) {
      var list = [[110, UP]];
      for (var i = 0; i < n; i++) {
        list.push([65, MID], [75, DOWN]);
        if (i < n - 1) list.push([75, FLEX], [70, UP]);
      }
      return list.concat([[130, home === REST ? LIFT : home], [150, home]]);
    }
    return {
      mood: function (next) {
        if (next === mood) return;
        var was = mood;
        mood = next;
        var goal = next === "hide" ? FAN : next === "peek" ? PEEK : REST;
        if (calm.matches) return near.set(goal);
        if (next === "hide") near.play(was ? [[150, FAN_WIDE], [130, FAN]] : [[170, SWING], [170, FAN_WIDE], [150, FAN]]);
        else if (next === "peek") near.play(was ? [[210, PEEK]] : [[170, SWING], [220, PEEK]]);
        else near.play([[170, SWING], [190, LIFT], [170, REST]]);
      },
      /* Chaque lettre du mot de passe : il serre un peu plus son éventail. */
      squeeze: function () { if (mood === "hide" && !calm.matches && !near.busy()) near.play([[70, FAN_TIGHT], [130, FAN]]); },
      flap: function () {
        if (mood || calm.matches || near.busy()) return;
        near.play(beats(3, REST));
        far.play(beats(3, TUCKED));
      },
      /* Petit réajustement des plumes, de temps en temps. */
      ruffle: function () { if (!mood && !calm.matches && !near.busy()) near.play([[90, LIFT], [80, REST], [90, LIFT], [140, REST]]); }
    };
  };
})();
