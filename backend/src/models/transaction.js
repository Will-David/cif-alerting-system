/**
 * Model Transaction -- CIF Alerting System.
 */

const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db');

/**
 * Transforme une ligne brute DB en objet transaction propre.
 */
function formatTransaction(row) {
  if (!row) return null;
  return {
    id: row.id,
    client_id: row.client_id,
    account_number: row.account_number,
    type: row.type,
    amount: row.amount,
    currency: row.currency || 'FCFA',
    date: row.date,
    branch: row.branch || null,
    description: row.description || null,
    is_suspicious: row.is_suspicious === true || row.is_suspicious === 1,
    created_at: row.created_at,
  };
}

/**
 * Trouve une transaction par son ID.
 */
async function findById(id) {
  const row = await get('SELECT * FROM transactions WHERE id = ?', [id]);
  return formatTransaction(row);
}

/**
 * Liste les transactions avec pagination et filtres.
 */
async function findAll({
  page = 1,
  limit = 20,
  client_id = null,
  type = null,
  min_amount = null,
  max_amount = null,
  date_from = null,
  date_to = null,
} = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  const whereClauses = [];
  const params = [];

  if (client_id) { whereClauses.push('client_id = ?'); params.push(client_id); }
  if (type) { whereClauses.push('type = ?'); params.push(type); }
  if (min_amount !== null) { whereClauses.push('amount >= ?'); params.push(min_amount); }
  if (max_amount !== null) { whereClauses.push('amount <= ?'); params.push(max_amount); }
  if (date_from) { whereClauses.push('date >= ?'); params.push(date_from); }
  if (date_to) { whereClauses.push('date <= ?'); params.push(date_to); }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const countRow = await get(`SELECT COUNT(*) as total FROM transactions ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  const rows = await all(
    `SELECT * FROM transactions ${where} ORDER BY date DESC LIMIT ? OFFSET ?`,
    [...params, maxLimit, offset]
  );

  return {
    transactions: rows.map(formatTransaction),
    pagination: { page, limit: maxLimit, total, pages },
  };
}

/**
 * Cree une nouvelle transaction.
 */
async function create({
  client_id,
  account_number,
  type,
  amount,
  currency = 'FCFA',
  date = null,
  branch = null,
  description = null,
}) {
  const id = uuidv4();
  const txDate = date || new Date().toISOString();
  const now = new Date().toISOString();

  await run(`
    INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `, [id, client_id, account_number, type, amount, currency, txDate, branch, description, now]);

  return findById(id);
}

/**
 * Marque une transaction comme suspecte.
 */
async function markSuspicious(id) {
  await run('UPDATE transactions SET is_suspicious = 1 WHERE id = ?', [id]);
  return findById(id);
}

/**
 * Recupere les transactions d'un client.
 */
async function findByClientId(clientId, options = {}) {
  return findAll({ ...options, client_id: clientId });
}

module.exports = {
  formatTransaction,
  findById,
  findAll,
  create,
  markSuspicious,
  findByClientId,
};
