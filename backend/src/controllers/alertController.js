/**
 * Alert Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/alerts              - Liste les alertes (pagination + filtres)
 *   GET    /api/alerts/stats        - Statistiques detaillees
 *   GET    /api/alerts/:id          - Detail d'une alerte
 *   PUT    /api/alerts/:id/validate - Valide une alerte (genere declaration)
 *   PUT    /api/alerts/:id/reject   - Rejette une alerte
 */

const Alert = require('../models/alert');
const Declaration = require('../models/declaration');
const Client = require('../models/client');
const justification = require('../services/justification');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/alerts
 */
async function findAll(req, res) {
  const { page, limit, risk_level, status, client_id, rule } = req.query;

  const result = await Alert.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    risk_level: risk_level || null,
    status: status || null,
    client_id: client_id || null,
    rule: rule || null,
  });

  res.json(result);
}

/**
 * GET /api/alerts/stats
 */
async function stats(req, res) {
  const result = await Alert.getStats();
  res.json(result);
}

/**
 * GET /api/alerts/:id
 */
async function findById(req, res) {
  const alert = await Alert.findById(req.params.id);
  if (!alert) {
    throw notFound('Alerte non trouvee');
  }
  res.json({ alert });
}

/**
 * PUT /api/alerts/:id/validate
 */
async function validate(req, res) {
  const alert = await Alert.findById(req.params.id);
  if (!alert) {
    throw notFound('Alerte non trouvee');
  }

  if (alert.status !== 'pending') {
    return res.status(400).json({
      error: 'Alerte deja traitee',
    });
  }

  const { notes } = req.body;
  const updatedAlert = await Alert.validate(req.params.id, notes, 'system');

  const client = await Client.findById(updatedAlert.client_id);
  const declarationContent = justification.generateDeclaration(
    {
      ...client,
      date_of_birth: client.date_of_birth || 'Non renseignee',
    },
    updatedAlert,
    { type: 'N/A', amount: 0, date: updatedAlert.created_at }
  );

  const declaration = await Declaration.create({
    alert_id: updatedAlert.id,
    client_id: updatedAlert.client_id,
    content: declarationContent,
    format: 'central',
  });

  res.json({
    alert: updatedAlert,
    declaration_draft: declaration,
  });
}

/**
 * PUT /api/alerts/:id/reject
 */
async function reject(req, res) {
  const alert = await Alert.findById(req.params.id);
  if (!alert) {
    throw notFound('Alerte non trouvee');
  }

  if (alert.status !== 'pending') {
    return res.status(400).json({
      error: 'Alerte deja traitee',
    });
  }

  const { reason } = req.body;
  if (!reason || reason.trim().length === 0) {
    return res.status(400).json({
      error: 'Le champ reason est requis',
    });
  }

  const updatedAlert = await Alert.reject(req.params.id, reason, 'system');

  res.json({ alert: updatedAlert });
}

module.exports = { findAll, stats, findById, validate, reject };
