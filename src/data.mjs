/* Source unique : coordonnées, rayons et produits.
   Modifier ici puis lancer `node src/build.mjs`.
   Si src/prix.json existe (exporté depuis gestion.html), ses prix remplacent ceux d'ici. */
import { existsSync, readFileSync } from "node:fs";

export const SITE = {
  url: "https://ilay-fody.com/",
  tel: "+261376069493",
  telLabel: "+261&nbsp;37&nbsp;60&nbsp;694&nbsp;93",
  mail: "sandrine@ilay-fody.com",
  map: "https://www.google.com/maps/search/?api=1&amp;query=Androhibe%20Centre%20de%20Gaia%20Antananarivo"
};

export const RAYONS = [
  { id: "fruits-legumes", name: "Fruits &amp; légumes", note: "Frais et de saison", img: "bananes.jpeg", alt: "Grappes de bananes sur un étal en bois" },
  { id: "cremerie", name: "Crèmerie", note: "Fromages, lait, œufs", img: "brin-ile-rouge.jpg", alt: "Fromage affiné à croûte orangée" },
  { id: "epicerie-fine", name: "Épicerie fine", note: "Miel, café, huile, confitures", img: "miel-de-mokarana-1l.webp", alt: "Bouteille de miel de Mokarana" },
  { id: "boulangerie", name: "Boulangerie", note: "Pains et pâtisseries", img: "pain-campagne-boule-de-500g-600g-env.jpg", alt: "Boule de pain de campagne" },
  { id: "glaces", name: "Glaces &amp; boissons", note: "Glaces artisanales", img: "gelato-coco-350ml-de-lamia.jpeg", alt: "Pot de gelato coco La Mia" }
];

/* price: null → le prix n'est pas connu du site, la fiche invite à le demander.
   pos : cadrage de la photo (object-position). */
export const PRODUCTS = [
  {
    id: "tomate-cerise", name: "Tomate cerise", rayon: "fruits-legumes", type: "Légumes",
    price: 30000, unit: "kg", step: 0.5, img: "tomate-cerise.jpg", w: 750, h: 499, pos: "50% 50%",
    alt: "Tomates cerises fraîches", desc: "Petites, sucrées, croquantes.",
    long: "Petites, sucrées, croquantes : à croquer telles quelles, en salade ou juste saisies à la poêle.",
    facts: [["Vendu", "au poids, par 500 g"]]
  },
  {
    id: "bananes", name: "Bananes", rayon: "fruits-legumes", type: "Fruits",
    price: 11000, unit: "kg", step: 0.5, img: "bananes.jpeg", w: 960, h: 1074, pos: "50% 50%",
    alt: "Grappes de bananes fraîches", desc: "Le fruit du quotidien, à point.",
    long: "Le fruit du quotidien, à point. Quelques taches brunes sur la peau ? C'est là qu'elles sont le plus sucrées.",
    facts: [["Vendu", "au poids, par 500 g"]]
  },
  {
    id: "galet-itremo", name: "Galet d'Itremo", rayon: "cremerie", type: "Fromages",
    price: 140000, unit: "kg", step: 0.5, img: "galet-d-itremo.jpg", w: 1425, h: 1900, pos: "50% 55%",
    alt: "Fromage Galet d'Itremo entamé sur une planche", desc: "Affiné avec soin, vendu au poids.",
    long: "Un fromage affiné avec soin, vendu au poids. Sortez-le un peu avant le repas pour qu'il s'exprime.",
    facts: [["Vendu", "au poids, par 500 g"]]
  },
  {
    id: "brin-ile-rouge", name: "Brin Île Rouge", rayon: "cremerie", type: "Fromages",
    price: null, img: "brin-ile-rouge.jpg", w: 1500, h: 1365, pos: "50% 45%",
    alt: "Fromage Brin Île Rouge à croûte orangée", desc: "Croûte orangée, pâte claire.",
    long: "Un fromage à la croûte orangée et à la pâte claire, à retrouver à la vitrine crèmerie.",
    facts: []
  },
  {
    id: "cafe-blend", name: "Café blend 250 g", rayon: "epicerie-fine", type: "Café et cacao",
    price: 19000, unit: "pièce", step: 1, img: "cafe-blend-250g-mcc-moulu.jpeg", w: 1024, h: 1024, pos: "50% 50%",
    alt: "Paquet de café blend moulu 250 g Madagascar Coffee Company", desc: "Madagascar Coffee Company, moulu.",
    long: "Un café de Madagascar déjà moulu, signé Madagascar Coffee Company.",
    facts: [["Marque", "Madagascar Coffee Company"], ["Format", "250 g, moulu"], ["Région", "Madagascar"]]
  },
  {
    id: "confiture-fraise", name: "Confiture de fraise 220 g", rayon: "epicerie-fine", type: "Épicerie sucrée",
    price: 17300, unit: "pièce", step: 1, img: "confiture-de-fraise-220g.jpeg", w: 1600, h: 757, pos: "42% 50%",
    alt: "Pots de confiture de fraise 220 g", desc: "Cuite au chaudron.",
    long: "Une confiture de fraise cuite au chaudron, pour les tartines comme pour les yaourts.",
    facts: [["Format", "pot de 220 g"]]
  },
  {
    id: "miel-mokarana", name: "Miel de Mokarana 1 L", rayon: "epicerie-fine", type: "Épicerie sucrée",
    price: null, img: "miel-de-mokarana-1l.webp", w: 765, h: 1024, pos: "50% 45%",
    alt: "Bouteille d'un litre de miel de Mokarana", desc: "Un litre, couleur ambre.",
    long: "Un miel couleur ambre en grand format, pour toute la famille.",
    facts: [["Format", "bouteille de 1 L"]]
  },
  {
    id: "huile-olive", name: "Huile d'olive vierge 0,5 L", rayon: "epicerie-fine", type: "Épicerie salée",
    price: null, img: "huile-d-olive-verte-extra-0-5-l.jpeg", w: 768, h: 964, pos: "50% 60%",
    alt: "Bouteille d'huile d'olive vierge Maison Zanatany", desc: "Maison Zanatany.",
    long: "L'huile d'olive de la Maison Zanatany, à garder pour les crudités, le pain et les finitions.",
    facts: [["Marque", "Maison Zanatany"], ["Format", "bouteille de 0,5 L"]]
  },
  {
    id: "pain-campagne", name: "Pain de campagne", rayon: "boulangerie", type: "Pains",
    price: null, img: "pain-campagne-boule-de-500g-600g-env.jpg", w: 459, h: 542, pos: "50% 50%",
    alt: "Boule de pain de campagne farinée", desc: "La boule, 500 à 600 g environ.",
    long: "Une boule à la croûte épaisse et farinée, qui se tranche au fil des repas.",
    facts: [["Poids", "500 à 600 g environ"]]
  },
  {
    id: "gelato-coco", name: "Gelato coco 350 ml", rayon: "glaces", type: "Glaces et sorbets",
    price: 30000, unit: "pièce", step: 1, img: "gelato-coco-350ml-de-lamia.jpeg", w: 1024, h: 768, pos: "50% 50%",
    alt: "Pot de gelato coco La Mia 350 ml", desc: "La Mia, texture crémeuse.",
    long: "Un gelato artisanal à la coco signé La Mia, à la texture crémeuse.",
    facts: [["Marque", "La Mia"], ["Format", "pot de 350 ml"]]
  }
];

const priceFile = new URL("./prix.json", import.meta.url);
if (existsSync(priceFile)) {
  const prices = JSON.parse(readFileSync(priceFile, "utf8"));
  for (const p of PRODUCTS) {
    const next = prices[p.id];
    if (!next) continue;
    if (!(Number.isFinite(next.price) && next.price > 0) || !["kg", "pièce"].includes(next.unit)) {
      throw new Error(`src/prix.json : prix ou unité invalide pour « ${p.id} »`);
    }
    Object.assign(p, { price: next.price, unit: next.unit, step: next.unit === "kg" ? 0.5 : 1 });
    p.facts = p.facts.filter(([k]) => k !== "Vendu");
    if (next.unit === "kg") p.facts.unshift(["Vendu", "au poids, par 500 g"]);
  }
}

export const VALUES = [
  ["La fraîcheur garantie", "Des contrôles stricts, une chaîne du froid irréprochable et des rotations rapides, pour des produits au maximum de leurs qualités."],
  ["Le soutien à nos agriculteurs", "Des liens de confiance et durables avec les producteurs malgaches, et une rémunération juste pour faire vivre nos terroirs."],
  ["Un geste pour notre planète", "Moins d'emballages superflus, priorité au vrac et aux contenants réutilisables, lutte contre le gaspillage alimentaire."],
  ["La transparence absolue", "Des étiquettes lisibles, des origines tracées et des compositions détaillées : vous savez ce que vous achetez et d'où ça vient."],
  ["L'exigence de la qualité", "Chaque référence est goûtée, testée et validée. Notre règle : ne vendre que ce que nous achèterions pour notre famille."],
  ["Le bien-être au quotidien", "Du frais à l'hygiène, la même rigueur pour votre corps et votre maison : moins d'ingrédients controversés, plus d'actifs naturels."]
];

export const FAQ = [
  ["Comment passer commande ?", "Ajoutez vos produits au panier, puis complétez la page Commande. Votre messagerie s'ouvre avec le récapitulatif déjà rédigé : il ne reste qu'à l'envoyer. Vous pouvez aussi copier le récapitulatif, ou simplement nous appeler."],
  ["Puis-je payer en ligne ?", "Non, ce site ne prend aucun paiement. La boutique confirme d'abord la disponibilité et le montant final, puis convient du règlement avec vous."],
  ["Les prix affichés sont-ils définitifs ?", "Ils sont indicatifs. Ils évoluent selon les arrivages, et les produits au poids sont pesés en magasin. Le montant final vous est confirmé avant la commande."],
  ["Pourquoi certains produits n'ont-ils pas de prix ?", "Leur prix n'est pas publié ici. Le bouton « Demander le prix » prépare un message à la boutique."],
  ["Livrez-vous ?", "Indiquez votre quartier dans la commande : la boutique vous dira si une livraison est possible. Le retrait se fait à Androhibe, au Centre de Gaïa."],
  ["Quels sont vos horaires ?", "Du lundi au samedi, de 8h à 18h. La boutique est fermée le dimanche. Pour un jour férié, appelez avant de vous déplacer."],
  ["Tous vos produits sont-ils sur le site ?", "Non, seulement une sélection. En magasin, vous trouverez aussi la boucherie et la charcuterie, la santé et le bien-être, la maison et l'entretien."]
];
