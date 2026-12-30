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

/* Cas fictifs pour `node src/build.mjs --exemple` : le prochain Nouvel An,
   puis un inventaire et une livraison suspendue dans les semaines qui viennent. */
export function exemple() {
  const h = 3600 * 1000, today = hours.midnight(Date.now());
  const year = hours.local(today).year + (today >= time(`${hours.local(today).year}-01-02T00:00`) ? 1 : 0);
  const eve = time(`${year - 1}-12-31T14:00`), back = time(`${year}-01-02T08:00`);
  // Un jour ouvré, en dehors du Nouvel An.
  const free = (t) => { while (hours.local(t).weekday === 0 || (t + hours.DAY > eve && t < back)) t += hours.DAY; return t; };
  const stock = free(today + 6 * hours.DAY), van = free(stock + 5 * hours.DAY);
  return clean([
    { type: "magasin", start: eve, end: back, note: "Nouvel An" },
    { type: "magasin", start: stock + 14 * h, end: stock + hours.DAY + 8 * h, note: "Inventaire" },
    { type: "livraison", start: van, end: van + 3 * hours.DAY, note: "Véhicule en révision" }
  ]);
}
