/**
 * Model Declaration -- CIF Alerting System.
 */

const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db');

/**
 * Transforme une ligne brute DB en objet declaration propre.
 */
function formatDeclaration(row) {
  if (!row) return null;
  return {
    id: row.id,
    alert_id: row.alert_id,
    client_id: row.client_id,
    client_name: row.client_name || null,
    alert_risk_level: row.alert_risk_level || null,
    content: row.content,
    format: row.format || 'central',
    status: row.status,
    submitted_at: row.submitted_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Trouve une declaration par son ID.
 */
async function findById(id) {
  const row = await get('SELECT * FROM declarations WHERE id = ?', [id]);
  if (!row) return null;
  const decl = formatDeclaration(row);

  if (!decl.client_name && row.client_id) {
    const client = await get('SELECT first_name, last_name FROM clients WHERE id = ?', [row.client_id]);
    if (client) decl.client_name = `${client.first_name} ${client.last_name}`;
  }
  if (!decl.alert_risk_level && row.alert_id) {
    const alert = await get('SELECT risk_level FROM alerts WHERE id = ?', [row.alert_id]);
    if (alert) decl.alert_risk_level = alert.risk_level;
  }
  return decl;
}

/**
 * Liste les declarations avec pagination et filtres.
 */
async function findAll({ page = 1, limit = 20, status = null } = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  const whereClauses = [];
  const params = [];

  if (status) { whereClauses.push('d.status = ?'); params.push(status); }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const countRow = await get(`SELECT COUNT(*) as total FROM declarations d ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  const rows = await all(`
    SELECT d.*, c.first_name || ' ' || c.last_name as client_name, a.risk_level as alert_risk_level
    FROM declarations d
    LEFT JOIN clients c ON d.client_id = c.id
    LEFT JOIN alerts a ON d.alert_id = a.id
    ${where}
    ORDER BY d.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, maxLimit, offset]);

  return {
    declarations: rows.map(formatDeclaration),
    pagination: { page, limit: maxLimit, total, pages },
  };
}

/**
 * Cree une declaration.
 */
async function create({ alert_id, client_id, content, format = 'central' }) {
  const id = uuidv4();
  const now = new Date().toISOString();

  await run(`
    INSERT INTO declarations (id, alert_id, client_id, content, format, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)
  `, [id, alert_id, client_id, content, format, now, now]);

  return findById(id);
}

/**
 * Met a jour le contenu d'une declaration.
 */
async function update(id, { content, notes = null }) {
  const existing = await get('SELECT * FROM declarations WHERE id = ?', [id]);
  if (!existing) return null;

  await run(`
    UPDATE declarations SET content = ?, updated_at = ? WHERE id = ?
  `, [content || existing.content, new Date().toISOString(), id]);

  return findById(id);
}

/**
 * Soumet une declaration.
 */
async function submit(id) {
  const now = new Date().toISOString();
  await run(`
    UPDATE declarations SET status = 'submitted', submitted_at = ?, updated_at = ? WHERE id = ?
  `, [now, now, id]);
  return findById(id);
}

module.exports = {
  formatDeclaration,
  findById,
  findAll,
  create,
  update,
  submit,
};
