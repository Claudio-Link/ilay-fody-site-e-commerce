# Caisse IlayFody — Cahier des charges fonctionnel & contrat d'intégration (refonte)

> Document remis à un collègue qui va **refaire la caisse sur Claude**.
> Il décrit **ce dont le client (l'épicerie) a besoin dans la caisse** et **ce que le code fait réellement aujourd'hui**, avec les règles d'argent vérifiées dans le backend Django.
>
> **État vérifié le 28/12/2026** :
> - front `refonte` = `58c1314` (nouveau POS `caisse-pos/`), correctifs `main` = `2699ea9` + `99d7fb5` (fermetures horodatées UTC+3, affichage horaires UTC+3, plus de preload mort) ;
> - back `refonte` = `7366b87` (inclut `main` `38a0e2b` : fermetures horodatées UTC+3, 163 tests Django) ;
> - option A retenue par le propriétaire : promouvoir `refonte` dans `main` puis durcir les flux d'argent.
>
> **Sources de vérité** : le code ci-dessous, `admin_ilayfody/ilayfody/orders/` (modèles, serializers, services), `admin_ilayfody/ilayfody/accounts/services/credit_ledger.py`, `admin_ilayfody/ilayfody/BusinessClosure/services.py`, `front_ilayfody/DESIGN.md` (tokens `--ilk-*`).
> **Ne pas faire confiance** aux vieilles docs (`DOCUMENTATION.md`, `api.md`, `cdc.md`, `palette_couleur.md`, `README.md`, ni à la section « Nuit Verte / corail » de `DESIGN.md` qui décrit l'ancien thème sombre). Le POS **clair** (`#559938`) est la source de vérité du design back-office/caisse.

---

## 0. Ce que le client a besoin dans la caisse

La caisse est un **outil de travail quotidien sur écran tactile** pour encaisser les ventes de l'épicerie. C'est une question d'argent : aucune valeur affichée ne doit diverger de ce qui est enregistré en base.

| # | Besoin métier | Pourquoi | Critère d'acceptation |
|---|---|---|---|
| 1 | **Vendre vite au comptoir** : choisir un produit, une quantité (entière ou au poids), encaisser, imprimer | L'essentiel du chiffre d'affaires se fait au comptoir | ≤ 4 gestes du catalogue au reçu ; pas de date ni de créneau pour un achat magasin ; commande créée `DELIVERED` |
| 2 | **Trois modes de remise distincts** : « Achat magasin », « À récupérer », « À livrer » | Les retraits et livraisons se préparent, l'achat comptoir est immédiat | `IN_STORE` → `DELIVERED` ; `TO_PICKUP` / `TO_DELIVER` → `PENDING` ; retraits = tous les jours sauf dimanche ; livraison = mardi/vendredi uniquement |
| 3 | **Client enregistré obligatoire pour encaisser** | Traçabilité, crédit, dette, retours de consigne | Blocage explicite si aucun client sélectionné ou si client « de session » (`local-*`) |
| 4 | **Paiement multiple (mixte)** : espèces, MVola, Orange Money, Airtel Money, chèque, virement, Autre, crédit client | Les clients paient souvent en parties (ex. espèces + MVola + solde créditeur) | Chaque ligne ajoutée est visible, modifiable/supprimable ; `payment_method` = `MIXED` si > 1 méthode ; solde restant calculé en direct |
| 5 | **Utiliser le solde créditeur** | Fidélité et retours de consigne crédités | Le crédit consommé débite `User.solde_crediteur` **une seule fois**, plafonné au disponible, avec mouvement journalisé |
| 6 | **Vendre des produits à consigne** (bouteilles / contenants) | Le prix affiché au comptoir inclut la consigne | `price_at_purchase = price_per_unit + deposit` ; le total[caisse] = total[backend] à l'Ar près |
| 7 | **Rendre des consignes** (retour multi-contenants) et choisir **Créditer le client** ou **Rembourser en caisse** | Les clients rapportent leurs bouteilles | Montant = Σ(deposit × quantité) ; crédité au solde OU remboursé physiquement ; **plafonné aux bouteilles réellement dues** |
| 8 | **Enregistrer une vente sans encaisser (paiement différé)** | Certaines commandes sont notées et réglées plus tard | Aucune ligne de paiement créée, `amount_paid = 0`, dette visible dans Suivi / Balance clients |
| 9 | **Dates bloquées + fermetures commerciales horodatées** | Ex. « fermé à partir de 14h » : le matin reste ouvert | Aucune date fermée sélectionnable ; vérification **horodatage en UTC+3**, côté front **et** côté back |
| 10 | **Frais de livraison semi-manuels** | Le coût dépend du quartier / du convoi du jour | Saisie libre (suggestions 0 / 3 000 / 5 000 / 8 000 Ar), réappliquée par `PATCH` après création car le back recalcule depuis `SiteSetting` |
| 11 | **Tickets en attente** | Client en caisse qui repart chercher un article ou change d'avis | Mise en attente persistée (`/api/held-tickets/`), reprise avec bonnes quantités et client, suppression avec confirmation |
| 12 | **Reçu imprimable + impression sur iPad (agent)** | Ticket client + impression thermique via l'app Flutter | Même générateur `generateInvoice()` que `Commandes` ; anti-double-clic ; `mark-printed()` horodate côté serveur |
| 13 | **Suivi des Commandes & Z de Caisse** | Faire le point en fin de journée sur le périmètre magasin | Périmètre `IN_STORE + TO_PICKUP` (livraisons exclues) ; encaissé, reste à encaisser, ventilation par moyen, ventes par catégorie, tickets imprimés/non imprimés |
| 14 | **Sécurité et robustesse** | Erreur d'argent = perte réelle | Aucun bouton factice ; erreurs explicites et persistantes (toast `error` ne disparaît pas seul) ; aucun calcul silencieux ; logs `INFO` conservés en prod |

---

## 1. Architecture & points d'entrée

- **Route** : `/caisse` dans `src/App.jsx:266`, protégée par `ProtectedRoute`, encapsulée dans `CaisseWithProvider` (`src/App.jsx:50`) qui monte `<CaisseProvider><CaissePOS /></CaisseProvider>`.
- **Contexte panier/tickets** : `src/context/CaisseContext.jsx` — `activeTicket` (panier + client en cours), `heldTickets`, `holdCurrentTicket`, `resumeHeldTicket`, `removeHeldTicket`, `createNewTicket`, `updateActiveTicketCart`, `updateActiveTicketClient`. Les tickets en attente sont **serveur** (`/api/held-tickets/`), filtrés par `created_by = request.user`.
- **Entrée réelle** : `src/main.jsx` → `src/App.jsx`. `src/ilayfody/App.jsx` et `src/ilayfody/index.jsx` sont des entrées mortes.
- **Ancienne caisse** : `src/components/Caisse/caisse.jsx` (~4 000 lignes, actif sur `main` historique) est **remplacée** sur `refonte` par `src/components/caisse-pos/`. Ne pas réutiliser l'ancienne sauf `DepositReturnDetailModal` encore importé ailleurs.
- **Appels API** : `src/services/apiService.js` (`getAuthenticatedData`, `postAuthenticatedData`, `patchAuthenticatedData`) → `src/services/axiosConfig.js` (access token **en mémoire uniquement**, refresh via cookie httpOnly `/accounts/token/refresh/`). Ne jamais stocker de token dans `localStorage`/`sessionStorage`.

### Fichiers de la nouvelle caisse (`src/components/caisse-pos/`)

| Fichier | Lignes | Rôle |
|---|---|---|
| `CaissePOS.jsx` | 1 861 | Orchestrateur : données, calculs, payload commande, encaissement, consignes, impression, Suivi/Z |
| `PosCartPanel.jsx` | 601 | Panneau droit « Commande en cours » : mode, date, créneau, client, articles, remise, récap, CTA |
| `posHelpers.js` | 219 | Helpers purs : `FULFILLMENT_MODES`, quantités décimales, dates, fermetures, `apiErrorMessage` |
| `PosCheckoutModal.jsx` | 209 | Modale « Encaissement » : 8 moyens, lignes de paiement, solde, paiement différé |
| `PosCommandCenterDrawer.jsx` | 236 | Tiroir « Suivi des Commandes & Z de Caisse » (onglets `Commandes`, `Z de Caisse`) |
| `ReceiptModal.jsx` | 90 | Reçu imprimable + « Imprimer » / « Imprimer sur iPad » / « Nouvelle commande » |
| `PosProductCard.jsx` | 72 | Carte produit (photo, prix, stock, badge quantité au panier, état sélection) |
| `QuickQtyModal.jsx` | 76 | Saisie rapide de quantité (presets entiers ou `0,25 / 0,5 / 1 / 2 / 5`) |
| `HeldTicketsModal.jsx` | 80 | Liste des tickets en attente (Reprendre / Supprimer avec confirmation) |
| `ExitConfirmModal.jsx` | 48 | Sortie vers `/admin` si panier non vide |

### Utilitaires & composants partagés liés

| Fichier | Rôle |
|---|---|
| `src/context/CaisseContext.jsx` | Panier actif + tickets en attente |
| `src/utils/price.js` | Arithmétique **exacte en strings** (BigInt, pas de `parseFloat`) : `addPrices`, `subtractPrices`, `multiplyPrice`, `toDisplayNumber`, `toAPI` |
| `src/utils/orderFinance.js` | Calculs financiers des commandes (`calculateOrderGrossSubtotal`, remise consignation) utilisés par la facture agent |
| `src/utils/invoice.js` | `generateInvoice()`, `DEFAULT_INVOICE_INFO` — même format que la page `Commandes` |
| `src/utils/dateUtils.js` | `getMadagascarNow()`, `getNetworkNowMs()` (horloge serveur synchronisée via header `Date`), `formatTimestamp()` (UTC+3) |
| `src/utils/scheduleAvailability.js` | **Version corrigée** (sur `main`/`refonte`) : fermetures comparées par horodatage UTC+3 |
| `src/utils/removeAccents.js` | Normalisation des noms envoyés à l'agent d'impression |
| `src/components/PaymentForm.jsx` + `src/hooks/usePaymentForm.js` | Encaissement **admin** (détail commande / Balance clients), aligné sur le modèle « Encaissement » du POS |
| `src/components/ClotureCompte.jsx` + `src/api/dashboard.js` | Clôture back-office (`/admin/cloture`), lien « Clôture » désactivé (`aria-disabled`, « Bientôt ») dans `Sidebar.jsx:263`, route directe accessible |

---

## 2. Parcours de vente, écran par écran (libellés réels)

### 2.1 En-tête (`CaissePOS.jsx:1105`)
- Bouton menu (titre `Suivi des Commandes & Z de Caisse`) → `PosCommandCenterDrawer`.
- Logo « Ilay Fody / Épicerie, Nature, Primeur » → retour vue catalogue.
- Bouton « Back-office » (si panier non vide → `ExitConfirmModal`) vers `/admin`.
- Bascule thème **« Ardoise Douce » / « Lumière Nature »** (`localStorage.ilay_fody_theme`, défaut `light`).
- Bouton « Consignes » (ambre) → bascule `leftView = "catalog" | "consignes"`.
- Sur mobile (< lg) : onglets segmentés « Catalogue » / « Commande (N) » + barre flottante « Voir la commande • Total ».

### 2.2 Vue Catalogue (`leftView = "catalog"`)
- Filtres de stock (compteurs serveur `stock_counts`) : « En stock » (`available`), « Stock faible » (`low`), « En rupture » (`out`), bascule `all` / filtre.
- Recherche différée 300 ms (`search`, `page_size`, `page`, `category`, `stock`) → `GET /catalog/for-caisse/`.
- Rayons horizontaux (`GET /catalog/for-caisse/categories/`) avec `Tout` + catégories racines, flèches « Rayon précédent / suivant », puis sous-rayons du rayon actif.
- Sélecteur « Afficher : 12 / 24 / 48 / 100 », compteur « Affichage de X–Y sur Z produits », pagination compacte tactile.
- `PosProductCard` : photo (`buildImageUrl`, repli SVG `getFallbackDataURI`), nom, prix `{n} Ar`, badge `Rupture (0)` / `Stock : {q,unité}`, pastille `×{quantité}` si dans le panier, état « Sélectionné ».
- **Clic produit** (`handleProductClick`) : ajoute `quantityStep(product)` (`0,25` pour `kilogram|kg|liter|litre|l` ou stock décimal ; `1` sinon), refuse si `currentQty + step > stock` avec toast « Stock maximum atteint (X disponible(s)) ».
- **Bouton quantité** (`QuickQtyModal`) : presets `[1,2,3,5,10]` entiers / `[0,25, 0,5, 1, 2, 5]` décimaux, saisie directe (virgule ou point, **3 décimales max** = `OrderItem.quantity Decimal(15,3)`), `0` retire la ligne, plafonné au stock avec avertissement.

### 2.3 Panneau droit « Commande en cours » (`PosCartPanel.jsx`)
1. **Menu `…`** : « Retour consignes », « Mettre en attente », « Reprendre un ticket » (badge « N attente »), « Vider le panier ».
2. **Mode de remise** (segmenté 3 boutons) :
   | Libellé | `deliveryType` | `orderType` | Statut créé | Date / créneau |
   |---|---|---|---|---|
   | Achat magasin | `IN_STORE` | `ON_SITE` | `DELIVERED` | aucun |
   | À récupérer | `TO_PICKUP` | `ON_SITE` | `PENDING` | date + créneau |
   | À livrer | `TO_DELIVER` | `DELIVERY` | `PENDING` | date + créneau + adresse |
3. **Date & créneau** (masqués pour `in_store`) : raccourcis « Aujourd'hui » / « Demain » (désactivés si non éligibles), calendrier maison Lun→Dim (`Livraison uniquement le mardi et le vendredi` / `Récupération tous les jours sauf dimanche`), Pastille « Fermé le … : {annonce} » si fermeture, bouton « Aujourd'hui ».
   - **Règle horodatée obligatoire** : une fermeture « 24/12 à 14:00 → 27/12 à 15:00 » **ne bloque pas avant 14h le 24/12** ; elle bloque les jours suivants couverts. Voir §8.1.
   - Créneaux : `Dès que possible`, `11h30 - 12h30`, `12h30 - 13h30`, `16h30 - 17h30`, `18h30 - 19h30`.
4. **Client** (panneau repliable) : recherche serveur `/accounts/clients/?page=1&page_size=12&search=…` (12 suggestions max, clients locaux de la session en tête), affichage « Crédit {montant} », bouton « Enregistrer « Nom » pour la session » (client local **non encaissable**), champ « Téléphone », bandeau « Crédit disponible ».
5. **Livraison uniquement** : champ « Adresse / Quartier… », presets `Analakely / Ivandry / Ankorondrano / Ambatobe / Mahamasina`, champ « Frais de livraison » (Ar, suggestions `0 / 3000 / 5000 / 8000`).
6. **Articles** : ligne + photo, nom, total ligne, boutons `−` (poubelle au minimum), quantité cliquable (`QuickQtyModal`), `+`.
7. **« Remise / Note préparation »** : boutons `0% / -5% / -10% / -15%`, champ note (ex. « sac kraft, mûr à point »).
8. **Récapitulatif** : `Sous-total`, `Livraison`, `Remise (X%)`, `Total` (format `{Math.round(n).toLocaleString('fr-FR')} Ar`), CTA vert **« Continuer vers le paiement • {Total} »** (désactivé si panier vide).

### 2.4 Modale « Encaissement » (`PosCheckoutModal.jsx`)
- Colonne gauche : badge mode + date, nom client, carte « Total à régler / Montant saisi / Reste à payer » (ou « Soldé » si `balance <= 1`), liste « Règlements enregistrés » (chaque ligne supprimable), bloc ambre **« Paiement différé — Règlement ultérieur (hors caisse du jour) »** avec bouton « Enregistrer ainsi ».
- Colonne droite :
  - **1. Moyen de paiement** (8 cartes) : `Espèces (CASH)`, `MVola`, `Orange Money (032/037)`, `Airtel Money (033)`, `Chèque (CHEQUE)`, `Virement (VIREMENT)`, `Autre (OTHER)`, `Crédit client` (sous-titre = crédit disponible ou « Avoir client »).
  - « Détails {méthode} » + bouton **« Mettre le solde restant »**, champ « Montant (Ar) ».
  - Mobile Money : champ téléphone (`034 12 345 67`) + « Référence transaction SMS ».
  - Chèque / Virement / Autre : champ « Référence / précision ».
  - Bouton « Ajouter ce règlement (paiement mixte) » → propose le solde restant pour la ligne suivante.
- Pied : « Annuler » + vert **« Confirmer et encaisser »** (anti-double-clic via `isProcessing`).

### 2.5 Modale « Reçu » (`ReceiptModal.jsx`)
- Aperçu ticket mono : logo, numéro commande, heure, mode (`ACHAT MAGASIN` / `RETRAIT MAGASIN` / `LIVRAISON`), `Comptoir` ou `{date} ({créneau})`, client/téléphone, articles, sous-total, livraison, remise, `TOTAL`, règlements, « Misaotra indrindra & À très bientôt ! », heure d'impression + `({n}e impression)`.
- Boutons : « Imprimer » (`window.print()` + `POST .../mark-printed/`), « Imprimer sur iPad » (`POST /api/agent/send-invoice/` + `mark-printed()`, anti-double-clic `agentPrinting`), « Nouvelle commande ».
- Note à l'écran : « Si vous utilisez un iPad, utilisez « Imprimer sur iPad » ».

### 2.6 Vue « Retours de Consignes & Crédit Client » (`CaissePOS.jsx:1438`)
- Titre + sous-titre « Composez un retour multi-contenants pour créditer le compte client ou rembourser ».
- Sélection « Type de contenant » (`GET /catalog/deposit-products/`), « Quantité », « Valeur unit. (Ar) » modifiable, bouton « Ajouter ce contenant au retour » (fusionne les lignes même produit+montant).
- Liste des contenants, total en direct, boutons « Créditer le client » (`CREDITER`) / « Rembourser en caisse » (`REMBOURSER`).
- « Client bénéficiaire » avec suggestions et solde crédité, « Vider », vert « Valider le retour » → `POST /api/orders/deposit-returns/`.

### 2.7 Tiroir « Suivi des Commandes & Z de Caisse » (`PosCommandCenterDrawer.jsx`)
- Sous-titre : « Magasin uniquement — livraisons exclues » ; `DatePicker` + bouton Actualiser.
- Onglet **Commandes** : filtres « Tout le magasin / Achats magasin / Retraits / En attente règlement », pagination 25, carte par commande : `#numéro`, badge mode, total, client, date • `payment_method`, « Payé : X • Imprimé à HH:MM » ou « Ticket non imprimé », « Soldé » ou « En attente : X ».
- Onglet **Z de Caisse** : tuiles « Encaissé », « Reste à encaisser », « Commandes », « Tickets imprimés (N non imprimés) », « Ventilation des encaissements », « Ventes par catégorie » (avec sous-catégories). Données = `GET /api/dashboard/closure/?start=&end=` (`scope=store` par défaut).

### 2.8 Autres modales
- **Tickets en attente** : `Reprendre` / `Trash` (confirmation `Confirmer` / `Annuler`), `display_name`, `item_count`, `display_total`.
- **Quitter la caisse ?** : « Mettre en attente et quitter » / « Quitter sans enregistrer » (rouge) / « Rester sur la caisse ».
- Toasts `success / warning / error / info` : **une erreur reste affichée jusqu'à fermeture manuelle** (`showToast`, `CaissePOS.jsx:163`).

---

## 3. Règles d'argent — source de vérité

> **Principe absolu** : le backend Django (`DecimalField`) est la seule source de vérité. Le front ne doit jamais inventer un montant enregistré ; il calcule pour l'affichage et pour le payload, puis recharge/affiche la réponse serveur. Utiliser `src/utils/price.js` (arithmétique string/BigInt) pour les calculs d'argent, pas `parseFloat`.

### 3.1 Calcul du total (côté caisse, `CaissePOS.jsx:458`)
```
subtotal       = Σ (item.price × item.quantity)              // via addPrices / multiplyPrice
depositTotal   = Σ (item.is_deposit ? item.deposit × item.quantity : 0)
discountAmount = subtotal × (discountPercent / 100)
afterDiscount  = subtotal − discountAmount
delivery       = (fulfillmentMode === 'delivery') ? deliveryFee : 0
total          = afterDiscount + depositTotal + delivery
```
**Attention** : `item.price` est le **prix de vente nu**, et `unit_price` envoyé à l'API = `item.price + item.deposit` (consigne incluse). Le backend calcule `subtotal_amount = Σ(quantity × price_at_purchase)` (= prix + consigne).

**Côté backend** (`orders/models/order.py:245-364`) :
```
subtotal_amount = Σ(quantity × price_at_purchase)                 // consigne d'achat INCLUSE
remise_consignation = Σ(returned_deposit_quantity × product.deposit)
pre_remise = subtotal_amount − discount_amount − second_discount_amount + delivery_fee
applied_remise = min(remise_consignation, max(pre_remise, 0))
total_amount = max(pre_remise − applied_remise, 0)                // jamais négatif
deposit_surplus_amount = max(0, remise_consignation − applied_remise)
remaining_balance = max(0, total_amount − amount_paid)
```
- `price_at_purchase` par défaut = `product.consigned_price = price_per_unit + deposit` (`catalog/models/product.py:37`).
- `amount_paid` = `min(Σ(paiements ORDER + BALANCE), total_amount)` (`order_payment_service.py:444-447`).

### 3.2 Consignes
- À l'achat : `itemsPayload` envoie `unit_price = (price + deposit)`, `has_returned_deposit: false`, `returned_deposit_quantity: 0`. Le back crée un `DepositReturn` de type `REMISE` pour traçabilité (`views_admin.py:349`, `services/deposit_return_service.py`).
- Retour intégré à une commande : `returned_deposit_quantity` sur `OrderItem` (client boutique), réduit `total_amount` (plafonné à 0) et l'excédent part en `deposit_surplus_action` (`credit` par défaut, ou `refund`).
- Retour autonome en caisse : `POST /api/orders/deposit-returns/` avec `customer`, `action_type = CREDITER | REMBOURSER`, `items[] {product_id, product_name, container_type, deposit, quantity, total}`. `total_amount = Σ(deposit × quantity)` calculé côté serveur.
  - `CREDITER` → `apply_credit_delta(customer, total_amount, DEPOSIT_RETURN)` (point d'écriture unique du crédit + `ClientCreditMovement`).
  - `REMBOURSER` → sortie d'espèces physique, **aucun crédit ajouté**.
  - `GET /api/orders/deposit-returns/available-bottles/?customer_id=X` renvoie `max_returnable` par produit = acheté − retourné en commande − retourné en `DepositReturn` (hors `REMISE`). **La caisse actuelle ne l'appelle pas** (voir §8.3).

### 3.3 Paiements multiples & `amount_paid` (`order_payment_service.py:300`)
- `PaymentMethod` : `CASH`, `CHEQUE`, `MVOLA`, `ORANGE_MONEY`, `AIRTEL_MONEY`, `VIREMENT`, `OTHER`, `CREDIT`, `MIXED` (`MIXED` est dérivé, jamais une ligne individuelle).
- Chaque entrée de `payments` crée une ligne `OrderPayment` (`payment_type = ORDER`) ; `amount = 0` = mode choisi en attente de saisie.
- `payment_method` dérivé : `None` si aucune ligne, sinon la méthode unique, sinon `MIXED`.
- Paiement partiel (acompte) autorisé → dette ; trop-perçu autorisé → `amount_paid` plafonné à `total_amount` et le surplus traité par `surplus_action`.
- `credit` : une seule ligne `CREDIT` autorisée (si plusieurs envoyées, le back les fusionne en une), plafonnée à `solde_crediteur + credit_used_précédent`. Retirer la ligne `CREDIT` **restitue** le crédit (reconcilisation différentielle).
- Sur `POST /api/orders/admin/orders/` avec `use_credit: true`, le back ajoute automatiquement une ligne `CREDIT = min(solde_crediteur, max(0, total_amount − cash_paid))` (`views_admin.py:358-369`). Le front ne doit donc **pas** envoyer de ligne `CREDIT` en plus sous peine de double décompte.
- `apply_order_payments` auto-transite `SHIPPED → DELIVERED` si `settled_total >= total_amount`.

### 3.4 Crédit client, dette et journal
- `User.solde_crediteur` : **jamais négatif** (`apply_credit_delta` plafonne à 0).
- Point d'écriture unique : `accounts/services/credit_ledger.py` → `select_for_update` + `User.objects.filter(...).update(solde_crediteur=…)` + `ClientCreditMovement`. Invariant : **Σ(mouvements) = solde créditeur**.
- `CreditMovementKind` : `CREDIT_USED`, `CREDIT_RESTORED`, `SURPLUS`, `DEPOSIT_RETURN`, `ADJUSTMENT`, `OPENING`, etc.
- **Dette client** = `Σ(total_amount − amount_paid)` sur les commandes `is_active=True` et **`status = DELIVERED`** uniquement (`customer_remaining_debt`, `order_payment_service.py:527`). Une commande `PENDING` impayée n'est pas encore une dette.

### 3.5 Trop-perçu (`surplus_action`) & excédent de consigne (`deposit_surplus_action`)
- `total_effectif = total_amount − Σ(quantity × price_at_purchase des lignes UNAVAILABLE)`.
- `surplus = max(0, total_paid − total_effectif)`.
- `surplus_action = 'credit'` (défaut) → crédité au solde (`SURPLUS`) ; `'refund'` → ligne `OrderPayment` `REMBOURSEMENT` + remise physique, **sans** crédit.
- Réconciliation **différentielle** (`reconcile_order_surplus`) : rééditer les mêmes paiements ne double jamais le crédit.
- `deposit_surplus_action = 'credit' | 'refund'` (défaut `credit`) gère l'excédent de consignes retournées au-delà du total de la commande.

### 3.6 Frais de livraison
- `SiteSetting.get_delivery_fee()` est la valeur de référence côté serveur.
- Sur toute création/updaten sans `delivery_fee` explicite, `Order.update_delivery_fee()` **recalcule** : `IN_STORE` / `TO_PICKUP` → `0`, `TO_DELIVER` → frais du site.
- La caisse envoie `delivery_fee` mais le back l'ignore à la création ; la caisse réapplique donc la valeur saisie par `PATCH /api/orders/admin/orders/{id}/` avec `{delivery_date, delivery_fee}` (`CaissePOS.jsx:747-764`), avec toast d'avertissement si le PATCH échoue. **Conserver ce mécanisme** ou prévoir un accord backend pour un `delivery_fee` libre.

### 3.7 Remise
- La caisse propose `0 / 5 / 10 / 15 %` et envoie `discount_percent`, `discount_amount`, et ajoute `Remise X% demandée` dans `note`.
- **Écart actuel** : `OrderCreateSerializer` ne déclare ni `discount_percent` ni `discount_amount` → **ces champs sont ignorés à la création** (voir §8.2). À corriger ou à retirer de l'UI.

### 3.8 Statuts (`orders/models/order.py:39-129`)
`CART_DRAFT`, `PENDING`, `CONFIRMED`, `PROCESSING`, `READY`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`, `OVERDUE`.
- Admin : toutes transitions autorisées sauf identique ; client : machine à états stricte (`can_client_transition`).
- Ventes comptables = toutes sauf `CART_DRAFT`, `CANCELLED`, `REFUNDED` et `order_type = PURCHASE`.
- Mesures positives : `CONFIRMED`, `PROCESSING`, `READY`, `SHIPPED`, `DELIVERED` ; négatives : `CANCELLED`, `REFUNDED`.
- Caisse : `IN_STORE → DELIVERED` ; `TO_PICKUP` / `TO_DELIVER → PENDING`.

### 3.9 Stock (`OrderItem.save()`, `orders/models/order_item.py:45`)
Dans une transaction : si `order.status != CART_DRAFT`, création d'un `StockEntry` `SORTIE` (`reason = SALE`) à l'ajout d'une ligne, `ENTREE` (`reason = RETURN`) si la quantité diminue, `ENTREE` (`reason = RETURN`) à la suppression ; puis `order.update_totals()`. L'annulation d'une commande ne doit pas être traitée comme une simple édition de quantité sans vérifier le stock.

---

## 4. Contrat API (endpoints utilisés par la caisse)

Toutes les routes sont préfixées par `VITE_API_BASE_URL` (`window.__RUNTIME_CONFIG__.VITE_API_BASE_URL` en prod, sinon `.env`).

| Méthode | Route | Usage | Champs / règles clés |
|---|---|---|---|
| GET | `/catalog/for-caisse/?page=&page_size=&search=&category=&stock=` | Catalogue caisse | `results`, `count`, `total_pages`, `stock_counts {all,available,low,out}` ; `price_per_unit`, `stock_quantity`, `is_deposit`, `deposit`, `unit_of_measure`, `photo`, `category_parent_*` |
| GET | `/catalog/for-caisse/categories/` | Rayons + sous-rayons | `results[].children`, `total` |
| GET | `/catalog/deposit-products/` | Contenants consignés | `id`, `name_fr`, `deposit` |
| GET | `/accounts/clients/?page=1&page_size=12&search=` | Recherche client | `solde_crediteur`, `name`, `phone`, `address` |
| GET | `/api/business-closures/closures/` | Fermetures actives | `closure_type` (`magasin|livraison|retrait|autre`), `start_date`, `end_date`, `weeks_day` (0=lundi), `annonce` (HTML), `suggested_date`, `is_active` |
| POST | `/api/orders/admin/orders/` | Création commande caisse | **`customer_id` obligatoire** ; `delivery_type` (`IN_STORE|TO_PICKUP|TO_DELIVER`), `order_type` (`ON_SITE|DELIVERY`), `status`, `delivery_date`, `delivery_address_data` ou `delivery_address_id`, `delivery_phone`, `delivery_fee`, `use_credit`, `surplus_action`, `deposit_surplus_action`, `amount_paid`, `payment_method`, `payments[] {method, amount, phone_for_payment}`, `items[] {product_id, quantity, unit_price, has_returned_deposit, returned_deposit_quantity}` ; `comment`, `seller_id`, `supplier_id`, `suggestion_accepted`, `promotion_code` |
| PATCH | `/api/orders/admin/orders/{id}/` | Réappliquer `delivery_date` / `delivery_fee` | `AdminOrderSerializer` ; préserver `surplus_action` si non envoyé |
| POST | `/api/orders/admin/orders/{id}/mark-printed/` | Horodatage impression | retourne `printed_at`, `last_printed_at`, `print_count`, `server_time` |
| GET | `/api/orders/admin/orders/?delivery_type=IN_STORE,TO_PICKUP&order_date_from=&order_date_to=&page=&page_size=25&ordering=-id` | Suivi magasin |
| GET | `/api/dashboard/closure/?start=YYYY-MM-DD&end=YYYY-MM-DD` | Z de caisse | `scope=store` par défaut ; `totals {collected,pending,orders_count,printed_count,unprinted_count}`, `payment_methods[]`, `categories[]` |
| GET/POST/PUT/DELETE | `/api/held-tickets/` , `/api/held-tickets/{id}/resume/` | Tickets en attente | `payload` libre, `title`, `total_amount`, `ticket_number`, `created_by` ; `resume` renvoie le payload et **supprime** le ticket |
| GET/POST | `/api/orders/deposit-returns/` , `/api/orders/deposit-returns/available-bottles/?customer_id=` | Retours consignes | `action_type=CREDITER|REMBOURSER`, `items[]` ; `available_bottles` → `max_returnable` |
| GET/POST/DELETE | `/api/orders/{order_id}/payments/` , `/api/orders/{order_id}/payments/{pk}/` | Lignes de paiement / encaissement admin | `OrderPaymentCreateSerializer` : `id` (optionnel, maj en place), `method`, `amount`, `phone_for_payment` ; `surplus_action` optionnel à la racine |
| POST | `/api/orders/admin/settle-balance/` | Règlement de solde client | `SettleBalanceView` |
| POST | `/api/agent/send-invoice/` | Impression iPad (Flutter) | `{ order: { order_number, ..., invoice_content, business_info, items[], payments[], refunds[] } }` ; routage **autoritaire** vers l'agent actif du vendeur connecté, `printed_at` horodaté serveur en UTC+3 |

**Validation `OrderCreateSerializer.validate()` à respecter** :
- `TO_DELIVER` : adresse (`delivery_address_id` **ou** `delivery_address_data` avec `street_address` + `city`, jamais les deux) + `delivery_date` obligatoires ; mardi/vendredi uniquement ; cut-off 12h la veille (au-delà → `status = OVERDUE` sauf `suggestion_accepted` valide) ; `is_delivery_blocked()` bloque selon fermetures `magasin` + `livraison`.
- `TO_PICKUP` : `is_store_closed_on()` bloque ; cut-off 13h le jour même **pour `ONLINE` uniquement** ; pas d'adresse.
- `IN_STORE` : `delivery_address_*`, `delivery_date`, `delivery_phone` mis à `null`.
- Quantités : `Decimal(15,3)`, `> 0` sauf retour de consigne pur (`returned_deposit_quantity > 0`) ; **entier obligatoire** pour les unités `Pièce`/`Botte` (`is_integer_unit`).
- Erreurs : DRF par champ (`detail`, `error`, `{champ: [...]}`) + `non_field_errors` pour les fermetures (`Le magasin est fermé le Thursday 24/12/2026. Annonce : <p>…</p>`) → nettoyer HTML + traduire les jours de la semaine avant affichage (voir `cleanServerMessage` sur `main` / `apiErrorMessage` dans `posHelpers.js`).

---

## 5. Impression & agent d'impression

- **Deux impressions** : « Imprimer » (navigateur `window.print()`, bloc `#printable-receipt-area`) et « Imprimer sur iPad » (`POST /api/agent/send-invoice/`).
- **`generateInvoice(order, DEFAULT_INVOICE_INFO, null, {calculateTotalAmount, productStatuses, orderPayments, orderRefunds})`** produit le ticket au format agent nounours ; le montant total = `calculateOrderGrossSubtotal(o) + delivery_fee` moins remises. Même générateur que la page `Commandes` : ne pas en créer un second.
- Noms produits et client passés par `removeAccents()` ; `seller_name` = prénom/nom du vendeur connecté ; `business_info = DEFAULT_INVOICE_INFO`.
- Sur les lignes `items` envoyées à l'agent, `price_at_purchase` est **déduit de la consigne** si `is_deposit` (`price_at_purchase − deposit`) et `deposit`, `is_deposit`, `returned_deposit_quantity` sont transmis séparément.
- `POST .../mark-printed/` après chaque impression → `printed_at` (1re), `last_printed_at` (dernière), `print_count`.
- **Contrat externe** : `/api/agent/` et WebSocket `/ws/print/<store_id>/` (et `/ws/v1/print/<store_id>/`) sont consommés par l'app Flutter externe. **Ne pas casser ces routes/signatures sans versioning.**

---

## 6. Design system & ergonomie

- **Source de vérité** : `front_ilayfody/DESIGN.md` (partie « clair — Sauge & Feuille ») + `src/index.css` tokens `--ilk-*`. **La caisse claire est la source de vérité du back-office** ; la palette sombre « Charbon & Corail » de `DESIGN.md` est historique / non appliquée dans le POS actuel.
- Palette claire : `canvas #F7F8F5`, `surface #FFFFFF`, `surface-2 #F7F8F5`, `surface-3 #EBF3E7`, `line #E5E7E1`, `fg #1B211C`, `fg-muted #646E66`, **primary `#559938`** (hover `#467F2D`), `primary-soft #EBF3E7`, `danger #D4382C`, `warning #E59E1B` (`warning-soft #FDEEDA`, `warning-fg #9E6A0C`).
- Rayons : `rounded-card` 16px, `rounded-input` 10–12px, `rounded-overlay` 20px ; ombres `shadow-soft`, `shadow-overlay` ; **bordure porte la structure**, pas de bordure hairline + grosse ombre au repos ; pas de carte blanche dans une carte blanche → utiliser `surface-2`.
- Typo : Plus Jakarta Sans (display), Inter (corps), JetBrains Mono (chiffres/tickets). Cibles tactiles ≥ 40 px (`touch-btn`), chiffres `tabular-nums`, statuts toujours libellés (jamais couleur seule), focus visible, `prefers-reduced-motion`.
- Icônes : **lucide-react** uniquement ; pas de dégradés, pas d'indigo/violet, pas de glassmorphism.
- Responsive : desktop ≥ 1024 px = catalogue flexible + panneau commande collant à droite ; mobile = onglets Catalogue/Commande + tiroir panier + barre flottante.
- **Aucun bouton factice** : la clôture « Clôture / Z » de la sidebar back-office est volontairement `aria-disabled` avec badge « Bientôt » ; la route `/admin/cloture` reste accessible.

---

## 7. Règles transverses obligatoires

1. **UI française**, devise **Ariary (MGA)** affichée `{n} Ar` (séparateur de milliers français), **fuseau `Indian/Antananarivo` (UTC+3)** partout.
2. **Horloge** : utiliser `getNetworkNowMs()` / `getMadagascarNow()` (`dateUtils.js`, synchronisée sur le header `Date` du serveur) pour toute comparaison temporelle ; ne jamais se fier à `new Date()` brut pour une date métier.
3. **Auth** : access token en mémoire, refresh cookie httpOnly ; compte inactif → purge + redirection sans tentative de refresh ; permissions via `UserPermission.access_level` (`none|read|write|full`), admins bypass.
4. **Argent** : `DecimalField` côté serveur, `price.js` côté front ; pas de `parseFloat` sur les montants ; montants envoyés en **strings**.
5. **Erreurs** : `apiErrorMessage()` pour DRF ; toast `error` **persistant** ; bloquer les doubles soumissions (`isProcessing`, `agentPrinting`) ; ne jamais masquer un échec de `PATCH` frais/date.
6. **Logs** : conserver les logs `INFO` en prod (traçabilité paiements, crédit, impressions) ; ne pas les supprimer pour « nettoyer ».
7. **Périmètre** : ne pas modifier le front client public (`/`, `/auth`, `Cart.jsx` variante `client`, `CreditHistory` variante `client`) ni l'infra de déploiement.

---

## 8. Écarts, bugs connus & pièges à corriger en priorité

> Cette section est **le cœur du durcissement « question d'argent »**. Chaque point est vérifié dans le code au 28/12/2026.

### P0 — Impact direct sur les montants enregistrés

1. **Fermetures horodatées non respectées dans la nouvelle caisse** — `src/components/caisse-pos/posHelpers.js:187` (`closureBlocksDate`) compare uniquement les **dates** (`split("T")[0]`), donc une fermeture « 24/12 à 14h » bloque **dès 00h00**. Le correctif existe déjà dans `src/utils/scheduleAvailability.js` (comparaison ISO complète en UTC+3 via `getNetworkNowMs()`) et côté backend (`BusinessClosure/services.py`, `_closure_active_for_date`). **Action** : faire utiliser `scheduleAvailability.js` par `CaissePOS.jsx` et `PosCartPanel.jsx`, supprimer la duplication `posHelpers.closureBlocksDate` / `isScheduleDateEligible` / `nextAvailableDate`, et remplacer `getFrenchDate()` (basé sur `new Date()` local) par une date UTC+3 synchronisée (`getMadagascarNow()`).
2. **Références de paiement perdues à la création** — `CaissePOS.jsx:698-703` envoie `phone` et `detail` dans `payments[]`, mais `OrderPaymentChoiceSerializer` (`orders/api/serializers.py:144`) n'accepte que `method`, `amount`, `phone_for_payment`. Toutes les références SMS / chèque / virement sont **silencieusement ignorées**. **Action** : envoyer `phone_for_payment` (téléphone ou `Réf: …`) et auditer côté backend si un champ dédié est souhaité.
3. **Remise de la caisse ignorée par le backend** — `CaissePOS.jsx:741-742` envoie `discount_percent` / `discount_amount`, absents de `OrderCreateSerializer` (`serializers.py:647-687`). L'UI affiche « -5% / -10% / -15% » et un total réduit, mais la commande est enregistrée **au prix plein**. **Action** : soit retirer les boutons de remise, soit ajouter un accord backend explicite (champ + validation + calcul).
4. **Retours de consigne non plafonnés** — la vue « Consignes » (`CaissePOS.jsx:951-1010`) laisse saisir **n'importe quelle quantité et n'importe quelle valeur unitaire**, et n'appelle jamais `GET /api/orders/deposit-returns/available-bottles/?customer_id=…` ; le backend `DepositReturnSerializer` ne vérifie pas non plus `max_returnable`. Risque de crédit fictif. **Action** : charger `available-bottles` pour le client choisi, plafonner quantité et valeur unitaire au `deposit` catalogue, et durcir le serializer backend.
5. **Crédit client : état local désynchronisé** — `CaissePOS.jsx:766-775` décrémente `soldeCrediteur` à partir de `finalPayments` (qui **ne contient jamais de ligne `CREDIT`** car le back l'ajoute via `use_credit`), et ne recharge pas `/accounts/clients/`. Le solde affiché reste périmé après une vente à crédit. **Action** : recharger le client depuis l'API après création et se fier à la réponse serveur.
6. **« Enregistrer sans encaisser » conserve les lignes déjà ajoutées** — `CaissePOS.jsx:670-673` : le commentaire affirme « ne crée AUCUNE ligne de paiement » mais `finalPayments = [...addedPayments]` garde les lignes saisies avant de cliquer. **Action** : vider explicitement `finalPayments` (et `payments`) si `isDeferred = true`, ou interdire le bouton dès qu'une ligne existe.

### P1 — Cohérence, reçu, impression

7. **Reçu local : lignes sans consigne** — `ReceiptModal` affiche `item.price × qty` alors que `orderTotals.total` inclut `depositTotal` : la somme des lignes du ticket ≠ TOTAL pour les produits consignés. **Action** : afficher le prix consigne incluse (`price + deposit`) ou une ligne « Consigne » distincte, et vérifier la somme = TOTAL.
8. **Doubles impressions possibles** — `handlePrintAgent` a un garde `agentPrinting`, pas `handlePrintReceipt` (`window.print()` + `mark-printed()`). **Action** : ajouter un garde/verrou identique.
9. **`mark-printed()` non inducteur** : le back trace l'envoi à l'impression, pas la sortie papier réelle (documenté dans `views_admin.py:510`). À garder en tête pour le Z « tickets imprimés ».
10. **`order_number` généré à l'aveugle côté front** — `CaissePOS.jsx:680` fabrique `ORD{YY}-{MM}_{random 1..1000}` ; ignoré par le back qui utilise `OrderNumberSequence` (`select_for_update`, migration `0039`). Ne pas s'appuyer sur la valeur front pour les recherches ; utiliser `response.order_number`.
11. **`timezone.now().date()` au lieu de localtime** — `OrderCreateSerializer.validate()` (`serializers.py:786`) utilise `timezone.now().date()` (UTC) pour la date de retrait par défaut et `pickup_date == timezone.now().date()` : décalage possible d'un jour à Antananarivo entre 00h et 03h. **Action** : `timezone.localtime(timezone.now()).date()`.
12. **Client « de session »** : `saveOccasionalCustomer()` crée un `local-*` ; l'encaissement est bloqué, mais la vue « Consignes » permet de sélectionner ce client local dans la liste de suggestions… puis refuse à la validation. Harmoniser.

### P2 — Dette technique & maintenabilité

13. **Duplication de helpers de dates/fermetures** entre `posHelpers.js` et `src/utils/scheduleAvailability.js` → source du bug P0.1. Un seul helper, testé.
14. **`CaissePOS.jsx` 1 861 lignes** : déjà partiellement découpé ; continuer à extraire la logique métier en hooks/services purs testables (`useCaisseCheckout`, `caissePayload.js`) avant d'ajouter des fonctionnalités.
15. **Docs périmées** : `DESIGN.md` décrit encore `.theme-caisse` sombre/corail ; le POS actuel est clair + bascule Ardoise Douce. Mettre `DESIGN.md` à jour ou préciser explicitement la source de vérité.
16. **Frais de livraison** : mécanisme `POST` puis `PATCH` fragile (si le `PATCH` échoue, commande créée avec les frais du site). Prévoir un champ `delivery_fee` libre accepté à la création côté backend, ou gestion transactionnelle.

---

## 9. Checklist pour le collègue qui refait la caisse

### À lire avant de coder
- [ ] `admin_ilayfody/ilayfody/orders/api/serializers.py` (`OrderCreateSerializer`, `OrderPaymentChoiceSerializer`, `DepositReturnSerializer`)
- [ ] `admin_ilayfody/ilayfody/orders/services/order_payment_service.py` (`apply_order_payments`, `reconcile_order_surplus`)
- [ ] `admin_ilayfody/ilayfody/orders/api/views_admin.py` (`create`, `mark_printed`)
- [ ] `admin_ilayfody/ilayfody/orders/models/order.py` + `order_item.py`
- [ ] `admin_ilayfody/ilayfody/accounts/services/credit_ledger.py`
- [ ] `admin_ilayfody/ilayfody/BusinessClosure/services.py`
- [ ] `front_ilayfody/src/utils/scheduleAvailability.js` (versions **horodatées**, pas `posHelpers.closureBlocksDate`)
- [ ] `front_ilayfody/DESIGN.md` + `src/index.css` (`--ilk-*`, thème clair)
- [ ] `front_ilayfody/FRONT_CLIENT_INVENTAIRE.md` (pour ne pas toucher au front public)

### Invariants à tester (automatisé + navigateur)
- [ ] **Total affiché == `order.total_amount`** pour : produit simple, produit au poids (1,250 kg), produit à consigne, remise, livraison, combinaison des trois.
- [ ] **Références de paiement** présentes dans `order.payments` après création (mobile money, chèque, virement).
- [ ] **Paiement mixte** `CASH + MVOLA + CREDIT` : `payment_method = MIXED`, `amount_paid` plafonné, `solde_crediteur` débité **une fois**, mouvement `CREDIT_USED` unique.
- [ ] **Trop-perçu** : `surplus_action = credit` crédite une fois ; `refund` crée une ligne `REMBOURSEMENT` sans créditer ; réédition identique = pas de double crédit.
- [ ] **Crédit > total** : plafonné au total et au solde disponible ; solde jamais négatif.
- [ ] **Paiement différé** : `amount_paid = 0`, aucune ligne `OrderPayment`, commande visible en « En attente règlement » et dans la dette si `DELIVERED`.
- [ ] **Consigne** : achat (prix + consigne), retour simple, retour sans achat, retour > achat (excédent `credit`/`refund`), reçu dont la somme des lignes = TOTAL.
- [ ] **Fermeture à 14h** : achat à 10h autorisé, à 15h bloqué ; dates futures couvertes bloquées ; `[weeks_day]` respecté ; message annonce nettoyé (pas de HTML ni de jours anglais).
- [ ] **Dates** : livraison mardi/vendredi uniquement, retrait sauf dimanche, cut-off 12h la veille / 13h le jour même (`ONLINE`), `IN_STORE` sans date ni créneau.
- [ ] **Quantités** : `0,25 / 0,5 / 1,250`, virgule française, 3 décimales max, entier forcé pour `Pièce`/`Botte`, plafonnement au stock.
- [ ] **Tickets en attente** : mettre en attente → reprendre (articles, quantités, client) → encaisser → ticket supprimé ; sortie vers `/admin` avec panier non vide.
- [ ] **Impression** : `Imprimer` et `Imprimer sur iPad` anti-double-clic, `mark-printed()` → `print_count`, reçu agent = mêmes montants que le reçu local.
- [ ] **Z de caisse** : périmètre `IN_STORE + TO_PICKUP` uniquement, encaissé + reste à encaisser = total, ventilation par moyen = somme des `OrderPayment`.
- [ ] **Vérifications** : `npm run lint` (0 erreur), `npm test` (34 tests Node), `npm run build`, `scripts/env-workflow.sh test` (163 tests Django). **Ne pas déployer, ne pas exécuter de migration** : déploiement et validation prod à la charge du propriétaire.
