/**
 * Module de base de donnees SQLite.
 *
 * Utilise sql.js (SQLite compile en WebAssembly, pur JavaScript).
 * Pas de compilation native requise.
 *
 * Le fichier de base est stocke a config.DB_PATH.
 * La base est sauvegardee sur disque a la fin des transactions
 * et a intervalle regulier pendant les operations d'ecriture.
 *
 * Utilisation :
 *   const db = require('./db');
 *   const results = db.all('SELECT * FROM clients');
 *   db.run('INSERT INTO clients (...) VALUES (?)', [...]);
 */

const initSqlJs = require('sql.js/dist/sql-asm.js');
const fs = require('fs');
const path = require('path');
const config = require('../config');

let db = null;
let saveTimeout = null;

/**
 * Initialise la base de donnees et cree le schema.
 * Doit etre appele au demarrage du serveur.
 */
async function initDatabase() {
  const SQL = await initSqlJs();

  // Creer le dossier data s'il n'existe pas
  const dbDir = path.dirname(config.DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Charger la base existante ou en creer une nouvelle
  if (fs.existsSync(config.DB_PATH)) {
    const fileBuffer = fs.readFileSync(config.DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Creer le schema
  createSchema();

  return db;
}

/**
 * Cree toutes les tables et index.
 */
function createSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      date_of_birth TEXT,
      national_id TEXT UNIQUE,
      phone TEXT,
      address TEXT,
      account_numbers TEXT NOT NULL DEFAULT '[]',
      is_pep INTEGER NOT NULL DEFAULT 0,
      pep_function TEXT,
      risk_level TEXT NOT NULL DEFAULT 'low',
      risk_score INTEGER NOT NULL DEFAULT 0,
      total_balance INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_clients_risk ON clients(risk_level);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_clients_pep ON clients(is_pep);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(last_name, first_name);`);

  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      account_number TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('deposit', 'withdrawal', 'transfer')),
      amount INTEGER NOT NULL CHECK(amount > 0),
      currency TEXT NOT NULL DEFAULT 'FCFA',
      date TEXT NOT NULL,
      branch TEXT,
      description TEXT,
      is_suspicious INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_client ON transactions(client_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_suspicious ON transactions(is_suspicious);`);

  db.run(`
    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      transaction_id TEXT,
      risk_level TEXT NOT NULL CHECK(risk_level IN ('low', 'medium', 'high')),
      risk_score INTEGER NOT NULL CHECK(risk_score BETWEEN 0 AND 100),
      rules_triggered TEXT NOT NULL DEFAULT '[]',
      rules_detail TEXT NOT NULL DEFAULT '[]',
      justification TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending', 'confirmed', 'rejected', 'filed')),
      notes TEXT,
      reviewed_at TEXT,
      reviewed_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_risk ON alerts(risk_level);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_client ON alerts(client_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);`);

  db.run(`
    CREATE TABLE IF NOT EXISTS declarations (
      id TEXT PRIMARY KEY,
      alert_id TEXT NOT NULL,
      client_id TEXT NOT NULL,
      content TEXT NOT NULL,
      format TEXT NOT NULL DEFAULT 'central',
      status TEXT NOT NULL DEFAULT 'draft'
        CHECK(status IN ('draft', 'ready', 'submitted')),
      submitted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_declarations_status ON declarations(status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_declarations_alert ON declarations(alert_id);`);

  db.run(`
    CREATE TABLE IF NOT EXISTS sanctions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      aliases TEXT,
      type TEXT NOT NULL DEFAULT 'person',
      country TEXT,
      list_source TEXT NOT NULL,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_sanctions_name ON sanctions(name);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_sanctions_status ON sanctions(status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_sanctions_type ON sanctions(type);`);

  db.run(`
    CREATE TABLE IF NOT EXISTS rules_config (
      id TEXT PRIMARY KEY,
      rule_name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      weight INTEGER NOT NULL DEFAULT 10,
      threshold_value INTEGER,
      threshold_period_hours INTEGER,
      config TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

/**
 * Sauvegarde la base de donnees sur disque.
 * Debounce : attend 100ms avant de sauvegarder pour grouper les ecritures.
 */
function saveDatabase() {
  if (!db) return;
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(config.DB_PATH, buffer);
  }, 100);
}

/**
 * Sauvegarde immediatement la base (sans debounce).
 * Utile avant de fermer le serveur ou apres un batch d'insertions.
 */
function saveDatabaseImmediate() {
  if (!db) return;
  if (saveTimeout) clearTimeout(saveTimeout);
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(config.DB_PATH, buffer);
}

/**
 * Execute une requete SELECT et retourne toutes les lignes.
 */
function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Execute une requete SELECT et retourne la premiere ligne.
 */
function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let row = null;
  if (stmt.step()) {
    row = stmt.getAsObject();
  }
  stmt.free();
  return row;
}

/**
 * Execute une requete INSERT/UPDATE/DELETE.
 * Debounce la sauvegarde sur disque.
 */
function run(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
}

/**
 * Execute plusieurs requetes.
 * Sauvegarde immediatement a la fin.
 */
function exec(sql) {
  db.run(sql);
  saveDatabaseImmediate();
}

/**
 * Retourne l'etat de la connexion.
 */
function isConnected() {
  return db !== null;
}

/**
 * Ferme proprement la base de donnees.
 */
function closeDatabase() {
  if (saveTimeout) clearTimeout(saveTimeout);
  if (db) {
    saveDatabaseImmediate();
    db.close();
    db = null;
  }
}

module.exports = {
  initDatabase,
  saveDatabase,
  saveDatabaseImmediate,
  all,
  get,
  run,
  exec,
  isConnected,
  closeDatabase,
};
