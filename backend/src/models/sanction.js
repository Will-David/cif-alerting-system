/**
 * Model Sanctions -- CIF Alerting System.
 */

const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db');
const matching = require('../services/matching');

/**
 * Transforme une ligne brute DB en objet sanction propre.
 */
function formatSanction(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    aliases: typeof row.aliases === 'string' ? JSON.parse(row.aliases || '[]') : row.aliases || [],
    type: row.type || 'person',
    country: row.country || null,
    list_source: row.list_source,
    reason: row.reason || null,
    status: row.status || 'active',
    added_at: row.added_at,
    updated_at: row.updated_at,
  };
}

/**
 * Trouve une sanction par son ID.
 */
async function findById(id) {
  const row = await get('SELECT * FROM sanctions WHERE id = ?', [id]);
  return formatSanction(row);
}

/**
 * Liste les sanctions avec pagination et filtres.
 */
async function findAll({ page = 1, limit = 50, type = null, status = null } = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  const whereClauses = [];
  const params = [];

  if (type) { whereClauses.push('type = ?'); params.push(type); }
  if (status) { whereClauses.push('status = ?'); params.push(status); }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const countRow = await get(`SELECT COUNT(*) as total FROM sanctions ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  const rows = await all(
    `SELECT * FROM sanctions ${where} ORDER BY name ASC LIMIT ? OFFSET ?`,
    [...params, maxLimit, offset]
  );

  return {
    sanctions: rows.map(formatSanction),
    pagination: { page, limit: maxLimit, total, pages },
  };
}

/**
 * Verifie un nom contre la liste de sanctions.
 */
async function checkName(name, threshold = 0.80) {
  const sanctionsList = await all('SELECT * FROM sanctions WHERE status = ?', ['active']);
  return matching.checkClient(name, sanctionsList, threshold);
}

/**
 * Cree une sanction.
 */
async function create({
  name,
  aliases = [],
  type = 'person',
  country = null,
  list_source,
  reason = null,
}) {
  const id = uuidv4();
  const now = new Date().toISOString();

  await run(`
    INSERT INTO sanctions (id, name, aliases, type, country, list_source, reason, status, added_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `, [id, name, JSON.stringify(aliases), type, country, list_source, reason, now, now]);

  return findById(id);
}

/**
 * Synchronise la liste de sanctions (placeholder).
 */
async function sync() {
  const countRow = await get('SELECT COUNT(*) as count FROM sanctions WHERE status = ?', ['active']);
  return {
    synced: true,
    count: countRow?.count || 0,
    synced_at: new Date().toISOString(),
  };
}

module.exports = {
  formatSanction,
  findById,
  findAll,
  checkName,
  create,
  sync,
};
