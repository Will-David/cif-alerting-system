/**
 * Model Declaration -- CIF Alerting System.
 *
 * Operations CRUD et gestion des declarations CENTIF.
 *
 * Utilisation :
 *   const Declaration = require('./models/declaration');
 *   const decl = Declaration.findById('uuid');
 *   const decls = Declaration.findAll({ status: 'draft' });
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../db');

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
 * Recupere une declaration avec les infos clients et alerte.
 */
function formatDeclarationFull(row) {
  if (!row) return null;
  const decl = formatDeclaration(row);

  // Joindre le nom du client
  if (!decl.client_name && row.client_id) {
    const client = db.get('SELECT first_name, last_name FROM clients WHERE id = ?', [row.client_id]);
    if (client) {
      decl.client_name = `${client.first_name} ${client.last_name}`;
    }
  }

  // Joindre le risk level de l'alerte
  if (!decl.alert_risk_level && row.alert_id) {
    const alert = db.get('SELECT risk_level FROM alerts WHERE id = ?', [row.alert_id]);
    if (alert) {
      decl.alert_risk_level = alert.risk_level;
    }
  }

  return decl;
}

/**
 * Trouve une declaration par son ID.
 */
function findById(id) {
  const row = db.get('SELECT * FROM declarations WHERE id = ?', [id]);
  return formatDeclarationFull(row);
}

/**
 * Liste les declarations avec pagination et filtres.
 */
function findAll({ page = 1, limit = 20, status = null } = {}) {
  const maxLimit = Math.min(limit, 100);
  const offset = (page - 1) * maxLimit;

  const whereClauses = [];
  const params = [];

  if (status) {
    whereClauses.push('d.status = ?');
    params.push(status);
  }

  const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const countRow = db.get(`SELECT COUNT(*) as total FROM declarations d ${where}`, params);
  const total = countRow ? countRow.total : 0;
  const pages = Math.ceil(total / maxLimit);

  const rows = db.all(`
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
    pagination: {
      page,
      limit: maxLimit,
      total,
      pages,
    },
  };
}

/**
 * Cree une declaration.
 */
function create({ alert_id, client_id, content, format = 'central' }) {
  const id = uuidv4();
  const now = new Date().toISOString();

  db.run(`
    INSERT INTO declarations (id, alert_id, client_id, content, format, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)
  `, [id, alert_id, client_id, content, format, now, now]);

  return findById(id);
}

/**
 * Met a jour le contenu d'une declaration.
 */
function update(id, { content, notes = null }) {
  const existing = db.get('SELECT * FROM declarations WHERE id = ?', [id]);
  if (!existing) return null;

  db.run(`
    UPDATE declarations SET content = ?, updated_at = datetime('now') WHERE id = ?
  `, [content || existing.content, id]);

  return findById(id);
}

/**
 * Soumet une declaration (passe en status 'submitted').
 */
function submit(id) {
  const now = new Date().toISOString();
  db.run(`
    UPDATE declarations SET status = 'submitted', submitted_at = ?, updated_at = ? WHERE id = ?
  `, [now, now, id]);
  return findById(id);
}

module.exports = {
  formatDeclaration,
  formatDeclarationFull,
  findById,
  findAll,
  create,
  update,
  submit,
};
