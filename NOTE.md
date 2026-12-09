# Note de cadrage, boutique HVIT

## 1. Ce que le CMS prend en charge

WordPress fournit l’administration, les comptes, les rôles, les pages, les médias, la publication et l’API REST. WooCommerce ajoute les produits, variations, prix, promotions, stocks, taxes, livraisons, paiements, paniers, commandes, e-mails et la Store API. Dans une architecture Strapi et Flutter, ces écrans, règles métier, transitions de commande et interfaces d’administration auraient dû être développés et maintenus séparément.

Deux limites restent importantes. Le modèle de données est fortement lié aux conventions WordPress et aux métadonnées, ce qui rend certaines requêtes moins explicites qu’un modèle relationnel spécialisé. L’écosystème d’extensions accélère le projet mais augmente le risque de dépendances, de conflits et de mises à jour incompatibles.

## 2. Modèle de données

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : classe
  PRODUCT ||--o{ VARIATION : possède
  PRODUCT }o--o{ ATTRIBUTE : décrit
  CUSTOMER ||--o{ ORDER : passe
  CART ||--|{ ORDER_LINE : contient
  ORDER ||--|{ ORDER_LINE : contient
  PRODUCT ||--o{ ORDER_LINE : référence
  ORDER }o--|| TAX : applique
  ORDER }o--|| SHIPPING_METHOD : livre
  ORDER }o--|| PAYMENT : règle
  COUPON }o--o{ ORDER : réduit
```

Les produits et variations sont des contenus `product` et `product_variation`. Les catégories et attributs utilisent les taxonomies. Clients et comptes résident dans `wp_users` et `wp_usermeta`. Les commandes utilisent les tables WooCommerce HPOS lorsqu’elles sont activées, sinon les contenus et métadonnées. Le panier est une session temporaire. Taxes, livraisons et coupons sont stockés dans les tables et options WooCommerce.

## 3. Cycle de vie d’une commande

Une commande commence en attente de paiement. Le client initie le panier et le checkout. Le prestataire confirme ou refuse le paiement. WooCommerce place ensuite la commande en traitement et réduit le stock. Le marchand prépare puis marque la commande terminée. Une annulation ou un échec peut restituer le stock selon les réglages. Un remboursement est déclenché par le marchand ou le prestataire et conserve une trace comptable.

## 4. Arbitrage

WooCommerce est retenu. Le catalogue, le panier et la commande fonctionnent immédiatement, ce qui économise plusieurs semaines de développement. Le coût logiciel de base est nul et la maintenance bénéficie des mises à jour WordPress. Enfin, la Store API documentée permet de raccorder une application mobile sans recréer le métier du commerce. Un développement sur mesure ne serait justifié que pour des règles de vente très spécifiques ou une charge imposant une architecture différente.
