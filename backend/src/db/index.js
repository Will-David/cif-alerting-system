/**
 * Module de base de donnees -- adapteur.
 *
 * Si DATABASE_URL est defini, utilise PostgreSQL (Supabase).
 * Sinon, utilise sql.js (SQLite local).
 *
 * Les deux options fournissent la meme interface :
 *   all(sql, params), get(sql, params), run(sql, params), exec(sql)
 *
 * En PostgreSQL, les operations sont asynchrones (retournent des Promises).
 * En SQLite, elles sont synchrones. Pour la compatibilite, toutes les
 * fonctions retournent toujours des Promises.
 */

const config = require('../config');

let dbModule = null;

/**
 * Initialise le bon module de base de donnees.
 */
async function initDatabase() {
  if (config.DATABASE_URL) {
    // PostgreSQL pour la production (Supabase)
    console.log('[DB] Connexion a PostgreSQL...');
    dbModule = require('./postgres');
    await dbModule.initDatabase();
    console.log('[DB] Connecte a PostgreSQL');
  } else {
    // SQLite pour le developpement local
    console.log('[DB] Utilisation de SQLite local...');
    dbModule = require('./sqlite');
    await dbModule.initDatabase();
    console.log('[DB] Connecte a SQLite');
  }
  return dbModule;
}

/**
 * Execute une requete SELECT et retourne toutes les lignes.
 */
async function all(sql, params = []) {
  return dbModule.all(sql, params);
}

/**
 * Execute une requete SELECT et retourne la premiere ligne.
 */
async function get(sql, params = []) {
  return dbModule.get(sql, params);
}

/**
 * Execute une requete INSERT/UPDATE/DELETE.
 */
async function run(sql, params = []) {
  return dbModule.run(sql, params);
}

/**
 * Execute plusieurs requetes SQL.
 */
async function exec(sql) {
  return dbModule.exec(sql);
}

/**
 * Retourne l'etat de la connexion.
 */
function isConnected() {
  return dbModule !== null && dbModule.isConnected();
}

/**
 * Ferme la base de donnees.
 */
async function closeDatabase() {
  if (dbModule) {
    await dbModule.closeDatabase();
    dbModule = null;
  }
}

module.exports = {
  initDatabase,
  all,
  get,
  run,
  exec,
  isConnected,
  closeDatabase,
};
