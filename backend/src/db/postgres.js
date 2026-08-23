/**
 * Module de base de donnees PostgreSQL.
 *
 * Adapter qui fournit la meme interface que le module SQLite (all, get, run)
 * mais utilise pg (node-postgres) pour se connecter a Supabase.
 *
 * Les requetes utilisent les placeholders $1, $2, etc. (syntaxe PostgreSQL).
 * Ce module convertit automatiquement les ? en $N pour compatibilite.
 *
 * Utilisation :
 *   const db = require('./db');
 *   const results = await db.all('SELECT * FROM clients');
 *   await db.run('INSERT INTO clients (...) VALUES ($1, $2)', [...]);
 */

const { Pool } = require('pg');
const config = require('../config');

let pool = null;

/**
 * Initialise la connexion PostgreSQL.
 */
async function initDatabase() {
  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL n est pas definie. Impossible de se connecter a PostgreSQL.');
  }

  pool = new Pool({
    connectionString: config.DATABASE_URL,
    ssl: config.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  // Tester la connexion
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
  } finally {
    client.release();
  }

  return pool;
}

/**
 * Convertit les placeholders ? en $1, $2, etc.
 * PostgreSQL utilise $N, SQLite utilise ?.
 */
function convertPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

/**
 * Execute une requete SELECT et retourne toutes les lignes.
 */
async function all(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);
  return result.rows;
}

/**
 * Execute une requete SELECT et retourne la premiere ligne.
 */
async function get(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);
  return result.rows[0] || null;
}

/**
 * Execute une requete INSERT/UPDATE/DELETE.
 * Retourne { changes, lastID } pour compatibilite avec l'ancien API.
 */
async function run(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);
  return {
    changes: result.rowCount,
    lastID: result.rows[0]?.id || null,
  };
}

/**
 * Execute plusieurs requetes SQL (pour le schema).
 */
async function exec(sql) {
  await pool.query(sql);
}

/**
 * Retourne l'etat de la connexion.
 */
function isConnected() {
  return pool !== null;
}

/**
 * Ferme proprement le pool de connexions.
 */
async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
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
