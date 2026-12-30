import { SITE, RAYONS, PRODUCTS, VALUES, FAQ } from "./data.mjs";
import { FERMETURES, exemple, hours } from "./fermetures.mjs";
import { icon } from "./layout.mjs";
import { OPS_RAYONS } from "./ops.mjs";
import { chaume, feuillage, feuille, perchoir } from "./oiseau.mjs";

const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "&nbsp;");
const rayonOf = (p) => RAYONS.find((x) => x.id === p.rayon);
const plain = (s) => s.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");

/* --- Fragments ------------------------------------------------------------ */
const qty = (p, r, lg = "") =>
  p.price
    ? `<div class="qty${lg}" data-qty="${p.id}">
              <button class="qty__add" type="button" data-qty-add aria-label="Ajouter ${p.name} au panier">${icon("plus")}<span>Ajouter</span></button>
              <div class="qty__stepper" hidden>
                <button class="qty__btn" type="button" data-qty-dec aria-label="Diminuer la quantité de ${p.name}">${icon("minus")}</button>
                <span class="qty__value" data-qty-value>1</span>
                <button class="qty__btn" type="button" data-qty-inc aria-label="Augmenter la quantité de ${p.name}">${icon("plus")}</button>
              </div>
            </div>`
    : `<a class="qty__add qty__ask" href="${r}contact.html?produit=${p.id}" aria-label="Demander le prix de ${p.name}">Demander le prix</a>`;

const price = (p) =>
  p.price
    ? `<p class="product-card__price">${fmt(p.price)} <span class="product-card__unit">Ar / ${p.unit}</span></p>`
    : `<p class="product-card__unit">Prix en magasin</p>`;

/* Le lien du titre couvre toute la carte ; le bouton d'ajout est posé sur la photo. */
const card = (p, r) => `
          <article class="product-card" data-product="${p.id}" data-rayon="${p.rayon}" data-price="${p.price ?? ""}" data-search="${plain(`${p.name} ${p.type} ${rayonOf(p).name} ${p.desc}`)}">
            <div class="product-card__media">
              <img src="${r}assets/images/products/${p.img}" alt="${p.alt}" width="${p.w}" height="${p.h}" style="object-position:${p.pos};view-transition-name:p-${p.id}" loading="lazy" decoding="async">
            </div>
            <h3 class="product-card__title"><a class="product-card__link" href="${r}produit/${p.id}.html">${p.name}</a></h3>
            <p class="product-card__desc">${p.desc}</p>
            ${p.price
    ? `<div class="product-card__pricing">${price(p)}<p class="product-card__subtotal" data-subtotal="${p.id}" hidden></p></div>
            <div class="product-card__buy">${qty(p, r)}</div>`
    : `<a class="product-card__ask" href="${r}contact.html?produit=${p.id}" aria-label="Demander le prix de ${p.name}">Demander le prix</a>`}
          </article>`;

/* Chapitre d'un rayon : la composition des photos dépend du nombre de produits. */
const chapter = (x, r) => {
  const items = PRODUCTS.filter((p) => p.rayon === x.id);
  return items.length ? `
          <section class="chapter${items.length === 1 ? " chapter--solo" : ""}" id="${x.id}" data-chapter="${x.id}" aria-labelledby="rayon-${x.id}">
            <header class="chapter__head"><h2 id="rayon-${x.id}">${x.name}</h2><p>${x.note}</p></header>
            <div class="chapter__grid">${items.map((p) => card(p, r)).join("")}
            </div>
          </section>` : "";
};

const pageHero = (title, lead, extra = "") => `
    <section class="page-hero">
      <canvas class="page-hero__glass" data-glass="side" aria-hidden="true"></canvas>
      <div class="container">
        <div class="page-hero__copy" data-glass-copy>
          <h1>${title}</h1>
          <p>${lead}</p>${extra}
        </div>
      </div>
    </section>`;

const visit = (r) => `
    <section class="visit" aria-labelledby="visit-title">
      <div class="container visit__grid">
        <div>
          <h2 class="h-section" id="visit-title">Passez nous voir à Androhibe.</h2>
          <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
        </div>
        <dl class="visit__facts">
          <div><dt>Adresse</dt><dd>Centre de Gaïa, Androhibe<br>Antananarivo 101</dd></div>
          <div><dt>Horaires</dt><dd>Lundi au samedi, 8h à 18h<br>Dimanche : fermé</dd></div>
          <div><dt>Téléphone</dt><dd><a href="tel:${SITE.tel}">${SITE.telLabel}</a></dd></div>
        </dl>
        <div class="visit__actions">
          <a class="btn btn--accent btn--lg" href="${SITE.map}" target="_blank" rel="noopener">Voir l'itinéraire ${icon("arrow-up-right")}</a>
          <a class="btn btn--ghost-light btn--lg" href="${r}contact.html">Nous écrire</a>
        </div>
      </div>
    </section>`;

const quote = `
    <section class="quote" aria-label="Notre philosophie">
      <canvas class="quote__glass" data-glass="frame" aria-hidden="true"></canvas>
      <blockquote class="quote__text" data-glass-copy>
        <p>Un bon légume est un légume qui a pris son temps.</p>
      </blockquote>
    </section>`;

const crumbs = (r, items) => `
      <nav class="crumbs" aria-label="Fil d'Ariane">
        <ol>
          <li><a href="${r}index.html">Accueil</a></li>
          ${items.map(([l, h]) => (h ? `<li><a href="${r}${h}">${l}</a></li>` : `<li aria-current="page">${l}</li>`)).join("\n          ")}
        </ol>
      </nav>`;

const field = (id, label, input, error, required = true) => `
            <div class="field">
              <label class="field__label" for="${id}">${label}${required ? "" : ` <span class="field__opt">(facultatif)</span>`}</label>
              ${input}${error ? `
              <p class="field__error" id="${id}-error" hidden>${error}</p>` : ""}
            </div>`;

/* --- Accueil -------------------------------------------------------------- */
const STOPS = [
  { t: "Les étals", d: "Légumes verts, carottes, pommes de terre : ce que la saison donne, rangé en cagettes de bois.", rayon: "fruits-legumes", l: "Voir les fruits et légumes", x: 0.87, y: 0.4, z: 1.4 },
  { t: "La vitrine", d: "Fromages à la coupe et produits frais, gardés au froid et vendus au poids.", rayon: "cremerie", l: "Voir la crèmerie", x: 0.27, y: 0.42, z: 1.4 },
  { t: "Les bocaux", d: "Confitures, miel, café : l'épicerie fine tient sur une étagère, choisie pot par pot.", rayon: "epicerie-fine", l: "Voir l'épicerie fine", x: 0.06, y: 0.5, z: 2 }
];

const home = {
  file: "index.html",
  title: "Ilay Fody · Épicerie fine &amp; produits frais à Antananarivo",
  desc: "Fruits, légumes, crèmerie, boulangerie et épicerie fine : découvrez la sélection Ilay Fody à Androhibe, Antananarivo, et préparez votre commande.",
  jsonld: {
    "@context": "https://schema.org", "@type": "GroceryStore", name: "Ilay Fody",
    description: "Épicerie fine et primeur à Androhibe, Antananarivo.",
    url: SITE.url, logo: SITE.url + "assets/images/logo-ilay-fody.png", image: SITE.url + "assets/images/hero-marche.webp",
    telephone: SITE.tel, email: SITE.mail,
    address: { "@type": "PostalAddress", streetAddress: "Androhibe, Centre de Gaïa", addressLocality: "Antananarivo", postalCode: "101", addressCountry: "MG" },
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "08:00", closes: "18:00" }]
  },
  body: (r) => `
    <section class="scene" data-scene aria-labelledby="hero-title">
      <div class="scene__stage">
        <div class="scene__view">
          <img class="scene__photo" src="${r}assets/images/hero-marche.webp" alt="L'équipe d'Ilay Fody dans l'épicerie d'Androhibe, devant les étals de légumes." width="1920" height="774" fetchpriority="high">
          <canvas class="scene__glass" aria-hidden="true"></canvas>
          <div class="container scene__inner">
            <div class="scene__copy">
              <h1 id="hero-title">La terre nourrit, les gens unissent.</h1>
              <p>Primeur, crèmerie, boulangerie et épicerie fine à Androhibe : le meilleur des produits malgaches, choisis un par un.</p>
              <div class="scene__actions">
                <a class="btn btn--accent btn--lg" href="${r}produits.html">Découvrir nos produits ${icon("arrow-right")}</a>
              </div>
              <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
            </div>
          </div>
        </div>
        <ol class="scene__stops">${STOPS.map((s) => `
          <li class="scene__stop" data-x="${s.x}" data-y="${s.y}" data-z="${s.z}">
            <h2>${s.t}</h2>
            <p>${s.d}</p>
            <a class="link-arrow" href="${r}produits.html?rayon=${s.rayon}">${s.l} ${icon("arrow-right")}</a>
          </li>`).join("")}
        </ol>
      </div>
    </section>

    <section class="section" aria-label="Présentation">
      <div class="container manifesto">
        <p class="manifesto__text" data-words>Une épicerie de quartier, avec l'exigence d'une maison de produits. Chaque référence passe par le même filtre : le goût, l'origine, la fraîcheur.</p>
        <a class="link-arrow" href="${r}a-propos.html">Notre histoire ${icon("arrow-right")}</a>
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="rayons-title">
      <div class="container">
        <div class="section-head__row">
          <h2 class="h-section" id="rayons-title" data-reveal>Entrez par le rayon qui vous fait envie.</h2>
        </div>
        <ul class="panels">${RAYONS.map((x) => `
          <li class="panel">
            <a href="${r}produits.html?rayon=${x.id}">
              <img src="${r}assets/images/products/${x.img}" alt="" loading="lazy" decoding="async">
              <span class="panel__label"><strong>${x.name}</strong><span>${x.note}</span></span>
            </a>
          </li>`).join("")}
        </ul>
        <p class="panels__note">Aussi en magasin : boucherie et charcuterie, santé et bien-être, maison et entretien.</p>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="selection-title">
      <div class="container">
        <div class="section-head__row">
          <h2 class="h-section" id="selection-title" data-reveal>La sélection du moment.</h2>
          <a class="link-arrow" href="${r}produits.html">Tous les produits ${icon("arrow-right")}</a>
        </div>
        <div class="section-body product-grid">${PRODUCTS.filter((p) => p.price).map((p) => card(p, r)).join("")}
        </div>
        <p class="product-note">Prix indicatifs en ariary, susceptibles d'évoluer selon les arrivages.</p>
      </div>
    </section>
${quote}
    <section class="section" aria-labelledby="promises-title">
      <div class="container promises">
        <div class="promises__head">
          <h2 class="h-section" id="promises-title" data-reveal>Six promesses, tenues en rayon.</h2>
          <a class="link-arrow" href="${r}engagements.html">Lire nos engagements ${icon("arrow-right")}</a>
        </div>
        <ul class="promises__list">
          ${VALUES.map(([t], i) => `<li><a href="${r}engagements.html#promesse-${i + 1}">${t} ${icon("arrow-up-right")}</a></li>`).join("\n          ")}
        </ul>
      </div>
    </section>
${visit(r)}`
};

/* --- Catalogue ------------------------------------------------------------ */
const produits = {
  file: "produits.html",
  title: "Nos produits · Ilay Fody",
  desc: "Fruits, légumes, fromages, pain, épicerie fine et glaces artisanales : parcourez la sélection Ilay Fody et composez votre panier.",
  body: (r) => `
    <section class="shop" data-shop aria-labelledby="shop-title">
      <div class="container shop__layout">
        <div class="shop__side">
          <h1 id="shop-title">Nos produits</h1>
          <form class="shop__tools" role="search" data-shop-form>
            <div class="shop__search">
              ${icon("search")}
              <label class="sr-only" for="shop-q">Rechercher un produit</label>
              <input id="shop-q" name="q" type="search" placeholder="Miel, fromage…" autocomplete="off" enterkeyhint="search">
            </div>
            <div class="shop__sort">
              <label class="sr-only" for="shop-sort">Trier les produits</label>
              <select id="shop-sort" name="tri">
                <option value="">Par rayon</option>
                <option value="prix">Prix croissant</option>
                <option value="prix-desc">Prix décroissant</option>
                <option value="nom">De A à Z</option>
              </select>
              ${icon("chevron-down")}
            </div>
          </form>
          <nav class="shop__index" aria-label="Rayons" data-shop-index>
            <ul>
              ${RAYONS.map((x) => `<li><a href="#${x.id}" data-chapter-link="${x.id}">${x.name}</a></li>`).join("\n              ")}
            </ul>
          </nav>
          <div class="shop__cart" data-cart-filled hidden>
            <p>Votre panier <strong data-cart-total>0 Ar</strong></p>
            <a class="btn btn--primary" href="${r}commande.html">Commander</a>
          </div>
        </div>
        <div class="shop__main" data-shop-results>
        <p class="shop__count sr-only" role="status" data-shop-count></p>
        <div class="chapters" data-shop-chapters>${RAYONS.map((x) => chapter(x, r)).join("")}
          <section class="store" data-chapter="" aria-labelledby="rayon-magasin">
            <h2 id="rayon-magasin">Le reste vous attend à Androhibe.</h2>
            <p>Boucherie et charcuterie, santé et bien-être, maison et entretien : ces rayons se visitent sur place, au Centre de Gaïa.</p>
            <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
            <a class="btn btn--outline" href="${SITE.map}" target="_blank" rel="noopener">Voir l'itinéraire ${icon("arrow-up-right")}</a>
          </section>
        </div>
        <div class="shop__flat" data-shop-flat hidden></div>
        <div class="shop__empty" data-shop-empty hidden>
          <h2>Rien à ce nom sur le site.</h2>
          <p>Nous l'avons peut-être en magasin. Appelez-nous au <a href="tel:${SITE.tel}">${SITE.telLabel}</a>, ou repartez de la liste complète.</p>
          <button class="btn btn--outline" type="button" data-shop-reset>Voir tous les produits</button>
        </div>
        <p class="product-note">Prix indicatifs en ariary, susceptibles d'évoluer selon les arrivages.</p>
        </div>
      </div>
    </section>`
};

/* --- Annonces de fermeture ------------------------------------------------ */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TITLES = { magasin: "La boutique est fermée.", retrait: "Pas de retrait de commande.", livraison: "Pas de livraison." };
const SERVICES = [["Boutique", "fermée", ["magasin"]], ["Retrait des commandes", "suspendu", ["magasin", "retrait"]], ["Livraison", "suspendue", ["magasin", "livraison"]]];

const avis = (c, list, r) => {
  const d = hours.describe(c, list), a = hours.local(d.first), z = hours.local(d.last);
  const nth = (n) => (n === 1 ? "1<sup>er</sup>" : n);
  const date = d.sameDay
    ? `<span>${hours.DAYS[a.weekday]}</span><strong>${nth(a.date)}</strong><span>${hours.MONTHS[a.month]} ${a.year}</span>`
    : `<span>${hours.DAYS[a.weekday]} au ${hours.DAYS[z.weekday]}</span><strong>${nth(a.date)}<i aria-hidden="true"></i><span class="sr-only"> au </span>${nth(z.date)}</strong><span>${d.sameMonth ? "" : hours.MONTHS[a.month] + " – "}${hours.MONTHS[z.month]} ${z.year}</span>`;
  const part = [d.from && `à partir de ${d.from}`, d.until && `jusqu'à ${d.until}`].filter(Boolean).join(", ");
  const back = `${hours.dateText(d.back)} à ${hours.hourText(d.back)}`;
  return `
          <article class="news__item" id="${c.id}" data-news-item data-start="${c.start}" data-end="${c.end}" aria-labelledby="titre-${c.id}">
            ${feuille}
            <div class="news__media news__date news__date--${c.type}">${date}${part ? `<span class="news__part">${part}</span>` : ""}</div>
            <div class="news__copy">
              <p class="news__type">${c.note ? esc(c.note) : "Fermeture exceptionnelle"}<span data-when></span></p>
              <h2 id="titre-${c.id}">${c.type === "magasin" && d.sameDay && d.from ? `La boutique ferme à ${d.from}.` : TITLES[c.type]}</h2>
              ${c.weekday !== null ? `<p>Seulement le ${hours.DAYS[c.weekday]}, pendant cette période.</p>\n              ` : ""}<p class="news__back">${c.type === "magasin" ? "Réouverture" : "Reprise"} <strong>${back}</strong></p>
              <ul class="news__services">
                ${SERVICES.map(([name, off, by]) => { const shut = by.includes(c.type); return `<li class="${shut ? "is-shut" : "is-on"}"><span>${name}</span> ${shut ? off + (d.sameDay && d.from ? ` dès ${d.from}` : "") : "comme d'habitude"}</li>`; }).join("\n                ")}
              </ul>
              <div class="news__links"><a class="link-arrow" href="${r}produits.html"><span data-before>Commander avant</span> ${icon("arrow-right")}</a><button class="news__share" type="button" data-share="${c.type === "magasin" ? "Ilay Fody sera fermé" : TITLES[c.type].replace(".", " chez Ilay Fody")}, ${d.sameDay ? hours.dateText(d.first) + (part ? ` ${part}` : "") : `du ${hours.dateText(d.first)}${d.from ? ` à ${d.from}` : ""} au ${hours.dateText(d.last)}${d.until ? ` à ${d.until}` : ""}`}. ${c.type === "magasin" ? "Réouverture" : "Reprise"} ${back}." aria-label="Partager cette annonce">Partager</button></div>
            </div>
          </article>`;
};

const annoncesPage = (list, demo) => ({
  file: demo ? "annonces-exemple.html" : "annonces.html",
  section: "annonces.html", noindex: demo, closures: list,
  title: "Fermetures et horaires · Ilay Fody",
  desc: "Jours fériés, congés, inventaire : les fermetures de la boutique Ilay Fody à Androhibe, Antananarivo, avec la date de réouverture.",
  scripts: ["js/annonces.js"],
  body: (r) => `${demo ? `
    <p class="news-demo">Exemple : ces fermetures sont fictives. Cette page n'est pas destinée à être mise en ligne.</p>` : ""}
    <section class="news-hero" aria-labelledby="news-title">
      <div class="shade" aria-hidden="true">${feuillage}</div>
      <div class="container news-hero__inner">
        <div class="news-hero__copy">
          <h1 id="news-title">Ouvert ou fermé ?</h1>
          <p>Jours fériés, congés, inventaire : nos fermetures sont annoncées ici, avec la date de réouverture.</p>
          <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
        </div>
        ${perchoir}
      </div>
    </section>
    <div class="container">
      <section class="agenda" data-agenda hidden aria-labelledby="agenda-title">
        <div class="agenda__head">
          <h2 id="agenda-title">Les trois semaines à venir</h2>
          <p>Du lundi au samedi, de 8h à 18h. Fermé le dimanche.</p>
        </div>
        <ol class="agenda__days" data-agenda-days></ol>
      </section>
      <div class="news" data-news${list.length ? "" : " hidden"}>
        <div class="news__stem" data-news-stem aria-hidden="true">${chaume}</div>${list.map((c) => avis(c, list, r)).join("")}
      </div>
      <div class="news__empty" data-news-empty${list.length ? " hidden" : ""}>
        <h2>Aucune fermeture annoncée.</h2>
        <p>La boutique suit ses horaires habituels. Pour un jour férié, un appel au <a href="tel:${SITE.tel}">${SITE.telLabel}</a> vous évite de vous déplacer pour rien.</p>
      </div>
    </div>
${visit(r)}`
});
const annonces = annoncesPage(FERMETURES, false);
export const exemplePage = () => annoncesPage(exemple(), true);

/* --- Fiches produits ------------------------------------------------------ */
const productPages = PRODUCTS.map((p) => {
  const ray = rayonOf(p);
  const others = PRODUCTS.filter((o) => o.id !== p.id)
    .sort((a, b) => (b.rayon === p.rayon) - (a.rayon === p.rayon)).slice(0, 3);
  const jsonld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.long, image: SITE.url + "assets/images/products/" + p.img };
  if (p.price) jsonld.offers = { "@type": "Offer", price: p.price, priceCurrency: "MGA", url: `${SITE.url}produit/${p.id}.html` };
  return {
    file: `produit/${p.id}.html`,
    section: "produits.html",
    title: `${p.name} · Ilay Fody`,
    desc: `${p.long} À retrouver chez Ilay Fody, Androhibe, Antananarivo.`,
    image: "assets/images/products/" + p.img,
    jsonld,
    body: (r) => `
    <div class="container product">
      ${crumbs(r, [["Nos produits", "produits.html"], [ray.name, `produits.html?rayon=${p.rayon}`], [p.name]])}
      <div class="product__grid">
        <div class="product__media">
          <img src="${r}assets/images/products/${p.img}" alt="${p.alt}" width="${p.w}" height="${p.h}" style="object-position:${p.pos};view-transition-name:p-${p.id}" fetchpriority="high">
        </div>
        <div class="product__info">
          <h1>${p.name}</h1>
          <p class="lead">${p.long}</p>
          <div class="product__buy">
            <div class="product-card__pricing">${price(p)}<p class="product-card__subtotal" data-subtotal="${p.id}" hidden></p></div>
            ${qty(p, r, " qty--lg")}
          </div>
          <dl class="product__facts">
            ${[["Rayon", `<a href="${r}produits.html?rayon=${p.rayon}">${ray.name}</a>`], ...p.facts, ["Retrait", "Centre de Gaïa, Androhibe"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("\n            ")}
          </dl>
          <p class="product-note">${p.price ? "Prix indicatif, susceptible d'évoluer selon les arrivages. " : ""}La boutique confirme la disponibilité avant toute commande.</p>
        </div>
      </div>
    </div>
    <section class="section section--alt" aria-labelledby="related-title">
      <div class="container">
        <h2 class="h-section" id="related-title">À glisser aussi dans le panier</h2>
        <div class="section-body product-grid">${others.map((o) => card(o, r)).join("")}
        </div>
      </div>
    </section>`
  };
});

/* --- À propos -------------------------------------------------------------- */
const apropos = {
  file: "a-propos.html",
  title: "À propos · Ilay Fody",
  desc: "Ilay Fody, épicerie fine et primeur au Centre de Gaïa à Androhibe : une conviction, des producteurs, une équipe.",
  body: (r) => `${pageHero("Le bon produit mérite le bon endroit.", "C'est la conviction qui a fait naître Ilay Fody, épicerie fine et primeur à Androhibe.")}
    <section class="section" aria-labelledby="story-title">
      <div class="container story">
        <h2 class="h-section" id="story-title" data-reveal>Une seule adresse pour bien manger.</h2>
        <div class="prose">
          <p>Au cœur du Centre de Gaïa, nous réunissons les fruits et légumes de saison, la crèmerie, la boucherie, la boulangerie, les glaces artisanales et une épicerie fine choisie avec soin.</p>
          <p>Nous travaillons main dans la main avec des producteurs passionnés pour offrir le meilleur de la terre, dans le respect de l'homme et de la nature.</p>
          <p>Nous croyons qu'une alimentation saine est le fondement d'une vie épanouie. Alors chaque référence est goûtée avant d'entrer en rayon.</p>
        </div>
      </div>
    </section>
    <figure class="wide-photo">
      <div class="wide-photo__frame"><img src="${r}assets/images/hero-marche.webp" alt="Deux membres de l'équipe devant les étals de légumes, à côté de la vitrine crèmerie et de l'étagère de bocaux." width="1920" height="774" loading="lazy" decoding="async"></div>
      <figcaption class="container">La boutique d'Androhibe, un jour d'étals pleins.</figcaption>
    </figure>
    <section class="section" aria-labelledby="ways-title">
      <div class="container">
        <h2 class="h-section" id="ways-title" data-reveal>Notre façon de choisir</h2>
        <div class="section-body trio">
          <article><img src="${r}assets/images/products/tomate-cerise.jpg" alt="Tomates cerises" loading="lazy" decoding="async"><h3>La saison d'abord</h3><p>Des fruits et légumes récoltés à maturité, contrôlés et renouvelés souvent.</p></article>
          <article><img src="${r}assets/images/products/galet-d-itremo.jpg" alt="Galet d'Itremo sur une planche" loading="lazy" decoding="async"><h3>Des producteurs d'ici</h3><p>Priorité aux circuits courts et aux partenariats durables, avec une rémunération juste.</p></article>
          <article><img src="${r}assets/images/products/huile-d-olive-verte-extra-0-5-l.jpeg" alt="Huile d'olive Maison Zanatany" loading="lazy" decoding="async"><h3>Des étiquettes claires</h3><p>Origines tracées, compositions détaillées : vous savez ce que vous achetez.</p></article>
        </div>
      </div>
    </section>
${quote}${visit(r)}`
};

/* --- Engagements ----------------------------------------------------------- */
const engagements = {
  file: "engagements.html",
  title: "Nos engagements · Ilay Fody",
  desc: "Fraîcheur, agriculteurs malgaches, planète, transparence, qualité, bien-être : les six engagements d'Ilay Fody.",
  body: (r) => `${pageHero("Six promesses, tenues en rayon.", "Ce qui nous anime au quotidien : des convictions fortes et des engagements concrets.")}
    <section class="section" aria-label="Nos six engagements">
      <div class="container">
        <ol class="panes">${VALUES.map(([t, d], i) => `
          <li class="pane" id="promesse-${i + 1}" style="--i:${i}">
            <h2>${t}</h2>
            <p>${d}</p>
          </li>`).join("")}
        </ol>
      </div>
    </section>
    <section class="section section--alt" aria-labelledby="next-title">
      <div class="container next">
        <h2 class="h-section" id="next-title">Le plus simple, c'est de goûter.</h2>
        <a class="btn btn--primary btn--lg" href="${r}produits.html">Découvrir nos produits ${icon("arrow-right")}</a>
      </div>
    </section>`
};

/* --- Contact --------------------------------------------------------------- */
const contact = {
  file: "contact.html",
  title: "Contact · Ilay Fody",
  desc: "Adresse, téléphone, horaires et formulaire de contact d'Ilay Fody, Centre de Gaïa, Androhibe, Antananarivo.",
  body: (r) => `
    <section class="section contact-page" aria-labelledby="contact-title">
      <div class="container contact-page__grid">
        <div>
          <h1 id="contact-title">Venez goûter, ou <span style="white-space:nowrap">laissez-nous</span> un mot.</h1>
          <p class="open-status" data-open-status>Lundi au samedi, 8h à 18h</p>
          <ul class="contact-lines">
            <li><a href="tel:${SITE.tel}">${icon("phone")}<span><strong>${SITE.telLabel}</strong>Le plus rapide pour une commande</span></a></li>
            <li><a href="mailto:${SITE.mail}">${icon("mail")}<span><strong>${SITE.mail}</strong>Pour une question ou un arrivage</span></a></li>
            <li><a href="${SITE.map}" target="_blank" rel="noopener">${icon("map-pin")}<span><strong>Centre de Gaïa, Androhibe</strong>Antananarivo 101, ouvrir l'itinéraire</span></a></li>
          </ul>
          <table class="hours" data-hours>
            <caption>Horaires d'ouverture</caption>
            <tbody>
              ${["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((d, i) => `<tr data-day="${(i + 1) % 7}"><th scope="row">${d}</th><td>${i < 6 ? "8h – 18h" : "Fermé"}</td></tr>`).join("\n              ")}
            </tbody>
          </table>
        </div>
        <div class="contact-form">
          <h2 class="contact-form__title">Écrivez-nous</h2>
          <form class="form" data-form="contact" novalidate>
${field("contact-name", "Nom", `<input class="field__input" id="contact-name" name="name" type="text" autocomplete="name" required minlength="2" aria-describedby="contact-name-error">`, "Merci d'indiquer votre nom.")}
${field("contact-email", "E-mail", `<input class="field__input" id="contact-email" name="email" type="email" autocomplete="email" required aria-describedby="contact-email-error">`, "Merci d'indiquer un e-mail valide.")}
${field("contact-message", "Message", `<textarea class="field__textarea" id="contact-message" name="message" rows="6" required minlength="5" aria-describedby="contact-message-error"></textarea>`, "Merci d'écrire votre message.")}
            <button class="btn btn--primary btn--lg" type="submit">Préparer l'e-mail ${icon("send")}</button>
            <p class="form__note">Votre messagerie s'ouvre avec le message prêt à envoyer. Rien n'est enregistré sur ce site.</p>
            <p class="form__status" role="status" aria-live="polite"></p>
          </form>
        </div>
      </div>
    </section>`
};

/* --- Commande -------------------------------------------------------------- */
const fody = perchoir.replace(/<g class="pancarte"[\s\S]*?<\/g>/, "");
const commande = {
  file: "commande.html",
  title: "Votre commande · Ilay Fody",
  desc: "Vérifiez votre panier et envoyez votre commande à la boutique Ilay Fody.",
  noindex: true,
  scripts: ["js/mes-commandes.js", "js/commande.js"],
  body: (r) => `
    <section class="order" aria-labelledby="order-title">
      <div class="container">
        <div class="cart-undo" data-cart-undo hidden><span></span><button type="button" data-undo>Annuler</button></div>
        <div class="order__empty" data-cart-empty>
          <div>
            <h1 data-order-title>Votre panier est vide.</h1>
            <p class="lead" data-order-empty>Les étals, eux, sont bien garnis.</p>
            <a class="btn btn--primary btn--lg" href="${r}produits.html">Choisir des produits ${icon("arrow-right")}</a>
            <p data-order-history hidden><a class="link-arrow" href="${r}mes-commandes.html">Voir mes commandes ${icon("arrow-right")}</a></p>
          </div>
          <div class="order__bird">${fody}</div>
        </div>
        <form class="order__grid" data-form="order" data-cart-filled hidden novalidate>
          <div class="order__steps">
            <h1 id="order-title">Votre commande</h1>
            <section class="step" aria-labelledby="step-cart">
              <h2 id="step-cart">Dans votre panier</h2>
              <div class="cart-list" data-cart-list></div>
              <div class="more" data-cart-more hidden></div>
            </section>
            <section class="step" aria-labelledby="step-when">
              <h2 id="step-when">Où et quand ?</h2>
              <fieldset class="pick pick--mode">
                <legend class="sr-only">Comment récupérer la commande</legend>
                <label><input type="radio" name="mode" value="Retrait en boutique" checked><span class="pick__face">${icon("shopping-bag")}<strong>Je passe la prendre</strong><span>Centre de Gaïa, Androhibe</span></span></label>
                <label><input type="radio" name="mode" value="Livraison à confirmer"><span class="pick__face">${icon("map-pin")}<strong>Je me fais livrer</strong><span>Mardi ou vendredi, à confirmer</span></span></label>
              </fieldset>
              <div data-delivery hidden>
${field("order-place", "Quartier ou adresse", `<input class="field__input" id="order-place" name="place" type="text" autocomplete="street-address" minlength="3" aria-describedby="order-place-error">`, "Merci d'indiquer un quartier ou une adresse.")}
              </div>
              <fieldset class="pick">
                <legend class="field__label">Quel jour vous arrange ?</legend>
                <div class="pick__days" data-days></div>
              </fieldset>
              <fieldset class="pick" hidden>
                <legend class="field__label">À quel moment ?</legend>
                <div class="pick__row" data-moments></div>
              </fieldset>
            </section>
            <section class="step" aria-labelledby="step-who">
              <h2 id="step-who">À quel nom ?</h2>
              <div class="step__pair">
${field("order-name", "Nom", `<input class="field__input" id="order-name" name="name" type="text" autocomplete="name" required minlength="2" aria-describedby="order-name-error">`, "Merci d'indiquer votre nom.")}
${field("order-phone", "Téléphone", `<input class="field__input" id="order-phone" name="phone" type="tel" autocomplete="tel" required pattern="[+\\d][\\d \\u00a0.\\-]{7,}" aria-describedby="order-phone-error">`, "Merci d'indiquer un numéro où vous joindre.")}
              </div>
${field("order-note", "Un mot pour la boutique", `<textarea class="field__textarea" id="order-note" name="note" rows="2" placeholder="Bananes bien mûres, fromage en deux morceaux…"></textarea>`, "", false)}
              <label class="keep" data-keep><input type="checkbox" name="keep" checked><span>Garder cette commande dans <a href="${r}mes-commandes.html">Mes commandes</a>, sur cet appareil</span></label>
            </section>
          </div>
          <aside class="ticket" data-ticket aria-labelledby="ticket-title">
            <div class="ticket__paper">
              <canvas class="ticket__glass" data-glass="band" aria-hidden="true"></canvas>
              <div class="ticket__head">
                <h2 id="ticket-title">Bon de commande</h2>
                <span class="ticket__stamp" aria-hidden="true"><img src="${r}assets/images/logo-ilay-fody.png" alt="" width="330" height="330"></span>
              </div>
              <ul class="ticket__lines" data-ticket-lines></ul>
              <p class="ticket__total"><span>Total estimé</span><strong data-cart-total>0 Ar</strong></p>
              <dl class="ticket__facts">
                <div><dt data-ticket-mode>Retrait en boutique</dt><dd data-ticket-when>Dès que possible</dd></div>
                <div data-ticket-place-row hidden><dt>À livrer à</dt><dd data-ticket-place></dd></div>
                <div><dt>Au nom de</dt><dd><span data-ticket-name></span><br><span data-ticket-phone></span></dd></div>
                <div data-ticket-note-row hidden><dt>Un mot</dt><dd data-ticket-note></dd></div>
              </dl>
              <p class="form__status" role="status" aria-live="polite"></p>
              <button class="btn btn--primary btn--lg" type="submit" data-order-send>Envoyer par e-mail ${icon("send")}</button>
              <button class="btn btn--outline" type="button" data-order-done hidden>C'est envoyé, vider le panier</button>
              <p class="ticket__other"><button type="button" data-order-copy>Copier le bon</button><a href="tel:${SITE.tel}">Appeler la boutique</a></p>
              <p class="ticket__note">Aucun paiement en ligne. Prix indicatifs : la boutique confirme la disponibilité et le montant final.</p>
            </div>
          </aside>
        </form>
      </div>
    </section>`
};

/* Connexion et onglets, communs à « Mon compte » et « Mes commandes ». */
const connect = (title, lead) => `        <div class="order__empty orders__out" data-orders-out>
          <div>
            <h1 data-orders-title tabindex="-1">${title}</h1>
            <p class="lead">${lead}</p>
            <form class="form" data-form="client" novalidate>
${field("client-name", "Nom", `<input class="field__input" id="client-name" name="name" type="text" autocomplete="name" required minlength="2" aria-describedby="client-name-error">`, "Merci d'indiquer votre nom.")}
${field("client-phone", "Téléphone", `<input class="field__input" id="client-phone" name="phone" type="tel" autocomplete="tel" required pattern="[+\\d][\\d \\u00a0.\\-]{7,}" aria-describedby="client-phone-error">`, "Merci d'indiquer un numéro où vous joindre.")}
              <p class="form__status" role="status" aria-live="polite"></p>
              <button class="btn btn--primary btn--lg" type="submit">Se connecter</button>
              <p class="form__note">Vos informations sont gardées dans ce navigateur, sans mot de passe. Vous ne les verrez pas depuis un autre appareil.</p>
            </form>
          </div>
          <div class="order__bird">${fody}</div>
        </div>`;
const accountTabs = (file) => `<nav class="account-tabs" aria-label="Espace client">${[["mon-compte.html", "Mon compte"], ["mes-commandes.html", "Mes commandes"]].map(([h, l]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;

const mesCommandes = {
  file: "mes-commandes.html", section: "mon-compte.html",
  title: "Mes commandes · Ilay Fody",
  desc: "Retrouvez vos commandes passées à la boutique Ilay Fody et recommandez en un geste.",
  noindex: true,
  scripts: ["js/mes-commandes.js"],
  body: (r) => `
    <section class="order orders" data-orders>
      <div class="container">
${connect("Mes commandes", "Connectez-vous avec le nom et le téléphone de votre commande.")}
        <div data-orders-in hidden>
          ${accountTabs("mes-commandes.html")}
          <div class="orders__head">
            <div>
              <h1 data-orders-hello tabindex="-1">Bonjour.</h1>
              <p data-orders-with>Commandes passées avec le <strong data-orders-phone></strong></p>
            </div>
            <button class="btn btn--outline" type="button" data-orders-leave>Se déconnecter</button>
          </div>
          <div class="orders__none" data-orders-none hidden>
            <h2>Aucune commande à ce numéro sur cet appareil.</h2>
            <p>Votre prochaine commande apparaîtra ici dès que son e-mail sera prêt.</p>
            <a class="btn btn--primary btn--lg" href="${r}produits.html">Choisir des produits ${icon("arrow-right")}</a>
          </div>
          <ul class="orders__list" data-orders-list></ul>
          <p class="orders__info" data-orders-info hidden>La boutique confirme chaque commande directement avec vous : cette page ne suit pas sa préparation. Une question ? <a href="tel:${SITE.tel}">${SITE.telLabel}</a></p>
        </div>
      </div>
    </section>`
};

const monCompte = {
  file: "mon-compte.html",
  title: "Mon compte · Ilay Fody",
  desc: "Vos coordonnées, votre dernière commande et vos produits habituels chez Ilay Fody.",
  noindex: true,
  scripts: ["js/mes-commandes.js", "js/mon-compte.js"],
  body: (r) => `
    <section class="order orders account" data-account>
      <div class="container">
${connect("Mon compte", "Connectez-vous avec votre nom et votre téléphone.")}
        <div data-orders-in hidden>
          ${accountTabs("mon-compte.html")}
          <div class="account__hero">
            <div>
              <h1 data-account-hello tabindex="-1">Bonjour.</h1>
              <h2>Votre vitrail</h2>
              <p>Chaque produit commandé pose un verre à la couleur de son rayon. Le dessin est tracé à partir de votre numéro.</p>
              <p class="account__count" data-account-count></p>
              <ul class="account__legend">
                ${OPS_RAYONS.filter((x) => RAYONS.some((y) => y.id === x.id)).map((x) => `<li data-rayon="${x.id}" data-color="${x.color}"><i style="background:${x.color}"></i>${RAYONS.find((y) => y.id === x.id).name}</li>`).join("\n                ")}
              </ul>
            </div>
            <canvas class="account__rosace" data-rosace role="img" aria-label="Votre vitrail"></canvas>
          </div>
          <section class="account__usual" aria-labelledby="usual-title" hidden>
            <h2 id="usual-title">Vos habitudes</h2>
            <ul class="more__list" data-account-usual></ul>
          </section>
          <div class="order__grid account__grid">
            <section aria-labelledby="profile-title">
              <h2 id="profile-title">Vos coordonnées</h2>
              <p class="account__hint">Elles remplissent d'avance votre prochaine commande.</p>
              <form data-form="profile" novalidate>
                <div class="step__pair">
${field("profile-name", "Nom", `<input class="field__input" id="profile-name" name="name" type="text" autocomplete="name" required minlength="2" aria-describedby="profile-name-error">`, "Merci d'indiquer votre nom.")}
${field("profile-phone", "Téléphone", `<input class="field__input" id="profile-phone" name="phone" type="tel" autocomplete="tel" required pattern="[+\\d][\\d \\u00a0.\\-]{7,}" aria-describedby="profile-phone-error">`, "Merci d'indiquer un numéro où vous joindre.")}
                </div>
${field("profile-place", "Adresse de livraison", `<input class="field__input" id="profile-place" name="place" type="text" autocomplete="street-address" placeholder="Quartier, rue, repère">`, "", false)}
                <fieldset class="pick pick--mode account__mode">
                  <legend class="field__label">D'habitude</legend>
                  <label><input type="radio" name="mode" value="Retrait en boutique" checked><span class="pick__face">${icon("shopping-bag")}<strong>Je passe la prendre</strong><span>Centre de Gaïa, Androhibe</span></span></label>
                  <label><input type="radio" name="mode" value="Livraison à confirmer"><span class="pick__face">${icon("map-pin")}<strong>Je me fais livrer</strong><span>Mardi ou vendredi, à confirmer</span></span></label>
                </fieldset>
                <p class="form__status" role="status" aria-live="polite"></p>
                <button class="btn btn--primary btn--lg" type="submit">Enregistrer</button>
              </form>
            </section>
            <aside class="account__last" aria-labelledby="last-title">
              <h2 id="last-title">Dernière commande</h2>
              <div data-account-last-block hidden>
                <div class="ticket"><div class="ticket__paper" data-account-last></div></div>
                <a class="link-arrow" href="${r}mes-commandes.html">Toutes mes commandes ${icon("arrow-right")}</a>
              </div>
              <div data-account-first hidden>
                <p class="account__hint">Rien encore. Les étals vous attendent.</p>
                <a class="btn btn--primary" href="${r}produits.html">Choisir des produits ${icon("arrow-right")}</a>
              </div>
            </aside>
          </div>
          <section class="account__data" aria-labelledby="data-title">
            <div>
              <h2 id="data-title">Vos données</h2>
              <p>Tout ce que vous voyez ici est gardé sur cet appareil, et nulle part ailleurs. <a href="${r}confidentialite.html">Confidentialité</a></p>
            </div>
            <div class="account__leave">
              <button class="btn btn--outline" type="button" data-orders-leave>Se déconnecter</button>
              <button class="account__erase" type="button" data-account-erase>Effacer mes données</button>
              <p data-account-sure hidden>Effacer vos coordonnées et vos commandes de cet appareil ?
                <button class="account__erase is-danger" type="button" data-account-yes>Oui, tout effacer</button>
                <button class="account__erase" type="button" data-account-no>Garder</button></p>
            </div>
          </section>
        </div>
      </div>
    </section>`
};

/* --- FAQ, légal, 404 -------------------------------------------------------- */
const faq = {
  file: "faq.html",
  title: "Questions fréquentes · Ilay Fody",
  desc: "Commande, prix, retrait, horaires : les réponses aux questions fréquentes sur Ilay Fody.",
  jsonld: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  body: (r) => `${pageHero("Questions fréquentes", "Commande, prix, retrait : l'essentiel avant de remplir votre panier.")}
    <section class="section" aria-label="Réponses">
      <div class="container faq">
        ${FAQ.map(([q, a], i) => `<details name="faq"${i ? "" : " open"}><summary>${q}${icon("chevron-down")}</summary><p>${a}</p></details>`).join("\n        ")}
        <p class="faq__more">Une autre question ? <a href="${r}contact.html">Écrivez-nous</a> ou appelez le <a href="tel:${SITE.tel}">${SITE.telLabel}</a>.</p>
      </div>
    </section>`
};

const legal = (file, title, desc, html) => ({
  file, title: `${title} · Ilay Fody`, desc,
  body: (r) => `
    <section class="section">
      <div class="container legal prose">
        <h1>${title}</h1>${html(r)}
      </div>
    </section>`
});

const mentions = legal("mentions-legales.html", "Mentions légales", "Mentions légales du site Ilay Fody.", (r) => `
        <h2>Éditeur</h2>
        <p>Ilay Fody, épicerie fine et primeur<br>Centre de Gaïa, Androhibe, Antananarivo 101, Madagascar<br>Téléphone : <a href="tel:${SITE.tel}">${SITE.telLabel}</a><br>E-mail : <a href="mailto:${SITE.mail}">${SITE.mail}</a></p>
        <p>Forme juridique : <mark>à compléter</mark><br>NIF et STAT : <mark>à compléter</mark><br>Responsable de la publication : <mark>à compléter</mark></p>
        <h2>Hébergement</h2>
        <p>Nom et adresse de l'hébergeur : <mark>à compléter</mark></p>
        <h2>Prix et commandes</h2>
        <p>Les prix sont indiqués en ariary, à titre indicatif. Ce site n'encaisse aucun paiement. Une commande n'est ferme qu'après confirmation par la boutique de la disponibilité et du montant.</p>
        <h2>Crédits</h2>
        <p>Photos : Ilay Fody et son catalogue. Polices Manrope et Inter, sous licence SIL Open Font. Icônes Lucide, sous licence ISC.</p>`);

const confidentialite = legal("confidentialite.html", "Confidentialité", "Quelles données le site Ilay Fody utilise, et lesquelles il n'utilise pas.", (r) => `
        <p class="lead">Ce site ne dépose pas de cookie, ne mesure pas votre visite et n'enregistre rien sur un serveur.</p>
        <h2>Votre panier</h2>
        <p>Les produits choisis et leurs quantités sont gardés dans votre navigateur, sur votre appareil, pour que vous les retrouviez à la prochaine visite. « Vider le panier » les efface.</p>
        <h2>Mon compte et mes commandes</h2>
        <p>Vos coordonnées, votre adresse de livraison et votre préférence de retrait restent dans votre navigateur. « Effacer mes données », dans Mon compte, les supprime avec vos commandes.</p>
        <p>Si vous laissez la case cochée au moment de commander, votre nom, votre téléphone et le détail de la commande sont gardés dans votre navigateur, sur votre appareil. « Retirer de la liste » efface une commande. « Se déconnecter » efface votre nom et votre numéro de la page, mais garde les commandes pour votre retour : sur un appareil partagé, retirez-les d'abord ou décochez la case.</p>
        <h2>Vos messages et commandes</h2>
        <p>Les formulaires préparent un e-mail dans votre propre messagerie. Votre nom, votre téléphone et votre message ne nous parviennent que si vous l'envoyez. Ils servent uniquement à vous répondre et à préparer votre commande.</p>
        <h2>Liens externes</h2>
        <p>Le lien d'itinéraire ouvre Google Maps, qui applique ses propres règles.</p>
        <h2>Vos demandes</h2>
        <p>Pour consulter, corriger ou faire effacer vos échanges avec nous, écrivez à <a href="mailto:${SITE.mail}">${SITE.mail}</a>.</p>`);

const notFound = {
  file: "404.html", root: "/", noindex: true,
  title: "Page introuvable · Ilay Fody",
  desc: "Cette page n'existe pas ou plus.",
  body: (r) => pageHero("Cette page s'est envolée.", "L'adresse a changé ou n'existe plus. Les étals, eux, sont toujours là.", `
          <div class="scene__actions">
            <a class="btn btn--accent btn--lg" href="${r}produits.html">Voir nos produits ${icon("arrow-right")}</a>
            <a class="btn btn--ghost-light btn--lg" href="${r}index.html">Retour à l'accueil</a>
          </div>`)
};

export const PAGES = [home, produits, annonces, ...productPages, apropos, engagements, contact, commande, monCompte, mesCommandes, faq, mentions, confidentialite, notFound];
