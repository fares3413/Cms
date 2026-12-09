# Résultats Postman, HVIT Store API

Exécution finale avec Newman le 8 décembre 2026 contre `http://localhost:8080`.

| Requête | Statut attendu | Résultat |
| --- | ---: | --- |
| Produits Store API | 200 | Réussi |
| Panier et Cart-Token | 200 | Réussi |
| Ajout au panier | 201 | Réussi |
| Mise à jour du client | 200 | Réussi |
| Checkout | 200 | Réussi, commande WooCommerce créée |
| Commandes administrateur sans clé | 401 | Réussi |

Total : 6 requêtes, 13 assertions, 0 échec. La commande finale porte l’identifiant 69 et utilise uniquement des coordonnées fictives.
