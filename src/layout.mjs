/* Gabarit commun : head, header, footer, panier. */
import { SITE, RAYONS } from "./data.mjs";
import { FERMETURES } from "./fermetures.mjs";
import { readFileSync } from "node:fs";

const sprite = readFileSync(new URL("./icons.svg", import.meta.url), "utf8").trim();

export const icon = (id, cls = "") =>
  `<svg class="icon${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="#i-${id}"></use></svg>`;

const NAV = [
  ["produits.html", "Nos produits"],
  ["annonces.html", "Annonces"],
  ["a-propos.html", "À propos"],
  ["engagements.html", "Nos engagements"],
  ["contact.html", "Contact"]
];

const strip = (s) => s.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");
const attr = (s) => strip(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/* p : { file, title, desc, body, bodyClass, image, jsonld, noindex, root, section } */
export function layout(p) {
  const r = p.root ?? "../".repeat(p.file.split("/").length - 1);
  const url = SITE.url + (p.file === "index.html" ? "" : p.file);
  const image = SITE.url + (p.image || "assets/images/hero-marche.webp");
  const active = p.section || p.file;
  const closures = p.closures || FERMETURES;
  const current = (h) => (h === active ? ` aria-current="${h === p.file ? "page" : "true"}"` : "");

  return `<!DOCTYPE html>
<!-- Page générée par src/build.mjs : modifier src/, pas ce fichier. -->
<html lang="fr" data-root="${r}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#FAF8F1">
  <title>${p.title}</title>
  <meta name="description" content="${attr(p.desc)}">
${p.noindex ? `  <meta name="robots" content="noindex">` : `  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="Ilay Fody">
  <meta property="og:title" content="${attr(p.title)}">
  <meta property="og:description" content="${attr(p.desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">`}
  <link rel="icon" type="image/png" href="${r}assets/images/favicon.png">
  <link rel="apple-touch-icon" href="${r}assets/images/apple-touch-icon.png">
  <link rel="preload" href="${r}assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${r}assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${r}css/style.css">
  <script>document.documentElement.classList.add("js");</script>${p.jsonld ? `
  <script type="application/ld+json">${JSON.stringify(p.jsonld).replace(/</g, "\\u003c")}</script>` : ""}
</head>

<body${p.bodyClass ? ` class="${p.bodyClass}"` : ""}>
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  ${sprite}

${active === "annonces.html" ? "" : `  <a class="closure-bar" href="${r}annonces.html" data-closure-bar hidden><span data-closure-text></span> <span class="closure-bar__more">Voir l'annonce</span></a>
`}  <header class="site-header" id="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="${r}index.html" aria-label="Ilay Fody, accueil">
        <img class="brand__mark" src="${r}assets/images/logo-ilay-fody.png" alt="" width="330" height="330">
        <span class="brand__text">
          <span class="brand__name">Ilay Fody</span>
          <span class="brand__tagline">Épicerie fine, Androhibe</span>
        </span>
      </a>
      <nav class="site-nav" aria-label="Navigation principale">
        <ul class="nav-list">
          ${NAV.map(([h, l]) => `<li><a class="nav-link" href="${r}${h}"${current(h)}>${l}</a></li>`).join("\n          ")}
        </ul>
      </nav>
      <div class="header-actions">
        <a class="orders-link" href="${r}mon-compte.html"${current("mon-compte.html")} aria-label="Mon compte" title="Mon compte">${icon("user")}</a>
        <a class="cart-button" href="${r}commande.html" data-cart-open>
          ${icon("shopping-bag")}
          <span class="cart-button__label">Panier</span>
          <span class="cart-button__count" data-cart-count hidden>0</span>
        </a>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Ouvrir le menu">
          ${icon("menu", "menu-toggle__open")}
          ${icon("x", "menu-toggle__close")}
        </button>
      </div>
    </div>
    <span class="scroll-progress" aria-hidden="true"></span>
  </header>

  <div class="mobile-menu" id="mobile-menu" aria-hidden="true" inert>
    <nav aria-label="Navigation mobile">
      <ul class="mobile-menu__nav">
        ${[["index.html", "Accueil"], ...NAV, ["mon-compte.html", "Mon compte"], ["mes-commandes.html", "Mes commandes"], ["faq.html", "Questions fréquentes"]].map(([h, l]) => `<li><a class="mobile-nav-link" href="${r}${h}"${current(h)}>${l}</a></li>`).join("\n        ")}
      </ul>
    </nav>
    <div class="mobile-menu__footer">
      <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
      <div class="mobile-menu__contact">
        <a href="tel:${SITE.tel}">${SITE.telLabel}</a>
        <a href="mailto:${SITE.mail}">${SITE.mail}</a>
        <span>Androhibe, Centre de Gaïa, Antananarivo</span>
      </div>
    </div>
  </div>

  <main id="contenu" tabindex="-1">
${p.body(r)}
  </main>

  <footer class="site-footer">
    <canvas class="site-footer__glass" data-glass="band" aria-hidden="true"></canvas>
    <div class="container">
      <div class="footer__grid">
        <div class="footer__brand">
          <img class="footer__brand-mark" src="${r}assets/images/logo-ilay-fody.png" alt="Ilay Fody" width="330" height="330" loading="lazy" decoding="async">
          <p class="footer__tagline">La terre nourrit, les gens unissent.</p>
        </div>
        <nav aria-label="Rayons">
          <h2 class="footer__title">Nos rayons</h2>
          <ul class="footer__list">
            ${RAYONS.map((x) => `<li><a href="${r}produits.html?rayon=${x.id}">${x.name}</a></li>`).join("\n            ")}
          </ul>
        </nav>
        <nav aria-label="La maison">
          <h2 class="footer__title">La maison</h2>
          <ul class="footer__list">
            <li><a href="${r}a-propos.html">À propos</a></li>
            <li><a href="${r}engagements.html">Nos engagements</a></li>
            <li><a href="${r}annonces.html">Annonces</a></li>
            <li><a href="${r}mon-compte.html">Mon compte</a></li>
            <li><a href="${r}mes-commandes.html">Mes commandes</a></li>
            <li><a href="${r}faq.html">Questions fréquentes</a></li>
            <li><a href="${r}contact.html">Contact</a></li>
          </ul>
        </nav>
        <div>
          <h2 class="footer__title">Nous trouver</h2>
          <ul class="footer__list">
            <li><a href="${SITE.map}" target="_blank" rel="noopener">Androhibe, Centre de Gaïa<br>Antananarivo 101</a></li>
            <li><a href="tel:${SITE.tel}">${SITE.telLabel}</a></li>
            <li><a href="mailto:${SITE.mail}">${SITE.mail}</a></li>
            <li><span>Lundi au samedi, 8h à 18h</span></li>
          </ul>
        </div>
      </div>
      <div class="footer__bottom">
        <p>© <span data-year>2026</span> Ilay Fody</p>
        <div class="footer__legal">
          <a href="${r}mentions-legales.html">Mentions légales</a>
          <a href="${r}confidentialite.html">Confidentialité</a>
        </div>
      </div>
    </div>
  </footer>

  <button class="back-to-top" type="button" aria-label="Revenir en haut de la page">${icon("arrow-up")}</button>

  <div class="cart-overlay" id="cart-overlay" aria-hidden="true" inert>
    <div class="cart-overlay__backdrop" data-cart-close></div>
    <section class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
      <header class="cart-drawer__head">
        <h2 class="cart-drawer__title" id="cart-title">Votre panier <span data-cart-label hidden></span></h2>
        <button class="cart-drawer__close" type="button" aria-label="Fermer le panier" data-cart-close>${icon("x")}</button>
      </header>
      <div class="cart-drawer__body">
        <div class="cart-undo" data-cart-undo hidden><span></span><button type="button" data-undo>Annuler</button></div>
        <p class="cart-empty" data-cart-empty>Rien pour l'instant. Un fruit, un fromage, un café ?</p>
        <div class="cart-list" data-cart-list></div>
        <div class="more" data-cart-more hidden></div>
        <a class="link-arrow" href="${r}produits.html" data-cart-empty>Voir tous nos produits ${icon("arrow-right")}</a>
      </div>
      <footer class="cart-drawer__foot" data-cart-filled hidden>
        <div class="cart-summary"><span>Total estimé</span><strong data-cart-total>0 Ar</strong></div>
        <p class="cart-drawer__note">Prix indicatifs. La boutique confirme la disponibilité et le montant final.</p>
        <a class="btn btn--primary btn--lg cart-drawer__submit" href="${r}commande.html">Passer commande ${icon("arrow-right")}</a>
        <div class="cart-drawer__secondary">
          <a href="tel:${SITE.tel}">Appeler la boutique</a>
          <button type="button" data-cart-clear>Vider le panier</button>
        </div>
      </footer>
    </section>
  </div>
  <div class="sr-only" role="status" aria-live="polite" data-cart-status></div>

${closures.length ? `  <script type="application/json" id="fermetures">${JSON.stringify(closures).replace(/</g, "\\u003c")}</script>
` : ""}  <script src="${r}js/horaires.js" defer></script>
  <script src="${r}js/catalog.js" defer></script>
  <script src="${r}js/navigation.js" defer></script>
  <script src="${r}js/animations.js" defer></script>
  <script src="${r}js/glass.js" defer></script>
  <script src="${r}js/interactions.js" defer></script>
  <script src="${r}js/cart.js" defer></script>
${(p.scripts || []).map((x) => `  <script src="${r}${x}" defer></script>\n`).join("")}  <script src="${r}js/main.js" defer></script>
</body>
</html>
`;
}
