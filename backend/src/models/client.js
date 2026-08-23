/**
 * Model Client -- CIF Alerting System.
 *
 * Operations CRUD et recherche sur la table clients.
 * Gere le mapping entre la base de donnees (SQLite, booleens en 0/1)
 * et l'API (booleens JS).
 *
 * Utilisation :
 *   const Client = require('./models/client');
 *   const client = Client.findById('uuid');
 *   const clients = Client.findAll({ page: 1, limit: 20 });
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../db');

/**
 * Transforme une ligne brute DB en objet client propre.
 */
function formatClient(row) {
  if (!row) return null;
  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    date_of_birth: row.date_of_birth || null,
    national_id: row.national_id || null,
    phone: row.phone || null,
    address: row.address || null,
    account_numbers: JSON.parse(row.account_numbers || '[]'),
    is_pep: row.is_pep === 1,
    pep_function: row.pep_function || null,
    risk_level: row.risk_level || 'low',
    risk_score: row.risk_score || 0,
    total_balance: row.total_balance || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Trouve un client par son ID.
 */
function findById(id) {
  const row = db.get('SELECT * FROM clients WHERE id = ?', [id]);
  return formatClient(row);
}

/**
 * Liste les clients avec pagination et filtres.
 *
 * @param {Object} options
 * @param {number} options.page - Numero de page (defaut: 1)
 * @param {number} options.limit - Resultats par page (defaut: 20, max: 100)
 * @param {string} options.search - Recherche par nom
 * @param {string} options.risk_level - Filtre par niveau de risque
 * @param {boolean} options.is_pep - Filtre PPE
 * @returns {Object} { clients: Array, pagination: Object }
 */
function findAll({ page = 1, limit = 20, search = null, risk_level = null, is_pep = null } = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  let whereClauses = [];
  let params = [];

  if (search) {
    whereClauses.push('(first_name LIKE ? OR last_name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  if (risk_level) {
    whereClauses.push('risk_level = ?');
    params.push(risk_level);
  }

  if (is_pep !== null && is_pep !== undefined) {
    whereClauses.push('is_pep = ?');
    params.push(is_pep ? 1 : 0);
  }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  // Compter le total
  const countRow = db.get(`SELECT COUNT(*) as total FROM clients ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  // Recuperer les clients
  const rows = db.all(
    `SELECT * FROM clients ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, maxLimit, offset]
  );

  return {
    clients: rows.map(formatClient),
    pagination: {
      page,
      limit: maxLimit,
      total,
      pages,
    },
  };
}

/**
 * Cree un nouveau client.
 */
function create({
  first_name,
  last_name,
  date_of_birth = null,
  national_id = null,
  phone = null,
  address = null,
  is_pep = false,
  pep_function = null,
}) {
  const id = uuidv4();
  const now = new Date().toISOString();

  db.run(`
    INSERT INTO clients (id, first_name, last_name, date_of_birth, national_id, phone, address, account_numbers, is_pep, pep_function, risk_level, risk_score, total_balance, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, 'low', 0, 0, ?, ?)
  `, [
    id,
    first_name,
    last_name,
    date_of_birth,
    national_id,
    phone,
    address,
    is_pep ? 1 : 0,
    pep_function,
    now,
    now,
  ]);

  return findById(id);
}

/**
 * Met a jour un client existant.
 */
function update(id, fields) {
  const existing = db.get('SELECT * FROM clients WHERE id = ?', [id]);
  if (!existing) return null;

  const allowed = [
    'first_name', 'last_name', 'date_of_birth', 'national_id',
    'phone', 'address', 'is_pep', 'pep_function',
  ];

  const updates = [];
  const params = [];

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      if (key === 'is_pep') {
        params.push(fields[key] ? 1 : 0);
      } else {
        params.push(fields[key]);
      }
    }
  }

  if (updates.length === 0) return findById(id);

  updates.push("updated_at = datetime('now')");
  params.push(id);

  db.run(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`, params);

  return findById(id);
}

/**
 * Met a jour le score de risque d'un client.
 */
function updateRiskScore(id, score, level) {
  db.run(
    `UPDATE clients SET risk_score = ?, risk_level = ?, updated_at = datetime('now') WHERE id = ?`,
    [score, level, id]
  );
}

/**
 * Verifie si un national_id existe deja.
 */
function findByNationalId(national_id) {
  const row = db.get('SELECT * FROM clients WHERE national_id = ?', [national_id]);
  return formatClient(row);
}

module.exports = {
  formatClient,
  findById,
  findAll,
  create,
  update,
  updateRiskScore,
  findByNationalId,
};
