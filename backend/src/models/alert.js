/**
 * Model Alert -- CIF Alerting System.
 */

const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db');

/**
 * Transforme une ligne brute DB en objet alerte propre.
 */
function formatAlert(row) {
  if (!row) return null;
  return {
    id: row.id,
    client_id: row.client_id,
    client_name: row.client_name || null,
    transaction_id: row.transaction_id || null,
    risk_level: row.risk_level,
    risk_score: row.risk_score,
    rule_triggered: row.rule_triggered || null,
    rules_detail: typeof row.rules_detail === 'string'
      ? JSON.parse(row.rules_detail || '[]')
      : row.rules_detail || [],
    justification: row.justification,
    status: row.status,
    notes: row.notes || null,
    reviewed_at: row.reviewed_at || null,
    reviewed_by: row.reviewed_by || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Trouve une alerte par son ID.
 */
async function findById(id) {
  const row = await get('SELECT * FROM alerts WHERE id = ?', [id]);
  if (!row) return null;
  const alert = formatAlert(row);
  if (!alert.client_name && row.client_id) {
    const client = await get('SELECT first_name, last_name FROM clients WHERE id = ?', [row.client_id]);
    if (client) alert.client_name = `${client.first_name} ${client.last_name}`;
  }
  return alert;
}

/**
 * Liste les alertes avec pagination et filtres.
 */
async function findAll({
  page = 1,
  limit = 20,
  risk_level = null,
  status = null,
  client_id = null,
  rule = null,
} = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  const whereClauses = [];
  const params = [];

  if (risk_level) { whereClauses.push('a.risk_level = ?'); params.push(risk_level); }
  if (status) { whereClauses.push('a.status = ?'); params.push(status); }
  if (client_id) { whereClauses.push('a.client_id = ?'); params.push(client_id); }
  if (rule) { whereClauses.push('a.rules_triggered LIKE ?'); params.push(`%"${rule}"%`); }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const countRow = await get(`SELECT COUNT(*) as total FROM alerts a ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  const rows = await all(`
    SELECT a.*, c.first_name || ' ' || c.last_name as client_name
    FROM alerts a
    LEFT JOIN clients c ON a.client_id = c.id
    ${where}
    ORDER BY a.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, maxLimit, offset]);

  const statsRow = await get(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
      SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) as filed
    FROM alerts
  `, []);

  return {
    alerts: rows.map(formatAlert),
    pagination: { page, limit: maxLimit, total, pages },
    stats: {
      pending: statsRow?.pending || 0,
      confirmed: statsRow?.confirmed || 0,
      rejected: statsRow?.rejected || 0,
      total: statsRow?.total || 0,
    },
  };
}

/**
 * Cree une alerte.
 */
async function create({
  client_id,
  transaction_id = null,
  risk_level,
  risk_score,
  rulesTriggered = [],
  rulesDetail = [],
  justification,
}) {
  const id = uuidv4();
  const now = new Date().toISOString();

  await run(`
    INSERT INTO alerts (id, client_id, transaction_id, risk_level, risk_score, rules_triggered, rules_detail, justification, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `, [id, client_id, transaction_id, risk_level, risk_score, JSON.stringify(rulesTriggered), JSON.stringify(rulesDetail), justification, now, now]);

  return findById(id);
}

/**
 * Valide une alerte.
 */
async function validate(id, notes = null, reviewedBy = 'system') {
  const now = new Date().toISOString();
  await run(`
    UPDATE alerts SET status = 'confirmed', notes = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?
  `, [notes, now, reviewedBy, now, id]);
  return findById(id);
}

/**
 * Rejette une alerte.
 */
async function reject(id, reason, reviewedBy = 'system') {
  const now = new Date().toISOString();
  await run(`
    UPDATE alerts SET status = 'rejected', notes = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?
  `, [reason, now, reviewedBy, now, id]);
  return findById(id);
}

/**
 * Passe une alerte en status 'filed'.
 */
async function markFiled(id) {
  const now = new Date().toISOString();
  await run('UPDATE alerts SET status = ?, updated_at = ? WHERE id = ?', ['filed', now, id]);
  return findById(id);
}

/**
 * Recupere les alertes d'un client.
 */
async function findByClientId(clientId, options = {}) {
  return findAll({ ...options, client_id: clientId });
}

/**
 * Statistiques detaillees des alertes.
 */
async function getStats() {
  const totalRow = await get('SELECT COUNT(*) as total FROM alerts', []);

  const byRiskLevel = await get(`
    SELECT
      SUM(CASE WHEN risk_level = 'low' THEN 1 ELSE 0 END) as low,
      SUM(CASE WHEN risk_level = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high
    FROM alerts
  `, []);

  const byStatus = await get(`
    SELECT
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
      SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) as filed
    FROM alerts
  `, []);

  const byRule = await all('SELECT rules_triggered FROM alerts', []);

  const ruleCounts = {};
  for (const row of byRule) {
    const rulesList = typeof row.rules_triggered === 'string'
      ? JSON.parse(row.rules_triggered || '[]')
      : row.rules_triggered || [];
    for (const rule of rulesList) {
      ruleCounts[rule] = (ruleCounts[rule] || 0) + 1;
    }
  }

  return {
    total_alerts: totalRow?.total || 0,
    by_risk_level: {
      low: byRiskLevel?.low || 0,
      medium: byRiskLevel?.medium || 0,
      high: byRiskLevel?.high || 0,
    },
    by_status: {
      pending: byStatus?.pending || 0,
      confirmed: byStatus?.confirmed || 0,
      rejected: byStatus?.rejected || 0,
      filed: byStatus?.filed || 0,
    },
    by_rule: ruleCounts,
  };
}

module.exports = {
  formatAlert,
  findById,
  findAll,
  create,
  validate,
  reject,
  markFiled,
  findByClientId,
  getStats,
};
