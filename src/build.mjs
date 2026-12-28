/* Génère les pages HTML statiques, js/catalog.js et sitemap.xml.
   Usage : node src/build.mjs   (aucune dépendance) */
import { writeFileSync, mkdirSync } from "node:fs";
import { SITE, PRODUCTS } from "./data.mjs";
import { layout } from "./layout.mjs";
import { PAGES } from "./pages.mjs";

const out = (file) => new URL("../" + file, import.meta.url);
mkdirSync(out("produit/"), { recursive: true });

/* Espaces insécables avant : ; ? ! » et après «, dans le texte seulement. */
const typo = (html) =>
  html.replace(/>[^<]+/g, (t) => t.replace(/ ([:;?!»])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;"));

for (const page of PAGES) {
  const body = page.body;
  writeFileSync(out(page.file), layout({ ...page, body: (r) => typo(body(r)) }));
}

const catalog = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, { name: p.name, price: p.price, unit: p.unit, step: p.step, image: "assets/images/products/" + p.img }])
);
writeFileSync(out("js/catalog.js"),
  `/* Généré par src/build.mjs depuis src/data.mjs : ne pas modifier. */
window.IlayFody = window.IlayFody || {};
window.IlayFody.catalog = ${JSON.stringify(catalog, null, 2)};
`);

writeFileSync(out("sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE.url}${p.file === "index.html" ? "" : p.file}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync(out("robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}sitemap.xml\n`);

console.log(`${PAGES.length} pages générées.`);
