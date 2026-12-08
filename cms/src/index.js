'use strict';

/**
 * Au démarrage :
 *  1. ouvre en lecture publique les fiches produit et l'accueil (l'app n'a
 *     besoin d'aucun jeton : elle ne fait que lire) ;
 *  2. crée le contenu de départ s'il n'existe pas encore. Les fiches sont
 *     reliées aux produits WooCommerce par leur SKU.
 *
 * Tout est idempotent : on peut redémarrer Strapi autant de fois qu'on veut,
 * et les modifications faites dans l'admin ne sont jamais écrasées.
 */

const PUBLIC_ACTIONS = [
  'api::fiche.fiche.find',
  'api::fiche.fiche.findOne',
  'api::accueil.accueil.find',
];

const FICHES = [
  {
    sku: 'CAF-ETH',
    origine: 'Yirgacheffe, Éthiopie · 1 900 m',
    notes: 'Jasmin, bergamote, pêche blanche',
    intensite: 2,
    preparation: 'Filtre V60 : 15 g pour 250 ml d’eau à 93 °C, 3 min.',
    histoire:
      'Cultivé à l’ombre par de petites coopératives, lavé à l’eau de source puis séché sur lits surélevés.',
  },
  {
    sku: 'CAF-COL',
    origine: 'Huila, Colombie · 1 700 m',
    notes: 'Caramel, pomme rouge, cacao',
    intensite: 3,
    preparation: 'Cafetière à piston : 30 g pour 500 ml, 4 min avant de presser.',
    histoire:
      'Récolté à la main sur les pentes volcaniques du sud de la Colombie, en deux passages par saison.',
  },
  {
    sku: 'CAF-BRE',
    origine: 'Cerrado, Brésil · 1 100 m',
    notes: 'Noisette, chocolat au lait',
    intensite: 4,
    preparation: 'Moka ou espresso : mouture fine, 18 g pour 36 g en tasse.',
    histoire:
      'Un café nature, séché dans la cerise : rond, doux, parfait pour le lait.',
  },
  {
    sku: 'CAF-ESP',
    origine: 'Assemblage Brésil et Inde',
    notes: 'Cacao amer, épices, crème épaisse',
    intensite: 5,
    preparation: 'Espresso : 18 g, 25 à 30 s d’extraction, eau à 92 °C.',
    histoire:
      'Notre assemblage de la maison, torréfié plus longtemps pour tenir tête au lait.',
  },
  {
    sku: 'THE-SEN',
    origine: 'Shizuoka, Japon',
    notes: 'Herbe fraîche, algue, umami',
    intensite: 2,
    preparation: '3 g pour 200 ml à 70 °C, 1 min. Deuxième infusion possible.',
    histoire:
      'Des feuilles étuvées à la vapeur dès la cueillette pour garder leur vert vif.',
  },
  {
    sku: 'THE-EAR',
    origine: 'Darjeeling et Calabre',
    notes: 'Bergamote, agrumes confits',
    intensite: 3,
    preparation: '3 g pour 250 ml à 90 °C, 3 à 4 min.',
    histoire:
      'Un thé noir bio parfumé à l’huile essentielle de bergamote de Calabre.',
  },
  {
    sku: 'INF-VER',
    origine: 'Drôme, France',
    notes: 'Verveine citronnée, menthe poivrée',
    intensite: 1,
    preparation: '2 g pour 250 ml à 95 °C, 5 à 7 min. Sans théine.',
    histoire: 'Plantes cueillies et séchées à la ferme, sans arôme ajouté.',
  },
  {
    sku: 'ACC-PIS',
    origine: 'Verre borosilicate et inox',
    notes: 'Pour 4 à 8 tasses',
    preparation: 'Rincez à l’eau chaude avant chaque usage pour garder le café chaud.',
    histoire: 'Le geste le plus simple pour un café plein en bouche.',
  },
  {
    sku: 'ACC-MOU',
    origine: 'Meules coniques en céramique',
    notes: 'Mouture réglable, de l’espresso au piston',
    preparation: 'Moulez juste avant l’infusion : les arômes partent en 15 min.',
    histoire: 'Silencieux, sans électricité, il se range dans un sac de voyage.',
  },
  {
    sku: 'ACC-MUG',
    origine: 'Inox double paroi',
    notes: 'Garde au chaud 6 h, au froid 12 h',
    preparation: 'Lavage à la main conseillé pour préserver le revêtement.',
    histoire: 'Le compagnon des trajets du matin.',
  },
];

const ACCUEIL = {
  titre: 'Arrivage d’Éthiopie',
  texte:
    'Un Yirgacheffe lavé aux notes de jasmin et de pêche blanche. Torréfié cette semaine, en quantité limitée.',
  skuVedette: 'CAF-ETH',
};

async function openPublicRead(strapi) {
  const role = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!role) return;
  const permissions = strapi.db.query('plugin::users-permissions.permission');
  for (const action of PUBLIC_ACTIONS) {
    const exists = await permissions.findOne({ where: { action, role: role.id } });
    if (!exists) await permissions.create({ data: { action, role: role.id } });
  }
}

async function seed(strapi) {
  const fiches = strapi.documents('api::fiche.fiche');
  for (const fiche of FICHES) {
    const exists = await fiches.findFirst({ filters: { sku: fiche.sku } });
    if (!exists) await fiches.create({ data: fiche });
  }
  const accueil = strapi.documents('api::accueil.accueil');
  if (!(await accueil.findFirst())) await accueil.create({ data: ACCUEIL });
}

module.exports = {
  register() {},

  async bootstrap({ strapi }) {
    await openPublicRead(strapi);
    await seed(strapi);
  },
};
