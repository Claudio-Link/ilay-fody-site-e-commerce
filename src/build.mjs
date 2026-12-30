/* Génère les pages HTML statiques, js/catalog.js et sitemap.xml.
   Usage : node src/build.mjs [--exemple]   (aucune dépendance) */
import { writeFileSync, mkdirSync } from "node:fs";
import { SITE, PRODUCTS } from "./data.mjs";
import { layout } from "./layout.mjs";
import { PAGES, exemplePage } from "./pages.mjs";
import { OPS_PAGES, OPS_RAYONS, opsLayout } from "./ops.mjs";

const out = (file) => new URL("../" + file, import.meta.url);
mkdirSync(out("produit/"), { recursive: true });

/* Espaces insécables avant : ; ? ! » et après «, dans le texte seulement. */
const typo = (html) =>
  html.replace(/>[^<]+/g, (t) => t.replace(/ ([:;?!»])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;"));

/* --exemple : ajoute annonces-exemple.html, avec des fermetures fictives (ignorée par git). */
for (const page of process.argv.includes("--exemple") ? [...PAGES, exemplePage()] : PAGES) {
  const body = page.body;
  writeFileSync(out(page.file), layout({ ...page, body: (r) => typo(body(r)) }));
}

const catalog = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, { name: p.name, rayon: p.rayon, price: p.price, unit: p.unit, step: p.step, image: "assets/images/products/" + p.img }])
);
writeFileSync(out("js/catalog.js"),
  `/* Généré par src/build.mjs depuis src/data.mjs : ne pas modifier. */
window.IlayFody = window.IlayFody || {};
window.IlayFody.catalog = ${JSON.stringify(catalog, null, 2)};
`);

/* Caisse et gestion : pages internes, hors sitemap. */
for (const page of OPS_PAGES) writeFileSync(out(page.file), typo(opsLayout(page)));
writeFileSync(out("js/ops/catalog.js"),
  `/* Généré par src/build.mjs : ne pas modifier. */
window.IlayFody = window.IlayFody || {};
window.IlayFody.opsCatalog = ${JSON.stringify({
    rayons: OPS_RAYONS,
    products: PRODUCTS.map((p) => ({ id: p.id, name: p.name, rayon: p.rayon, price: p.price, unit: p.unit ?? "pièce", step: p.step ?? 1, img: "assets/images/products/" + p.img, pos: p.pos }))
  }, null, 2)};
`);

writeFileSync(out("sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE.url}${p.file === "index.html" ? "" : p.file}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync(out("robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}sitemap.xml\n`);

console.log(`${PAGES.length + OPS_PAGES.length} pages générées.`);
