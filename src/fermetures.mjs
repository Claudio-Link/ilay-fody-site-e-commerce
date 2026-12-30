/* Fermetures annoncées sur le site.
   Source : src/fermetures.json, exporté depuis gestion.html (Réglages, Fermetures).
   Il peut aussi s'écrire à la main :
   [{ "type": "magasin", "start": "2027-01-01T08:00", "end": "2027-01-02T08:00", "note": "Jour de l'An" }]
   type : magasin (ferme tout), retrait ou livraison ; heures d'Antananarivo. */
import { existsSync, readFileSync } from "node:fs";
import "../js/horaires.js";

export const hours = globalThis.IlayFody.hours;

const time = (v) => (typeof v === "number" ? v : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) ? Date.parse(v + ":00+03:00") : NaN);

export function clean(list) {
  if (!Array.isArray(list)) throw new Error("src/fermetures.json : une liste est attendue");
  return list.map((c, i) => {
    const start = time(c.start), end = time(c.end);
    if (!["magasin", "retrait", "livraison"].includes(c.type)) throw new Error(`src/fermetures.json, ligne ${i + 1} : type inconnu « ${c.type} »`);
    if (!(end > start)) throw new Error(`src/fermetures.json, ligne ${i + 1} : dates invalides`);
    const d = new Date(start + 3 * 3600 * 1000).toISOString().slice(0, 10);
    return { id: `${c.type}-${d}${i ? "-" + (i + 1) : ""}`, type: c.type, start, end, weekday: Number.isInteger(c.weekday) ? c.weekday : null, note: String(c.note ?? "").trim() };
  }).sort((a, b) => a.start - b.start);
}

const file = new URL("./fermetures.json", import.meta.url);
export const FERMETURES = existsSync(file) ? clean(JSON.parse(readFileSync(file, "utf8"))) : [];

/* Trois cas fictifs, datés à partir d'aujourd'hui, pour `node src/build.mjs --exemple`. */
export function exemple() {
  const day = (n) => hours.midnight(Date.now()) + n * hours.DAY;
  const skip = (n) => (hours.local(day(n)).weekday === 0 ? n + 1 : n);
  const h = 3600 * 1000, a = skip(2), b = skip(a + 4), c = skip(b + 5);
  return clean([
    { type: "magasin", start: day(a), end: day(a + 1) + 8 * h, note: "Jour férié" },
    { type: "magasin", start: day(b) + 14 * h, end: day(b + 1) + 8 * h, note: "Inventaire" },
    { type: "livraison", start: day(c), end: day(c + 3), note: "Véhicule en révision" }
  ]);
}
