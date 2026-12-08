'use strict';

/**
 * Au démarrage :
 *  1. ouvre en lecture publique les fiches produit et l'accueil (l'app n'a
 *     besoin d'aucun jeton : elle ne fait que lire) ;
 *  2. retire les fiches de l'ancien catalogue (café et thé) ;
 *  3. crée le contenu de départ s'il n'existe pas encore. Les fiches sont
 *     reliées aux produits WooCommerce HVIT par leur SKU.
 *
 * Tout est idempotent : on peut redémarrer Strapi autant de fois qu'on veut,
 * et les modifications faites dans l'admin ne sont jamais écrasées.
 */

const PUBLIC_ACTIONS = [
  'api::fiche.fiche.find',
  'api::fiche.fiche.findOne',
  'api::accueil.accueil.find',
];

/** SKU de l'ancien catalogue café/thé, retirés au démarrage. */
const ANCIENS_SKUS = [
  'CAF-ETH', 'CAF-COL', 'CAF-BRE', 'CAF-ESP', 'THE-SEN',
  'THE-EAR', 'INF-VER', 'ACC-PIS', 'ACC-MOU', 'ACC-MUG',
];

const FICHES = [
  {
    sku: 'HV-JKT-001',
    fabrication: 'Dessinée à Oslo · confectionnée au Portugal',
    matiere: 'Fausse fourrure blanche, doublure coton',
    chaleur: 5,
    entretien: 'Nettoyage à sec. Brosser à rebrousse-poil pour regonfler la fourrure.',
    histoire: 'La pièce qui a lancé HVIT : un volume sculptural pensé pour les hivers de Scandinavie.',
  },
  {
    sku: 'HV-BTM-001',
    fabrication: 'Dessiné à Oslo · confectionné en Lituanie',
    matiere: 'Nylon matelassé, ouatine recyclée',
    chaleur: 3,
    entretien: 'Lavage à 30 °C sur l’envers, séchage à plat.',
    histoire: 'Un cargo technique aux poches de cuisse fonctionnelles, coupé ample pour superposer.',
  },
  {
    sku: 'HV-FTW-001',
    fabrication: 'Dessinées à Oslo · montées au Portugal',
    matiere: 'Fausse fourrure, semelle caoutchouc',
    chaleur: 5,
    entretien: 'Brosse douce à sec, imperméabilisant avant la première sortie.',
    histoire: 'Des bottes hautes et franches, faites pour la neige autant que pour la ville.',
  },
  {
    sku: 'HV-JKT-002',
    fabrication: 'Dessinée à Oslo · confectionnée au Portugal',
    matiere: 'Fausse fourrure noire à poils longs, doublure coton',
    chaleur: 5,
    entretien: 'Nettoyage à sec uniquement.',
    histoire: 'La version nuit de la veste signature : même volume, silhouette plus graphique.',
  },
  {
    sku: 'HV-GIL-001',
    fabrication: 'Dessiné à Oslo · confectionné au Portugal',
    matiere: 'Fausse fourrure grise, dos en jersey',
    chaleur: 3,
    entretien: 'Nettoyage à sec. Suspendre sur un cintre large.',
    histoire: 'Une couche sans manches qui se porte sur une maille ou sous une coque technique.',
  },
  {
    sku: 'HV-JKT-003',
    fabrication: 'Dessinée à Oslo · confectionnée en Estonie',
    matiere: 'Coque déperlante, empiècements en fausse fourrure',
    chaleur: 4,
    entretien: 'Lavage délicat à 30 °C, sans assouplissant.',
    histoire: 'Le croisement entre la fourrure HVIT et les proportions d’une veste d’expédition.',
  },
  {
    sku: 'HV-JKT-004',
    fabrication: 'Dessinée à Oslo · confectionnée en Estonie',
    matiere: 'Polyamide technique trois couches',
    chaleur: 2,
    entretien: 'Lavage à 30 °C, réactiver la déperlance au sèche-linge doux.',
    histoire: 'Une coque légère pour les jours de pluie froide, assez large pour un sweat.',
  },
  {
    sku: 'HV-BTM-002',
    fabrication: 'Dessiné à Oslo · confectionné en Lituanie',
    matiere: 'Toile matelassée, genoux articulés',
    chaleur: 4,
    entretien: 'Lavage à 30 °C, ne pas repasser les coutures matelassées.',
    histoire: 'Le pantalon d’hiver du quotidien : chaud, pratique, coupe unisexe.',
  },
  {
    sku: 'HV-BTM-003',
    fabrication: 'Dessiné à Oslo · confectionné au Portugal',
    matiere: 'Laine mélangée, tombé fluide',
    chaleur: 2,
    entretien: 'Nettoyage à sec ou lavage main à froid.',
    histoire: 'Une jambe très large pour équilibrer les volumes des vestes en fourrure.',
  },
  {
    sku: 'HV-FTW-002',
    fabrication: 'Dessinées à Oslo · montées au Portugal',
    matiere: 'Fausse fourrure, doublure polaire, semelle crantée',
    chaleur: 4,
    entretien: 'Brosse douce à sec, laisser sécher loin d’un radiateur.',
    histoire: 'La botte Yeti en version courte, plus facile à porter au quotidien.',
  },
  {
    sku: 'HV-FTW-003',
    fabrication: 'Dessinées à Oslo · montées au Portugal',
    matiere: 'Fausse fourrure, semelle plateforme allégée',
    chaleur: 5,
    entretien: 'Brosse douce à sec, imperméabilisant chaque saison.',
    histoire: 'Une plateforme sculpturale qui reste confortable bien au-delà du studio.',
  },
  {
    sku: 'HV-JKT-VAR',
    fabrication: 'Dessinée à Oslo · confectionnée au Portugal',
    matiere: 'Fausse fourrure, au choix blanche ou noire',
    chaleur: 5,
    entretien: 'Nettoyage à sec uniquement.',
    histoire: 'La veste signature à composer : choisissez la taille et la couleur.',
  },
];

const ACCUEIL = {
  titre: 'Collection hiver HVIT',
  texte:
    'Fausse fourrure, volumes sculpturaux et pièces techniques : la garde-robe HVIT pour affronter le grand froid.',
  skuVedette: 'HV-JKT-VAR',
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
  const anciennes = await fiches.findMany({ filters: { sku: { $in: ANCIENS_SKUS } } });
  for (const f of anciennes) await fiches.delete({ documentId: f.documentId });
  for (const fiche of FICHES) {
    const exists = await fiches.findFirst({ filters: { sku: fiche.sku } });
    if (!exists) await fiches.create({ data: fiche });
  }

  const accueil = strapi.documents('api::accueil.accueil');
  const current = await accueil.findFirst();
  if (!current) await accueil.create({ data: ACCUEIL });
  else if (ANCIENS_SKUS.includes(current.skuVedette)) {
    await accueil.update({ documentId: current.documentId, data: ACCUEIL });
  }
}

module.exports = {
  register() {},

  async bootstrap({ strapi }) {
    await openPublicRead(strapi);
    await seed(strapi);
  },
};
