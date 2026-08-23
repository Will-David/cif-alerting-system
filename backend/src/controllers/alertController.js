/**
 * Alert Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/alerts              - Liste les alertes (pagination + filtres)
 *   GET    /api/alerts/stats        - Statistiques detaillees
 *   GET    /api/alerts/:id          - Detail d'une alerte
 *   PUT    /api/alerts/:id/validate - Valide une alerte (genere declaration)
 *   PUT    /api/alerts/:id/reject   - Rejette une alerte
 *
 * Utilisation :
 *   router.get('/alerts', alertController.findAll);
 */

const Alert = require('../models/alert');
const Declaration = require('../models/declaration');
const Client = require('../models/client');
const justification = require('../services/justification');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/alerts
 *
 * Query : page, limit, risk_level, status, client_id, rule
 *
 * Reponse 200 :
 * {
 *   "alerts": [...],
 *   "pagination": { ... },
 *   "stats": { "pending": 12, "confirmed": 8, "rejected": 3, "total": 23 }
 * }
 */
function findAll(req, res) {
  const { page, limit, risk_level, status, client_id, rule } = req.query;

  const result = Alert.findAll({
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
 *
 * Reponse 200 :
 * {
 *   "total_alerts": 23,
 *   "by_risk_level": { "low": 10, "medium": 8, "high": 5 },
 *   "by_status": { "pending": 12, "confirmed": 8, "rejected": 3, "filed": 0 },
 *   "by_rule": { "structuring": 8, "unusual_amount": 6, ... },
 *   "recent_alerts_7d": 15
 * }
 */
function stats(req, res) {
  const result = Alert.getStats();
  res.json(result);
}

/**
 * GET /api/alerts/:id
 *
 * Reponse 200 : { "alert": { ... } }
 */
function findById(req, res) {
  const alert = Alert.findById(req.params.id);
  if (!alert) {
    throw notFound('Alerte non trouvee');
  }
  res.json({ alert });
}

/**
 * PUT /api/alerts/:id/validate
 *
 * Body : { notes? }
 *
 * Reponse 200 :
 * {
 *   "alert": { ... "status": "confirmed" ... },
 *   "declaration_draft": { ... }
 * }
 *
 * Effets de bord :
 *   - Statut passe de 'pending' a 'confirmed'
 *   - Declaration CENTIF automatiquement generee
 */
function validate(req, res) {
  const alert = Alert.findById(req.params.id);
  if (!alert) {
    throw notFound('Alerte non trouvee');
  }

  if (alert.status !== 'pending') {
    return res.status(400).json({
      error: 'Alerte deja traitee',
    });
  }

  // Valider l'alerte
  const { notes } = req.body;
  const updatedAlert = Alert.validate(req.params.id, notes, 'system');

  // Generer la declaration CENTIF
  const client = Client.findById(updatedAlert.client_id);
  const declarationContent = justification.generateDeclaration(
    {
      ...client,
      date_of_birth: client.date_of_birth || 'Non renseignee',
    },
    updatedAlert,
    { type: 'N/A', amount: 0, date: updatedAlert.created_at }
  );

  const declaration = Declaration.create({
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
 *
 * Body : { reason: "..." }
 *
 * Reponse 200 :
 * { "alert": { ... "status": "rejected" ... } }
 *
 * Erreurs :
 *   400 : Alerte deja traitee
 *   400 : Champ 'reason' manquant
 */
function reject(req, res) {
  const alert = Alert.findById(req.params.id);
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

  const updatedAlert = Alert.reject(req.params.id, reason, 'system');

  res.json({ alert: updatedAlert });
}

module.exports = { findAll, stats, findById, validate, reject };
