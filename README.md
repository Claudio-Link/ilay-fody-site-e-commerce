# Ilay Fody · Refonte digitale

Refonte complète de l'expérience web d'Ilay Fody, épicerie fine et primeur installée à Androhibe, Antananarivo (Madagascar).

**Livrable :** site vitrine haut de gamme, responsive et accessible, en HTML5 / CSS3 / JavaScript vanilla.

---

## 1. Analyse du site existant

Le site actuel (`https://ilay-fody.com/`) est une application React de type e-commerce. Les éléments suivants ont été relevés et conservés :

| Information | Contenu réel |
|---|---|
| Activité | Épicerie fine et primeur : fruits, légumes, produits frais, épicerie, boulangerie, boucherie, glaces artisanales, bien-être |
| Adresse | Androhibe, Centre de Gaïa, Antananarivo 101, Madagascar |
| Téléphone | +261 37 60 694 93 |
| E-mail | sandrine@ilay-fody.com |
| Horaires | Lundi – samedi : 8h00 – 18h00 · dimanche : fermé |
| Ligne de marque | « La terre nourrit, les gens unissent. » |
| Philosophie | « Un bon légume est un légume qui a pris son temps. » |
| Catalogue public | Fruits, légumes, crèmerie, fromages, boucherie, pain, épicerie salée et sucrée, boissons, glaces, santé, maison |

**Ce qui n'a pas été inventé :** témoignages clients, certifications, réseaux sociaux, histoire fondatrice, chiffres d'activité ou promesses de livraison. Ils ne sont pas présents sur le site existant ou ne sont pas vérifiés. Ils pourront être ajoutés lorsqu'une source officielle les confirmera.

**Conservé du site existant :** la ligne de marque, les valeurs (fraîcheur, soutien aux agriculteurs, planète, transparence, qualité, bien-être), les photos produits authentiques, l'adresse, les horaires et les coordonnées.

---

## 2. Brand strategy

### Positionnement

> Pour les familles urbaines d'Antananarivo qui veulent bien manger sans compromis, **Ilay Fody** est l'épicerie de proximité qui réunit le meilleur des produits malgaches : le frais du marché, l'exigence de la crèmerie et la curiosité de l'épicerie fine, sous un même toit.

### Personnalité (5 dimensions)

1. **Natural** – proche de la terre, sans posture.
2. **Fresh** – vivante, colorée, jamais figée.
3. **Trustworthy** – sérieuse, précise, transparente.
4. **Modern** – claire, actuelle, bien pensée.
5. **Friendly** – chaleureuse, accessible, humaine.

### Ton de voix

Simple et humain. Professionnel sans être froid. Chaleureux, positif, authentique, orienté client. Des phrases courtes, des mots concrets, jamais de superlatifs vides.

### Messagerie

- **Tagline principale :** « La terre nourrit, les gens unissent. »
- **Proposition de valeur :** « Fruits, légumes et épicerie fine de Madagascar, sélectionnés un par un à Androhibe. »
- **Bienvenue :** « Bienvenue chez Ilay Fody. Ici, chaque produit a une origine, une histoire et un goût qu'on assume. »
- **Titres de sections :** « Nos rayons » · « La sélection du moment » · « Pourquoi Ilay Fody » · « Notre histoire » · « Nos engagements » · « Contact & commandes ».
- **CTA :** « Découvrir nos produits » · « Commander » · « Explorer la sélection » · « Envoyer le message » · « Retour en haut ».
- **Storytelling :** la marque naît d'une conviction simple : le bon produit mérite le bon endroit. Une épicerie de quartier, exigeante comme une maison de produits, où le frais, le local et la transparence ne se négocient pas.

---

## 3. Direction artistique

**Organic Modernism × Minimalist Editorial × Premium Grocery × Contemporary Food Photography.**

- Grands titres sans-serif très affirmés, corps de texte Inter.
- Palette crème, sauge et vert profond ; l'orange sert d'accent (titre du hero, CTA, point fraîcheur, progression, tags).
- Photographie pleine largeur voilée de vert profond ; la team et les étals restent lisibles à droite, le texte s'appuie sur la zone sombre à gauche.
- Composition éditoriale : larges respirations, grilles asymétriques, arceaux et cercles organiques.
- Détails de marque : pastille « Épicerie fine & primeur », carte flottante « À l'étal aujourd'hui », tampon du logo, soulignés animés.

### Système de couleurs

| Rôle | Token | Valeur |
|---|---|---|
| Primary | `--color-primary` | `#174D32` |
| Secondary | `--color-secondary` | `#3D8052` |
| Accent | `--color-orange` | `#EFA34A` |
| Background | `--color-cream` | `#FAF8F1` |
| Surface | `--color-surface` | `#FFFFFF` |
| Background alternatif | `--color-surface-alt` | `#F1F4EC` |
| Texte | `--color-text` | `#252B25` |
| Texte secondaire | `--color-text-subtle` | `#5F675D` |
| Texte discret (grands textes) | `--color-text-muted` | `#727970` |
| Bordure | `--color-border` | `#E2E7DC` |
| Focus | `--color-focus` | `#EFA34A` |
| Succès | `--color-success` | `#3D8052` |
| Erreur | `--color-error` | `#B4443A` |

Contrastes clés vérifiés : texte principal sur crème **13,6:1**, blanc sur vert primaire **9,8:1**, texte discret sur crème **5,5:1**. `#727970` est réservé aux grands textes (4,2:1 sur crème). L'orange n'est jamais utilisé avec du texte blanc (2,1:1).

### Typographie

| Usage | Police | Style |
|---|---|---|
| Display / H1 | Manrope | 800, tracking -0.035em |
| H2 éditorial | Manrope | 800, tracking -0.03em |
| H3 / H4 | Manrope | 700 |
| Corps | Inter | 400 – 600 |
| Boutons / labels | Manrope | 700 – 800 |

Toutes les tailles sont fluides via `clamp()`. Les deux familles sont auto-hébergées en WOFF2 (latin + latin-ext), sous licence SIL OFL.

### Logo & assets

Le logo officiel Ilay Fody est conservé tel quel (aucune déformation, aucun recolor). Il est décliné en : marque du header, signature d'introduction, favicon et icône Apple. Les icônes sont issues de **Lucide** (ISC), inlinées dans un sprite SVG pour hériter de `currentColor`.

---

## 4. UX & architecture

### Principes

Clarté avant complexité · hiérarchie visuelle · cohérence · accessibilité · charge cognitive minimale · mobile-first · orientation conversion.

### Parcours

1. **Découvrir** – hero : activité, lieu, preuve humaine (photo de la boutique).
2. **Comprendre** – introduction de marque + rayons.
3. **Explorer** – catégories puis sélection de produits avec prix et unité.
4. **Se rassurer** – avantages, histoire, six engagements réels.
5. **Agir** – commander ou contacter : téléphone, e-mail, adresse, formulaire.

### Pages

| Page | Rôle |
|---|---|
| `index.html` | Scène d'accueil, rayons, sélection, promesses, visite |
| `produits.html` | Catalogue par chapitres : sommaire des rayons qui suit la lecture, recherche et tri (dans l'URL) |
| `produit/*.html` | Une fiche par produit |
| `annonces.html` | Fermetures : pancarte ouvert / fermé, calendrier, avis avec date de réouverture |
| `a-propos.html`, `engagements.html` | La maison et ses six promesses |
| `contact.html` | Coordonnées, horaires du jour, formulaire |
| `commande.html` | Panier, retrait ou livraison, jour souhaité, bon de commande envoyé par e-mail |
| `mon-compte.html` | Vitrail du client, coordonnées, dernière commande, habitudes (gardés dans son navigateur) |
| `mes-commandes.html` | Commandes du client, gardées dans son navigateur (nom et téléphone, sans mot de passe) |
| `faq.html`, `mentions-legales.html`, `confidentialite.html`, `404.html` | Aide et informations |

### Panier et commande

- Bouton « Ajouter » qui devient un stepper `−  1  +`, avec sous-total en direct ; pas de 0,5 kg au poids, 1 à la pièce.
- Panier commun à toutes les pages (`localStorage`), tiroir accessible depuis le header.
- La page Commande compose un e-mail pré-rempli ou copie le récapitulatif. Aucun backend, aucun paiement.
- Un produit sans prix connu (`price: null`) affiche « Demander le prix » et pré-remplit le formulaire de contact.

---

### Caisse et gestion (usage interne)

| Page | Rôle |
|---|---|
| `caisse.html` | Étal, pesée, client obligatoire, trois modes de remise (achat magasin, à récupérer, à livrer), règlement simple, mixte ou différé, crédit client, consignes, tickets en attente, suivi et Z, ticket 80 mm, clôture |
| `gestion.html` | Journée, commandes du site, produits, stock et consignes, ventes et clôtures, clients (dette, crédit), fermetures, export CSV, sauvegarde |

- **Le vitrail du jour** : chaque vente pose un morceau de verre, de gauche à droite, à la couleur de son rayon dominant. Chaque date a son propre dessin.
- **Données** : tout est dans le `localStorage` du navigateur (`js/ops/store.js`), sans serveur. Caisse et gestion ne partagent donc leurs données que sur **le même appareil, le même navigateur et la même adresse**. Exporter une sauvegarde chaque soir (Réglages).
- **Connexion actuellement libre** : dans `js/ops/access.js`, `OPEN = true` laisse « Se connecter » ouvrir la gestion sans rien vérifier. Passer à `false` avant toute mise en ligne pour exiger le mot de passe.
- **Accès à la gestion, avec `OPEN = false`** : identifiant et mot de passe créés à la première visite, code de secours, attente après cinq essais ratés, fermeture après 15 minutes sans activité ou au passage en caisse. Le compte vit dans le navigateur et n'est pas dans la sauvegarde. **Ce n'est pas une sécurité de serveur** : les données restent lisibles par qui sait ouvrir les outils du navigateur. En ligne, protéger aussi les deux pages chez l'hébergeur. Demande `https` ou `localhost`.
- **Commandes du site** : elles arrivent par e-mail ; coller l'e-mail dans Gestion > Commandes crée la fiche. Le format lu est celui composé par `js/cart.js` : modifier les deux ensemble.
- **Fermetures** : saisies en gestion (Réglages), elles bloquent aussitôt la caisse. Pour le site public, exporter `fermetures.json`, le placer dans `src/`, puis relancer `node src/build.mjs`. Un bandeau apparaît alors sur tout le site une semaine avant. `node src/build.mjs --exemple` crée `annonces-exemple.html`, un aperçu fictif ignoré par git.
- **Prix** : un prix changé en gestion vaut aussitôt en caisse. Pour le site public, exporter `prix.json`, le placer dans `src/`, puis relancer `node src/build.mjs`.
- **Règles d'argent** (`js/ops/store.js`, d'après le cahier des charges du 28/12/2026) :
  - total = produits − remise + consignes + livraison ; la remise ne touche ni la consigne ni la livraison ;
  - le crédit client passe par la seule fonction `moveCredit`, jamais négatif, et la somme du journal égale le solde ;
  - une vente remise et non soldée est une dette ; une commande à préparer n'en est pas encore une ;
  - un retour de consigne est plafonné aux contenants achetés et non rendus, à leur valeur d'achat ;
  - livraison le mardi et le vendredi, à commander la veille avant 12h ; retrait tous les jours sauf dimanche ; fermetures à l'heure près. Tout est calculé à l'heure d'Antananarivo (UTC+3).
- **Pas encore relié au backend Django** : ni API, ni impression iPad, ni stock ou clients partagés. Les codes (`IN_STORE`, `CASH`, `MVOLA`…) sont ceux du contrat d'API.
- **Fody de la connexion** : dessin dans `src/oiseau.mjs`, comportement dans `js/ops/oiseau.js`, ailes articulées dans `js/ops/aile.js`, mouvements dans `css/gestion.css`. Il suit la saisie, se cache les yeux devant le mot de passe, et reste immobile si l'appareil demande moins d'animations.
- **Mode exemple** : un mois de ventes fictives, stocké à part (Réglages).

---

## 5. Design system

- **Container :** 1280 px max, gouttières fluides.
- **Grille :** 12 colonnes desktop.
- **Espacement :** échelle 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 80 / 96.
- **Rayons :** 4 → 32 px, pilule, arceau éditorial.
- **Ombres :** très douces, jamais dramatiques.
- **Vitrail :** motif tiré du logo, dessiné en canvas (`js/glass.js`) pour l'accueil, les en-têtes de page, la citation et le footer. Couleurs `--glass-*`.
- **Composants :** header, menu mobile, scène d'accueil, panneaux de rayons, cartes et fiches produits, stepper, tiroir panier, formulaires, plaques d'engagements, footer.
- **Boutons :** `primary` (vert), `secondary` (clair), `outline` (bordure verte), `accent` (orange, texte foncé), `ghost`. États default / hover / active / focus-visible / disabled.

---

## 6. Motion design

- Accueil : le vitrail s'ouvre sur la boutique, puis la caméra parcourt les étals, la vitrine et les bocaux au scroll.
- La photo d'un produit glisse de la carte vers sa fiche (View Transitions, là où le navigateur les prend en charge).
- Manifeste qui s'éclaire mot à mot, engagements qui s'empilent comme des plaques de verre.
- **`prefers-reduced-motion` respecté** : la scène devient une image fixe suivie de ses trois étapes.

---

## 7. Responsive

Mobile-first, vérifié à **320, 375, 390, 768, 1024, 1280 et 1440 px**.

- Téléphone : menu plein écran, photo au-dessus du texte, deux produits par ligne, rayons à faire défiler.
- Desktop : navigation complète, trois produits par ligne.

---

## 8. Accessibilité & performance

- HTML5 sémantique, un seul `h1`, sections labellisées.
- Skip link, focus visible, navigation clavier, piège de focus et fermeture Échap dans le menu mobile.
- Alt text pertinents, icônes décoratives `aria-hidden`, marquee décoratif masqué aux lecteurs d'écran.
- Formulaire : labels explicites, `aria-invalid`, messages d'erreur associés, région `aria-live`, validation au clavier.
- Contrastes AA, respect de `prefers-reduced-motion`.
- Images `loading="lazy"` + `decoding="async"` (hors hero), dimensions intrinsèques, preload du hero et des polices critiques.
- Polices auto-hébergées, CSS modulaire, JS sans dépendance.
- SEO : title, description, canonical, Open Graph, Twitter Card, données structurées `GroceryStore` (adresse, téléphone, horaires réels).

---

## 9. Structure du projet

```
ilay-fody/
├── src/                   # SOURCE des pages
│   ├── data.mjs           # coordonnées, rayons, produits, prix, FAQ
│   ├── layout.mjs         # head, header, footer, tiroir panier
│   ├── pages.mjs          # contenu de chaque page
│   ├── ops.mjs            # ossature de la caisse et de la gestion
│   ├── icons.svg          # icônes Lucide
│   └── build.mjs          # génère les fichiers HTML
├── *.html, produit/*.html # pages GÉNÉRÉES, à ne pas modifier à la main
├── css/                   # style.css importe les autres ; pages.css = compositions
├── js/                    # catalog.js est généré ; ops/ = caisse et gestion
└── assets/
```

Pour changer un prix, un produit ou un texte : modifier `src/`, puis `node src/build.mjs` (Node 18+, aucune dépendance).

---

## 10. Lancer le site

Les pages générées sont versionnées : le site se publie tel quel, sans build côté serveur.

```bash
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000/`. La page `404.html` suppose un site publié à la racine du domaine.

> Le JavaScript est classique (non module), donc l'ouverture directe de `index.html` fonctionne aussi. Un serveur local reste recommandé.

---

## 11. Notes & crédits

- **Photos :** issues du site et du catalogue publics d'Ilay Fody.
- **Données produits & prix :** catalogue public d'Ilay Fody, relevé en décembre 2026. Prix indicatifs, susceptibles d'évoluer selon les arrivages.
- **Polices :** Manrope et Inter, SIL Open Font License.
- **Icônes :** [Lucide](https://lucide.dev), licence ISC.
- **Formulaire :** aucun backend ; il compose un e-mail vers `sandrine@ilay-fody.com`. Le panier et le paiement en ligne existants pourront être branchés sur cette base sans modifier l'identité visuelle.
# ilay-fody-site-e-commerce
