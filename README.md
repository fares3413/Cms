# HVIT — boutique WordPress + WooCommerce

HVIT est une boutique **fictive** de streetwear hivernal (fausse fourrure, pièces
techniques) entre Oslo et Paris. Le projet couvre le catalogue, la vente, la
Store API, la sauvegarde et la restauration dans Docker. En bonus, l'application
Flutter du projet précédent est branchée sur la boutique, avec un CMS Strapi
pour les contenus éditoriaux.

Tous les noms, adresses et e-mails sont fictifs (`example.test`).

## Contenu du dépôt

```
├─ README.md               ce fichier : lancement, captures, sources des images
├─ NOTE.md                 partie 1 : note de cadrage
├─ charte/                 logo (SVG transparent) et charte HVIT
├─ theme/                  thème HVIT Commerce exporté
├─ api/                    collection Postman, environnement, résultats des tests
├─ docker-compose.yml      mariadb + wordpress + cli (+ mailpit)
├─ scripts/                sauvegarde.sh, restauration.sh, replace-catalog.php
├─ sauvegardes/            sauvegarde de démonstration (base + médias)
├─ captures/               captures d'écran
├─ .env.example            noms des variables, sans valeurs
├─ lib/ test/ android/ web/  bonus : application Flutter
└─ cms/                    bonus : CMS Strapi (fiches produit, bandeau)
```

## Relancer la boutique (Docker)

Prérequis : Docker Desktop.

```bash
cp .env.example .env        # puis remplir les valeurs (jamais commitées)
sh scripts/restauration.sh
```

Le script démarre les conteneurs, importe `sauvegardes/base-2026-12-08.sql`,
installe WooCommerce, restaure les médias et définit le mot de passe du compte
administrateur à partir de `WP_ADMIN_PASSWORD` (la sauvegarde versionnée ne
contient aucun mot de passe, ni même son empreinte).

- Boutique : http://localhost:8080
- Mailpit (e-mails de commande) : http://localhost:8025

Pour restaurer une sauvegarde venant d'une autre adresse :

```bash
BACKUP_DATE=2026-12-08 SOURCE_URL=http://ecom-project.local sh scripts/restauration.sh
```

## Captures

| Accueil | Fiche produit | Panier |
|---|---|---|
| ![Accueil](captures/accueil.png) | ![Fiche produit](captures/produit.png) | ![Panier](captures/panier.png) |

| Commande | Téléphone (390 px) | Boutique dans Docker |
|---|---|---|
| ![Commande](captures/commande.png) | ![Téléphone](captures/mobile-390px.png) | ![Docker](captures/boutique.png) |

Autres : [e-mail de commande dans Mailpit](captures/mailpit-email.png),
[tests Postman](captures/postman-tests.png),
[fiche produit à 390 px](captures/produit-mobile-390px.png).

## Identité

Palette : noir `#000000`, blanc `#FFFFFF`, gris arctique `#F3F3F1`. Titres en
Archivo Black, textes en Archivo. Vouvoiement dans les informations
transactionnelles. Le logo et la charte sont dans `charte/`.

Le thème **HVIT Commerce** (`theme/`) est un thème WordPress classique (PHP),
avec des surcharges WooCommerce pour la fiche produit et le panier.

## Catalogue et vente

- 12 produits dans 3 catégories : Jackets, Bottoms, Footwear.
- Chaque produit a une UGS, une image, un prix TTC et un stock géré.
- Produit variable : **Shag Fur Jacket Custom**, 2 attributs (taille, couleur),
  3 variations avec chacune son prix, son UGS et son stock.
- Promotion : **Quilted Cargo Trousers**, 168 € au lieu de 210 €, pendant 30 jours.
- Rupture volontaire : **Studio Wide Trousers**.
- Prix en euros TTC, TVA française à 20 %.
- Zone de livraison France : livraison forfaitaire et livraison gratuite.
- Code promo `HVIT10` : 10 % à partir de 150 €.
- Pages : mentions légales, conditions générales de vente, politique de confidentialité.

`scripts/replace-catalog.php` recrée ce catalogue sur n'importe quel site
WordPress (il met les anciens produits à la corbeille et ne touche ni aux
taxes, ni à la livraison, ni aux pages).

### Paiements (mode test uniquement)

- Virement bancaire WooCommerce activé.
- Passerelle WooCommerce Stripe installée : seules des clés **de test** se
  saisissent dans l'administration WordPress, jamais dans le dépôt.

## API et Postman

Collection : `api/boutique.postman_collection.json`, variable `baseUrl`, un
test par requête. Résultats : `api/TEST-RESULTS.md` (6 requêtes, 13 assertions,
0 échec).

```bash
npx newman run api/boutique.postman_collection.json -e api/boutique.postman_environment.json
```

En-têtes envoyés et reçus, requête par requête :

- `GET /wp-json/wc/store/v1/products` n'envoie aucune authentification ; la
  réponse 200 expose `currency_minor_unit: 2`, donc des prix en centimes.
- `GET /wp-json/wc/store/v1/cart` renvoie un en-tête `Cart-Token`, que le
  script Postman mémorise dans la variable `cartToken`.
- `POST /wp-json/wc/store/v1/cart/add-item` envoie ce `Cart-Token` dans
  l'en-tête de la requête et répond 201 avec le jeton en en-tête.
- `POST /wp-json/wc/store/v1/cart/update-customer` envoie le même `Cart-Token`
  et des coordonnées fictives pour calculer taxes et livraison.
- `POST /wp-json/wc/store/v1/checkout` envoie le même `Cart-Token` et crée une
  commande de test par virement, visible dans WooCommerce.
- `GET /wp-json/wc/v3/orders` sans clé répond 401 : c'est une bonne nouvelle,
  les commandes et les données clients ne sont pas publiques.

## Sauvegarde et restauration

`scripts/sauvegarde.sh` exporte la base avec WP-CLI et compresse les médias.
Sur un serveur, une tâche cron le lancerait chaque nuit, par exemple
`0 3 * * * cd /var/www/html && sh /opt/scripts/sauvegarde.sh /var/backups/hvit`,
puis enverrait les fichiers vers un stockage distant chiffré, jamais sur le
même disque que le site.

`scripts/restauration.sh` importe la base puis change l'adresse avec
`wp search-replace`, jamais par un chercher-remplacer dans le fichier SQL :
WordPress stocke des données sérialisées qui cassent si leur longueur change.

Une extension comme UpdraftPlus apporte la planification, l'envoi vers un
stockage distant et la restauration en un clic. En revanche, elle dépend d'un
WordPress qui démarre encore.

**Chez un hébergeur mutualisé avec cPanel**, les fichiers du thème passent par
SFTP ou le gestionnaire de fichiers, la base s'importe avec phpMyAdmin, les
identifiants vont dans `wp-config.php` et le certificat HTTPS s'active depuis
cPanel. Le mutualisé convient à une petite boutique sans équipe technique ;
Docker et WP-CLI conviennent mieux dès qu'on veut automatiser et rejouer
l'installation à l'identique.

## Sécurité

Mesures mises en place ou prévues pour la production, avec le risque couvert :

1. **Administrateur sans nom générique** (prévu : le compte de démonstration
   s'appelle encore `admin`) : limite les attaques automatisées qui visent `admin`.
2. **Double authentification** : un mot de passe volé ne suffit plus.
3. **HTTPS** : protège identifiants, paniers et commandes pendant le transit.
4. **Mises à jour automatiques de sécurité** : réduit la fenêtre d'exploitation
   des failles connues.
5. **Rôles au plus juste** : un compte éditeur ne peut pas toucher aux
   extensions ni aux réglages sensibles.
6. **Limitation des tentatives de connexion** : freine les attaques par force brute.

Dans le dépôt : aucun mot de passe ni clé (`git grep -nE "ck_|cs_|password|DB_PASSWORD"`
ne renvoie que des noms de variables vides), `.env` ignoré par Git, et la
sauvegarde de démonstration a été nettoyée de l'empreinte du mot de passe
administrateur et des jetons de session.

## Images

Les visuels proviennent de la banque d'assets fournie avec le thème HVIT pour
ce projet (`theme/assets/`). Aucun visuel n'est récupéré sur le site public
d'une marque.

## Bonus : application Flutter + Strapi

L'application Flutter lit la boutique par la **Store API** : seule l'adresse
change (`BASE_URL`, ou `lib/config.dart`). Le CMS **Strapi** (`cms/`) fournit
les contenus éditoriaux : une fiche par produit (fabrication, matière, indice
de chaleur, entretien, histoire), reliée par l'UGS, et le bandeau d'accueil.
WooCommerce reste la source du prix, du stock, du panier et des commandes.

```bash
cd cms && npm install && npm run develop      # Strapi sur http://localhost:1338
flutter pub get
flutter run --dart-define=BASE_URL=http://localhost:8080 --dart-define=CMS_URL=http://10.0.2.2:1338
flutter test
```

`10.0.2.2` est l'adresse du PC vue depuis l'émulateur Android. Sur le web, le
mu-plugin CORS du site doit autoriser l'origine de l'application.

| Fonctionnalité | Détail |
|---|---|
| Catalogue | Image, nom, prix, badge « Promo », « Rupture de stock », filtre par catégorie, pagination |
| Détail | Galerie, description, choix de la variation, fiche Strapi |
| Panier | Synchronisé avec WooCommerce par le jeton `Cart-Token` |
| Commande | `POST /checkout`, commande visible dans l'administration |
| Design | Thème clair et sombre, mise en page adaptée à la tablette |

L'application n'utilise aucune consumer key ni aucun jeton Strapi : seulement
des API publiques, avec les droits d'un simple visiteur.

| Symptôme | Solution |
|---|---|
| `Failed host lookup` | Sur un téléphone, utiliser une adresse joignable (Live Link, IP du PC), pas `*.local` |
| Erreur 401 | Ne pas utiliser `/wc/v3` : l'app utilise `/wc/store/v1` |
| Pas de fiche produit | Strapi est-il démarré ? `CMS_URL` pointe-t-il vers le port 1338 ? |
