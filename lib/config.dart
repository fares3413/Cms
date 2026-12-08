/// URL de la boutique WooCommerce (Live Link de Local, sans "/" final).
///
/// On peut la changer sans toucher au code :
///   flutter run --dart-define=BASE_URL=https://mon-live-link.example
///
/// Aucune clé (consumer key / secret) ne doit jamais figurer ici :
/// l'application utilise uniquement la Store API publique.
const baseUrl = String.fromEnvironment(
  'BASE_URL',
  defaultValue: 'https://votre-live-link.example',
);

/// URL du CMS Strapi (contenus éditoriaux : fiches de dégustation, bandeau).
///   flutter run --dart-define=CMS_URL=http://localhost:1338
/// Sur l'émulateur Android, le PC est joignable via http://10.0.2.2:1338.
/// Strapi est facultatif : sans lui, la boutique reste entièrement utilisable.
const cmsUrl = String.fromEnvironment(
  'CMS_URL',
  defaultValue: 'http://localhost:1338',
);

/// Nombre de produits chargés par page.
const productsPerPage = 10;
