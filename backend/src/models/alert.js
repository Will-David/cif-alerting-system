/**
 * Model Alert -- CIF Alerting System.
 *
 * Operations CRUD et gestion des alertes.
 *
 * Utilisation :
 *   const Alert = require('./models/alert');
 *   const alert = Alert.findById('uuid');
 *   const alerts = Alert.findAll({ status: 'pending' });
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../db');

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
    rules_detail: JSON.parse(row.rules_detail || '[]'),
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
 * Recupere une alerte avec le nom du client.
 */
function formatAlertWithClient(row) {
  if (!row) return null;
  const alert = formatAlert(row);

  // Joindre le nom du client
  if (!alert.client_name && row.client_id) {
    const client = db.get('SELECT first_name, last_name FROM clients WHERE id = ?', [row.client_id]);
    if (client) {
      alert.client_name = `${client.first_name} ${client.last_name}`;
    }
  }

  return alert;
}

/**
 * Trouve une alerte par son ID.
 */
function findById(id) {
  const row = db.get('SELECT * FROM alerts WHERE id = ?', [id]);
  return formatAlertWithClient(row);
}

/**
 * Liste les alertes avec pagination et filtres.
 *
 * @param {Object} options
 * @param {number} options.page
 * @param {number} options.limit
 * @param {string} options.risk_level - low, medium, high
 * @param {string} options.status - pending, confirmed, rejected, filed
 * @param {string} options.client_id
 * @param {string} options.rule - Filtre par regle declenchee
 * @returns {Object} { alerts: Array, pagination: Object, stats: Object }
 */
function findAll({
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

  if (risk_level) {
    whereClauses.push('a.risk_level = ?');
    params.push(risk_level);
  }

  if (status) {
    whereClauses.push('a.status = ?');
    params.push(status);
  }

  if (client_id) {
    whereClauses.push('a.client_id = ?');
    params.push(client_id);
  }

  if (rule) {
    whereClauses.push('a.rules_triggered LIKE ?');
    params.push(`%"${rule}"%`);
  }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  // Compter le total
  const countRow = db.get(`SELECT COUNT(*) as total FROM alerts a ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  // Recuperer les alertes avec le nom du client
  const rows = db.all(`
    SELECT a.*, 
           c.first_name || ' ' || c.last_name as client_name
    FROM alerts a
    LEFT JOIN clients c ON a.client_id = c.id
    ${where}
    ORDER BY a.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, maxLimit, offset]);

  // Stats
  const statsRow = db.get(`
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
    pagination: {
      page,
      limit: maxLimit,
      total,
      pages,
    },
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
 *
 * @param {Object} data
 * @param {string} data.client_id
 * @param {string} data.transaction_id
 * @param {string} data.risk_level
 * @param {number} data.risk_score
 * @param {Array} data.rulesTriggered
 * @param {Array} data.rulesDetail
 * @param {string} data.justification
 * @returns {Object} Alerte creee
 */
function create({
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

  db.run(`
    INSERT INTO alerts (id, client_id, transaction_id, risk_level, risk_score, rules_triggered, rules_detail, justification, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `, [
    id,
    client_id,
    transaction_id,
    risk_level,
    risk_score,
    JSON.stringify(rulesTriggered),
    JSON.stringify(rulesDetail),
    justification,
    now,
    now,
  ]);

  return findById(id);
}

/**
 * Valide une alerte (passe en status 'confirmed').
 */
function validate(id, notes = null, reviewedBy = 'system') {
  const now = new Date().toISOString();
  db.run(`
    UPDATE alerts
    SET status = 'confirmed', notes = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ?
    WHERE id = ?
  `, [notes, now, reviewedBy, now, id]);
  return findById(id);
}

/**
 * Rejette une alerte (passe en status 'rejected').
 */
function reject(id, reason, reviewedBy = 'system') {
  const now = new Date().toISOString();
  db.run(`
    UPDATE alerts
    SET status = 'rejected', notes = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ?
    WHERE id = ?
  `, [reason, now, reviewedBy, now, id]);
  return findById(id);
}

/**
 * Passe une alerte en status 'filed' (apres soumission declaration).
 */
function markFiled(id) {
  const now = new Date().toISOString();
  db.run(`
    UPDATE alerts SET status = 'filed', updated_at = ? WHERE id = ?
  `, [now, id]);
  return findById(id);
}

/**
 * Recupere les alertes d'un client.
 */
function findByClientId(clientId, options = {}) {
  return findAll({ ...options, client_id: clientId });
}

/**
 * Statistiques detaillees des alertes.
 */
function getStats() {
  const totalRow = db.get('SELECT COUNT(*) as total FROM alerts', []);

  const byRiskLevel = db.get(`
    SELECT
      SUM(CASE WHEN risk_level = 'low' THEN 1 ELSE 0 END) as low,
      SUM(CASE WHEN risk_level = 'medium' THEN 1 ELSE 0 END) as medium,
      SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high
    FROM alerts
  `, []);

  const byStatus = db.get(`
    SELECT
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
      SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) as filed
    FROM alerts
  `, []);

  const byRule = db.all(`
    SELECT rules_triggered FROM alerts
  `, []);

  const ruleCounts = {};
  for (const row of byRule) {
    const rules = JSON.parse(row.rules_triggered || '[]');
    for (const rule of rules) {
      ruleCounts[rule] = (ruleCounts[rule] || 0) + 1;
    }
  }

  const recentRow = db.get(`
    SELECT COUNT(*) as count FROM alerts
    WHERE created_at >= datetime('now', '-7 days')
  `, []);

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
    recent_alerts_7d: recentRow?.count || 0,
  };
}

module.exports = {
  formatAlert,
  formatAlertWithClient,
  findById,
  findAll,
  create,
  validate,
  reject,
  markFiled,
  findByClientId,
  getStats,
};
