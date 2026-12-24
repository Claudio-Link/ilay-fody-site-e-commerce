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

### Navigation

Header sticky avec état actif, ancre de la section courante (`aria-current="location"`), menu mobile plein écran accessible, CTA « Commander » toujours visible en desktop, footer structuré.

### Conversion

### Conversion & panier intelligent

Une seule action dominante par section. Les cartes produits affichent photo, catégorie, nom, description courte, prix réel, unité et un **sélecteur de quantité progressif** :

- État par défaut : bouton discret « + Ajouter » (faible charge cognitive).
- Après ajout : transformation en stepper `−  1  +` avec sous-total en direct sur la carte (`Soit 45 000 Ar`).
- **Pas adaptés à l'unité** : 0,5 kg pour les produits au poids, 1 pour les pièces ; quantités affichées en français (`1,5`).
- **Barre de panier flottante** dès le premier ajout : nombre de produits, total estimé, « Voir le panier » et « Commander ».
- **Tiroir panier accessible** : ajustement ou retrait par ligne, total, appel direct à la boutique, et « Envoyer la commande » qui compose un e-mail pré-rempli (produits, quantités, total, champs nom/téléphone/adresse). Aucun backend ni stockage serveur ; le panier est conservé localement dans le navigateur (`localStorage`).
- **CTA « Commander » intelligent** : si le panier contient des articles, le CTA du header / du hero / du menu ouvre le tiroir au lieu de renvoyer vers le formulaire de contact ; sinon il mène à la section Contact.
- Annonces `aria-live`, piège de focus, fermeture Échap, synchronisation entre onglets.

La section contact réunit les canaux officiels et un formulaire sans backend (composition d'un e-mail pré-rempli), clairement expliqué à l'utilisateur.

---

## 5. Design system

- **Container :** 1280 px max, gouttières fluides.
- **Grille :** 12 colonnes desktop.
- **Espacement :** échelle 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 80 / 96.
- **Rayons :** 4 → 32 px, pilule, arceau éditorial.
- **Ombres :** très douces, jamais dramatiques.
- **Composants :** header, navigation desktop/mobile, hero immersif plein écran (avec carte « À l'étal aujourd'hui »), marquee, introduction, cartes de catégories, cartes produits avec stepper, barre de panier flottante, tiroir panier, features, storytelling, valeurs, contact/conversion, formulaire, footer, bouton retour en haut.
- **Boutons :** `primary` (vert), `secondary` (clair), `outline` (bordure verte), `accent` (orange, texte foncé), `ghost`. États default / hover / active / focus-visible / disabled.

---

## 6. Motion design

Animations discrètes et utiles, entre 200 et 900 ms :

- Entrée du hero : dévoilement du voile photographique, respiration Ken Burns lente et apparition décalée de la carte produit.
- Révélation au scroll (`IntersectionObserver`) avec variante de masque pour les titres.
- Parallaxe légère sur les éléments décoratifs (desktop uniquement).
- Zoom d'image au survol, flèches de boutons, marquee infini, barre de progression de lecture.
- Menu mobile : glissement et apparition décalée des liens.
- **`prefers-reduced-motion` respecté** : toutes les animations sont neutralisées.

---

## 7. Responsive

Mobile-first, testé à **375, 390, 480, 640, 768, 1024, 1280, 1440 et 1920 px**.

- Mobile : menu hamburger, hero empilé, boutons pleine largeur, grille produits 1 → 2 colonnes.
- Tablette : grilles 2 colonnes, storytelling en deux colonnes.
- Desktop : navigation complète, hero en 12 colonnes, 3 colonnes produits, 4 colonnes features, 3 colonnes valeurs, contact en deux colonnes.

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
├── index.html
├── README.md
├── css/
│   ├── reset.css
│   ├── variables.css
│   ├── typography.css
│   ├── layout.css
│   ├── components.css
│   ├── responsive.css
│   └── style.css          # point d'entrée (imports)
├── js/
│   ├── navigation.js      # header, menu accessible, lien actif, progression
│   ├── animations.js      # reveal, parallaxe, reduced-motion
│   ├── interactions.js    # retour en haut, année, formulaire
│   ├── cart.js            # stepper, panier persistant, tiroir, commande e-mail
│   └── main.js            # bootstrap
└── assets/
    ├── fonts/             # Manrope + Inter (WOFF2)
    ├── icons/             # sprite Lucide
    └── images/            # photos produits, boutique, logo, favicon
```

---

## 10. Lancer le site

Aucun build n'est nécessaire.

```bash
cd ilay-fody
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000/`.

> Le JavaScript est classique (non module), donc l'ouverture directe de `index.html` fonctionne aussi. Un serveur local reste recommandé.

---

## 11. Notes & crédits

- **Photos :** issues du site et du catalogue publics d'Ilay Fody.
- **Données produits & prix :** catalogue public d'Ilay Fody, relevé en décembre 2026. Prix indicatifs, susceptibles d'évoluer selon les arrivages.
- **Polices :** Manrope et Inter, SIL Open Font License.
- **Icônes :** [Lucide](https://lucide.dev), licence ISC.
- **Formulaire :** aucun backend ; il compose un e-mail vers `sandrine@ilay-fody.com`. Le panier et le paiement en ligne existants pourront être branchés sur cette base sans modifier l'identité visuelle.
# ilay-fody-site-e-commerce
