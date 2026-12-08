# Boutique — WooCommerce + Strapi + Flutter

Application mobile Flutter qui affiche le catalogue d'une boutique
**WordPress + WooCommerce** via la **Store API** (`/wp-json/wc/store/v1`),
gère un panier et passe commande (paiement à la livraison).

Les contenus éditoriaux (fiches de dégustation, bandeau d'accueil) viennent
d'un **CMS Strapi** (dossier `cms/`). WooCommerce reste la source du prix, du
stock, du panier et des commandes.

> 🔐 Aucune consumer key / consumer secret ni jeton Strapi dans l'application :
> elle n'utilise que des API publiques, en lecture (Strapi) ou avec les droits
> d'un simple visiteur (Store API).

## Captures d'écran

| Catalogue | Détail | Panier | Commande |
|---|---|---|---|
| ![Catalogue](docs/screenshots/catalogue.png) | ![Détail](docs/screenshots/detail.png) | ![Panier](docs/screenshots/panier.png) | ![Commande](docs/screenshots/commande.png) |

## Lancer le projet

Prérequis : Flutter (stable), Node.js 20 ou plus, Android Studio avec un
émulateur, et la boutique WooCommerce démarrée dans **Local** avec le
**Live Link** activé.

**1. Le CMS Strapi** (facultatif : sans lui, l'app fonctionne sans les fiches)

```bash
cd cms
npm install
npm run develop
```

Strapi démarre sur `http://localhost:1338` (admin : `/admin`, créer un compte
au premier lancement). Au démarrage, il crée les 10 fiches et le bandeau
s'ils n'existent pas, et ouvre leur lecture au public.

**2. L'application**

```bash
flutter pub get
flutter run --dart-define=BASE_URL=https://VOTRE-LIVE-LINK --dart-define=CMS_URL=http://10.0.2.2:1338
```

`10.0.2.2` est l'adresse du PC vue depuis l'émulateur Android. Les deux URL
peuvent aussi être modifiées dans `lib/config.dart`.

Tests :

```bash
flutter test
```

## Fonctionnalités

| Fonctionnalité | Détail |
|---|---|
| Catalogue | Grille de produits : image, nom, prix, badge « Promo », « Rupture de stock » |
| Prix | Conversion `prices.price` ÷ 10^`currency_minor_unit` ; prix barré en promotion |
| Détail | Galerie d'images, description, choix de déclinaison pour un produit variable |
| Fiche de dégustation (Strapi) | Origine, notes, intensité (1 à 5, en grains de café), préparation, histoire |
| Bandeau d'accueil (Strapi) | Titre, texte et produit mis en avant, modifiables dans l'admin Strapi |
| États réseau | Chargement, erreur avec bouton « Réessayer », liste vide ; Strapi absent = page sans fiches |
| Filtre par catégorie *(bonus)* | Onglets issus de `/products/categories` |
| Pagination *(bonus)* | `per_page` / `page`, page suivante au défilement (en-tête `X-WP-TotalPages`) |
| Actualisation | Glisser vers le bas (`RefreshIndicator`) |
| Panier niveau 1 | Ajout, quantités +/–, suppression, total, badge dans l'AppBar |
| Panier niveau 2 *(bonus)* | Synchronisation avec le panier WooCommerce, jeton `Cart-Token` |
| Commande niveau 3 *(bonus)* | `POST /checkout`, paiement à la livraison (`cod`), commande visible dans l'admin |
| Design | Thème clair et sombre, polices Young Serif et Instrument Sans, mise en page large sur tablette |

## Architecture

```
lib/
├── config.dart              URL de la boutique (BASE_URL) et du CMS (CMS_URL)
├── main.dart                Point d'entrée
├── theme.dart               Palette, typographie, composants
├── models/
│   ├── product.dart         Product (+ fromJson, sku), VariationRef, ProductPage
│   ├── category.dart        Category
│   ├── content.dart         Fiche et Accueil (contenus Strapi)
│   ├── cart.dart            Cart (ChangeNotifier) + CartItem
│   └── address.dart         Adresse de facturation / livraison
├── services/
│   ├── shop_api.dart        Appels à WooCommerce (Store API)
│   └── cms_api.dart         Appels à Strapi (lecture seule)
├── screens/
│   ├── catalog_page.dart    Bandeau, catalogue, filtre, pagination
│   ├── product_page.dart    Détail produit + fiche de dégustation
│   ├── cart_page.dart       Panier
│   └── checkout_page.dart   Formulaire de commande
├── widgets/                 PriceTag, ProductImage, CartButton, ErrorView, IntensityScale
└── utils/format.dart        Prix en euros, nettoyage du HTML
cms/                         Projet Strapi 5 (types « Fiche produit » et « Accueil »)
test/                        Tests des modèles, des services (API simulées) et du catalogue
```

Les écrans n'effectuent jamais d'appel HTTP directement : ils passent par
`ShopApi` et `CmsApi`. Une fiche Strapi est reliée à son produit WooCommerce
par le **SKU**.

## Boutique WooCommerce

- 10 produits publiés, 3 catégories avec image
- 1 produit en promotion, 1 produit variable (2 attributs)
- Paiement à la livraison activé

## Thème WordPress (HVIT Commerce)

Le thème de la boutique WordPress se trouve dans
`wordpress/hvit-wordpress-theme/` (thème classique PHP + WooCommerce).

Pour l'installer :

1. Copier le dossier dans `wp-content/themes/` du site WordPress, ou le
   compresser en `.zip` et l'importer dans **Apparence > Thèmes > Ajouter**.
2. Activer WooCommerce, puis activer le thème **HVIT Commerce**.
3. Assigner les menus `Primary navigation` et `Footer navigation`.

Le détail du thème est dans `wordpress/hvit-wordpress-theme/README.md`.

## Dépannage

| Symptôme | Solution |
|---|---|
| `Failed host lookup` / `Connection refused` | Utiliser l'URL du Live Link, pas `*.local` ni `localhost` |
| Liste vide | Vérifier que les produits sont **publiés** |
| Images absentes | Les URL d'images doivent utiliser la même adresse que `BASE_URL` |
| Erreur 401 | Ne pas utiliser `/wc/v3` : l'app utilise `/wc/store/v1` |
| Pas de fiche de dégustation | Strapi est-il démarré ? `CMS_URL` pointe-t-il vers le bon port (1338) ? |
| Port 1337/1338 déjà utilisé | Changer `PORT` dans `cms/.env` et `CMS_URL` |
