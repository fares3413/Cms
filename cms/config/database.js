/** @import { Core } from '@strapi/strapi' */

const path = require('path');

/**
 * Le CMS du projet n'utilise que SQLite : la base est un fichier local
 * (cms/.tmp/data.db), sans serveur ni identifiants.
 *
 * @returns {Core.Config.Database}
 */
module.exports = ({ env }) => ({
  connection: {
    client: 'sqlite',
    connection: {
      filename: path.join(__dirname, '..', env('DATABASE_FILENAME', '.tmp/data.db')),
    },
    useNullAsDefault: true,
    acquireConnectionTimeout: env.int('DATABASE_CONNECTION_TIMEOUT', 60000),
  },
});
