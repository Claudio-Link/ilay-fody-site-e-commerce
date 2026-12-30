/* ==========================================================================
   horaires.js
   Ouvert ou fermé : horaires habituels et fermetures annoncées.
   Lu par toutes les pages du site et par src/build.mjs (mêmes calculs).

   Une fermeture (exportée par gestion.html) : { id, type, start, end, weekday, note }
   start et end en millisecondes ; weekday (0 = dimanche) limite à un jour de la semaine.
   Heure d'Antananarivo : UTC+3, sans heure d'été.
   ========================================================================== */
(function (root) {
  "use strict";

  var app = (root.IlayFody = root.IlayFody || {});
  var HOUR = 3600 * 1000, DAY = 24 * HOUR, ZONE = 3 * HOUR, STEP = HOUR / 4;
  var OPENS = 8, CLOSES = 18;
  var DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  function local(t) {
    var d = new Date(t + ZONE);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth(), date: d.getUTCDate(), weekday: d.getUTCDay(), hour: d.getUTCHours() + d.getUTCMinutes() / 60 };
  }
  function midnight(t) { return Math.floor((t + ZONE) / DAY) * DAY - ZONE; }
  function covers(c, t) {
    return c.start <= t && t < c.end && (c.weekday === null || c.weekday === undefined || c.weekday === local(t).weekday);
  }
  /* Types de la gestion : « magasin » ferme tout, « retrait » et « livraison » un seul service. */
  function shuts(c) { return c.type === "magasin"; }

  function usual(t) { var l = local(t); return l.weekday !== 0 && l.hour >= OPENS && l.hour < CLOSES; }
  function isOpen(t, list) {
    return usual(t) && !list.some(function (c) { return shuts(c) && covers(c, t); });
  }
  /* Prochain moment où la boutique est ouverte (ou fermée) à partir de t. */
  function next(t, list, open) {
    for (var i = Math.ceil(t / STEP) * STEP, stop = t + 200 * DAY; i < stop; i += STEP) if (isOpen(i, list) === open) return i;
    return null;
  }

  function dateText(t, year) {
    var l = local(t);
    return DAYS[l.weekday] + " " + (l.date === 1 ? "1er" : l.date) + " " + MONTHS[l.month] + (year ? " " + l.year : "");
  }
  function hourText(t) {
    var h = local(t).hour, m = Math.round((h % 1) * 60);
    return Math.floor(h) + "h" + (m ? (m < 10 ? "0" : "") + m : "");
  }
  function when(t, now) {
    var gap = Math.round((midnight(t) - midnight(now)) / DAY);
    return gap === 0 ? "aujourd'hui" : gap === 1 ? "demain" : gap < 7 ? DAYS[local(t).weekday] : dateText(t);
  }
  function statusText(now, list) {
    if (isOpen(now, list)) return "Ouvert en ce moment, jusqu'à " + hourText(next(now, list, false));
    var t = next(now, list, true);
    return t ? "Fermé, ouvre " + (local(t).date > 0 && Math.round((midnight(t) - midnight(now)) / DAY) >= 7 ? "le " : "") + when(t, now) + " à " + hourText(t) : "Fermé pour le moment";
  }

  /* Un jour : "open", "part" (avec ses heures d'ouverture), "closed" ou "sunday". */
  function dayState(t, list) {
    var first = midnight(t), spans = [], from = null;
    if (local(t).weekday === 0) return { state: "sunday", text: "Fermé" };
    for (var i = first + OPENS * HOUR; i <= first + CLOSES * HOUR; i += STEP) {
      var open = isOpen(i, list);
      if (open && from === null) from = i;
      if (!open && from !== null) { spans.push([from, i]); from = null; }
    }
    if (!spans.length) return { state: "closed", text: "Fermé" };
    var text = spans.map(function (s) { return hourText(s[0]) + " à " + hourText(s[1]); }).join(", ");
    return { state: spans.length === 1 && spans[0][1] - spans[0][0] === (CLOSES - OPENS) * HOUR ? "open" : "part", text: text };
  }

  /* Premier et dernier jour réellement touchés, reprise du service. */
  function describe(c, list) {
    var first = c.start, last = c.end - 1;
    if (local(first).hour >= CLOSES) first = midnight(first) + DAY;
    if (local(c.end).hour <= OPENS && midnight(c.end) > midnight(first)) last = midnight(c.end) - 1;
    var a = local(first), z = local(last);
    return {
      first: first, last: last, sameDay: midnight(first) === midnight(last), sameMonth: a.month === z.month && a.year === z.year,
      from: a.hour > OPENS && a.hour < CLOSES ? hourText(first) : "",
      until: local(c.end).hour > OPENS && local(c.end).hour < CLOSES ? hourText(c.end) : "",
      // Boutique : prochaine ouverture réelle. Retrait et livraison : premières heures d'ouverture après la fin.
      back: next(c.end, shuts(c) ? list : list.filter(shuts), true)
    };
  }

  app.hours = {
    DAY: DAY, DAYS: DAYS, MONTHS: MONTHS, local: local, midnight: midnight, isOpen: isOpen, next: next, shuts: shuts, covers: covers,
    dateText: dateText, hourText: hourText, when: when, statusText: statusText, dayState: dayState, describe: describe
  };
  app.closures = function () {
    var data = root.document && root.document.getElementById("fermetures");
    return data ? JSON.parse(data.textContent) : [];
  };
})(typeof window !== "undefined" ? window : globalThis);
