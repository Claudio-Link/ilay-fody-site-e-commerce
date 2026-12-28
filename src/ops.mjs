/* Pages internes : caisse.html et gestion.html.
   Le contenu vivant est rendu par js/ops/*.js ; ici, seulement l'ossature. */
import { oiseau } from "./oiseau.mjs";
import { readFileSync } from "node:fs";
import { RAYONS } from "./data.mjs";
import { icon } from "./layout.mjs";

const plain = (s) => s.replace(/&amp;/g, "&");

/* Couleurs de verre par rayon. Suite vérifiée pour les daltonismes courants :
   ne pas changer une teinte sans revalider l'ensemble. */
const GLASS = {
  "fruits-legumes": "#2f8a45",
  cremerie: "#e0a01a",
  boucherie: "#b3261b",
  "epicerie-fine": "#d9772b",
  glaces: "#0a84a0",
  "bien-etre": "#8c2f55",
  maison: "#8a9a2e",
  boulangerie: "#8f4a08"
};
/* Rayons présents en magasin mais absents du site (voir la FAQ). */
const EXTRA = [
  ["boucherie", "Boucherie"],
  ["bien-etre", "Santé & bien-être"],
  ["maison", "Maison & entretien"]
];
export const OPS_RAYONS = [...RAYONS.map((r) => [r.id, plain(r.name)]), ...EXTRA]
  .map(([id, name]) => ({ id, name, color: GLASS[id] }));

/* Icônes Lucide (ISC) propres à la caisse et à la gestion. */
const ICONS = {
  window: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 14 7-4 11 5"/><path d="m10 10 3-7"/><path d="m9 21 3-8.500"/>',
  bottle: '<path d="M10 2h4"/><path d="M10 2v5l-2 3v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V10l-2-3V2"/><path d="M8 13h8"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4.500a4 4 0 0 1 0 7"/><path d="M18 14.500a7 7 0 0 1 4 6.500"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
  orders: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 11h8"/><path d="M8 16h5"/>',
  box: '<path d="m21 8-9-5-9 5v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  settings: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  pause: '<path d="M8 5v14"/><path d="M16 5v14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  back: '<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-7-7Z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  alert: '<path d="m12 3 10 18H2Z"/><path d="M12 10v4"/><path d="M12 17.500h.01"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/><path d="M6 12h.01"/><path d="M18 12h.01"/>',
  mobile: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'
};
const sprite = readFileSync(new URL("./icons.svg", import.meta.url), "utf8").trim().replace(
  "</svg>",
  Object.entries(ICONS).map(([id, d]) =>
    `<symbol id="i-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</symbol>`
  ).join("\n    ") + "\n</svg>"
);
if (!sprite.includes("i-receipt")) throw new Error("Sprite d'icônes : balise </svg> introuvable.");

const logo = (cls) => `<img class="${cls}" src="assets/images/logo-ilay-fody.png" alt="" width="330" height="330">`;

const caisse = {
  file: "caisse.html", title: "Caisse · Ilay Fody", css: "caisse", scripts: ["encaissement", "caisse"],
  body: `
  <h1 class="sr-only">Caisse Ilay Fody</h1>
  <section class="opening" id="opening" hidden>
    <canvas class="opening__glass" data-glass="side" data-tone="light" aria-hidden="true"></canvas>
    <form class="opening__form" id="opening-form" data-glass-copy>
      ${logo("opening__logo")}
      <h2 class="opening__title">Ouvrir la caisse</h2>
      <p class="opening__lead" id="opening-lead">Le vitrail du jour est vierge. Chaque vente en posera un morceau.</p>
      <label class="opening__field">Votre prénom
        <input name="seller" type="text" list="sellers" autocomplete="off" required maxlength="40">
        <datalist id="sellers"></datalist>
      </label>
      <label class="opening__field">Fond de caisse, en ariary
        <input name="float" type="text" inputmode="numeric" autocomplete="off" required placeholder="50 000">
      </label>
      <button class="btn btn--accent btn--lg" type="submit">Ouvrir la caisse ${icon("arrow-right")}</button>
      <a class="opening__link" href="gestion.html">Aller à la gestion</a>
    </form>
  </section>

  <div class="till" id="till" hidden>
    <header class="till__bar">
      <a class="till__brand" href="gestion.html" aria-label="Ilay Fody, aller à la gestion">${logo("till__logo")}</a>
      <div class="till__who"><strong id="who"></strong><span id="who-since"></span></div>
      <div class="till__day" id="day-strip"></div>
      <div class="till__sum"><span id="day-count"></span><strong id="day-total"></strong></div>
      <button class="tool" type="button" id="open-follow">${icon("receipt")}<span>Suivi et Z</span></button>
      <button class="tool" type="button" id="open-returns">${icon("bottle")}<span>Consignes</span></button>
      <button class="tool" type="button" id="open-waiting">${icon("pause")}<span>En attente</span><b class="tool__count" id="waiting-count" hidden></b></button>
      <button class="tool" type="button" id="open-close">${icon("lock")}<span>Clôturer</span></button>
    </header>

    <main class="till__stall" id="contenu">
      <div class="stall__tools">
        <label class="ops-search">${icon("search")}<span class="sr-only">Chercher un produit</span>
          <input type="search" id="search" placeholder="Chercher un produit" autocomplete="off"></label>
        <select class="stall__stock" id="stock" aria-label="Filtrer par stock"></select>
        <div class="stall__rayons" id="rayons" role="group" aria-label="Rayons"></div>
      </div>
      <div class="stall" id="stall"></div>
    </main>

    <aside class="ticket" id="ticket" aria-labelledby="ticket-title">
      <header class="ticket__head">
        <h2 id="ticket-title">Ticket</h2>
        <button type="button" class="text-btn" id="hold">Mettre en attente</button>
        <button type="button" class="text-btn text-btn--danger" id="clear">Vider</button>
        <button type="button" class="ticket__fold" id="fold" aria-label="Replier le ticket">${icon("chevron-down")}</button>
      </header>
      <div class="ticket__who">
        <div class="segmented" id="modes" role="group" aria-label="Mode de remise"></div>
        <div id="handover"></div>
        <div id="client"></div>
      </div>
      <div class="ticket__lines" id="lines"></div>
      <div class="ticket__note" id="note"></div>
      <footer class="ticket__foot">
        <canvas class="ticket__glass" data-glass="deep" data-tone="light" aria-hidden="true"></canvas>
        <div class="ticket__discount" id="discount" role="group" aria-label="Remise"></div>
        <p class="ticket__total"><span id="total-label">Total</span><strong id="total">0 Ar</strong></p>
        <button class="btn btn--accent ticket__pay" type="button" id="pay">Encaisser ${icon("arrow-right")}</button>
      </footer>
    </aside>
    <button class="ticket-tab" id="unfold" type="button"></button>
  </div>`
};

const VIEWS = [
  ["jour", "Aujourd'hui", "window"],
  ["commandes", "Commandes", "orders"],
  ["produits", "Produits", "box"],
  ["ventes", "Ventes", "receipt"],
  ["clients", "Clients", "people"],
  ["reglages", "Réglages", "settings"]
];
const gestion = {
  file: "gestion.html", title: "Gestion · Ilay Fody", css: "gestion", scripts: ["encaissement", "aile", "oiseau", "gestion"],
  body: `
  <section class="opening" id="gate" aria-label="Connexion" hidden>
    <canvas class="opening__glass" data-glass="side" aria-hidden="true"></canvas>
    <div class="opening__form" data-glass-copy>
      ${logo("opening__logo")}
      <div id="gate-form"></div>
      <noscript><p>La gestion a besoin de JavaScript.</p></noscript>
    </div>
    <div class="perch">${oiseau}</div>
  </section>

  <div class="desk" id="desk" hidden>
    <aside class="rail">
      <canvas class="rail__glass" data-glass="side" aria-hidden="true"></canvas>
      ${logo("rail__logo")}
      <div class="rail__inner" data-glass-copy>
        <p class="rail__name">Ilay Fody<span>Gestion</span></p>
        <nav aria-label="Gestion">
          <ul class="rail__nav">
            ${VIEWS.map(([id, l, i]) => `<li><a href="#${id}" data-view="${id}">${icon(i)}<span>${l}</span><b data-badge="${id}" hidden></b></a></li>`).join("\n            ")}
          </ul>
        </nav>
        <a class="btn btn--accent rail__till" href="caisse.html">Ouvrir la caisse</a>
        <div class="rail__links"><a href="index.html">Voir le site</a><button type="button" id="logout">Se déconnecter</button></div>
      </div>
    </aside>
    <main class="desk__main" id="contenu" tabindex="-1"></main>
  </div>`
};

export const OPS_PAGES = [caisse, gestion];

export const opsLayout = (p) => `<!DOCTYPE html>
<!-- Page générée par src/build.mjs : modifier src/ops.mjs, pas ce fichier. -->
<html lang="fr" data-root="">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="${p.css === "caisse" ? "#FFFFFF" : "#0b2417"}">
  <meta name="robots" content="noindex, nofollow">
  <title>${p.title}</title>
  <link rel="icon" type="image/png" href="assets/images/favicon.png">
  <link rel="apple-touch-icon" href="assets/images/apple-touch-icon.png">
  <link rel="stylesheet" href="css/ops.css">
  <link rel="stylesheet" href="css/${p.css}.css">
</head>
<body class="ops ops--${p.css}">
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  ${sprite}
  <div class="demo-bar" id="demo-bar" hidden>
    <p>Données d'exemple, fictives. Vos vraies ventes ne sont pas touchées.</p>
    <button type="button" id="demo-off">Quitter l'exemple</button>
  </div>
${p.body}
  <div class="toasts" id="toasts" role="status" aria-live="polite"></div>
  <div class="tip" id="tip" hidden></div>
  <div class="print" id="print" aria-hidden="true"></div>
  <script src="js/glass.js" defer></script>
  <script src="js/ops/catalog.js" defer></script>
  <script src="js/ops/store.js" defer></script>
  <script src="js/ops/ui.js" defer></script>
  <script src="js/ops/access.js" defer></script>
  ${p.scripts.map((f) => `<script src="js/ops/${f}.js" defer></script>`).join("\n  ")}
</body>
</html>
`;
