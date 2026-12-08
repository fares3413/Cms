# HVIT Commerce 2.0

Conversion WordPress/WooCommerce du thème Shopify HVIT exporté le 8 décembre 2026.

- Séquence éditoriale pilotée par le scroll avec 122 images.
- Rotation 360° avec 96 images.
- Collection interactive, révélateur éditorial, archive UGC et fiche vedette.
- Catalogue et panier raccordés à WooCommerce.
- Assets originaux conservés dans `assets/hvit/`.

Développement local : `http://localhost:8080`.

Thème WordPress/WooCommerce autonome inspiré de la direction artistique HVIT.

## Installation

1. Installer et activer WooCommerce.
2. Importer `hvit-commerce.zip` dans Apparence > Thèmes > Ajouter.
3. Activer le thème.
4. Assigner les menus `Primary navigation` et `Footer navigation`.
5. Ajouter des produits WooCommerce avec des images détourées sur fond clair pour obtenir le rendu prévu.
6. Personnaliser les textes de la page d'accueil dans Apparence > Personnaliser > HVIT homepage.

## Données dynamiques

- Les six produits mis en avant sont d'abord les produits WooCommerce marqués « en vedette ».
- Sans produit en vedette, le thème utilise automatiquement les six produits publiés les plus récents.
- Les prix, promotions, états de stock, variations, panier et checkout viennent directement de WooCommerce.

## Assets éditoriaux

Les trois images HVIT fournies sont incluses dans `assets/images/`.
