/**
 * Transaction Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/transactions              - Liste les transactions (pagination + filtres)
 *   GET    /api/transactions/:id          - Detail d'une transaction
 *   GET    /api/transactions/client/:cid  - Transactions d'un client
 *   POST   /api/transactions              - Cree une transaction (declenche detection)
 *
 * IMPORTANT : La creation d'une transaction declenche automatiquement
 * le moteur de detection et genere des alertes si necessaire.
 *
 * Utilisation :
 *   router.get('/transactions', transactionController.findAll);
 */

const Transaction = require('../models/transaction');
const Client = require('../models/client');
const Alert = require('../models/alert');
const rules = require('../services/rules');
const justification = require('../services/justification');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/transactions
 *
 * Query : page, limit, client_id, type, min_amount, max_amount, date_from, date_to
 *
 * Reponse 200 :
 * { "transactions": [...], "pagination": { ... } }
 */
function findAll(req, res) {
  const { page, limit, client_id, type, min_amount, max_amount, date_from, date_to } = req.query;

  const result = Transaction.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    client_id: client_id || null,
    type: type || null,
    min_amount: min_amount ? parseInt(min_amount, 10) : null,
    max_amount: max_amount ? parseInt(max_amount, 10) : null,
    date_from: date_from || null,
    date_to: date_to || null,
  });

  res.json(result);
}

/**
 * GET /api/transactions/:id
 *
 * Reponse 200 : { "transaction": { ... } }
 */
function findById(req, res) {
  const tx = Transaction.findById(req.params.id);
  if (!tx) {
    throw notFound('Transaction non trouvee');
  }
  res.json({ transaction: tx });
}

/**
 * GET /api/transactions/client/:client_id
 *
 * Meme format que findAll mais filtre par client_id.
 */
function findByClientId(req, res) {
  const { page, limit, type, min_amount, max_amount, date_from, date_to } = req.query;

  const result = Transaction.findByClientId(req.params.client_id, {
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    type: type || null,
    min_amount: min_amount ? parseInt(min_amount, 10) : null,
    max_amount: max_amount ? parseInt(max_amount, 10) : null,
    date_from: date_from || null,
    date_to: date_to || null,
  });

  res.json(result);
}

/**
 * POST /api/transactions
 *
 * Body : { client_id, account_number, type, amount, currency?, date?, branch?, description? }
 *
 * Reponse 201 :
 * {
 *   "transaction": { ... },
 *   "alerts_generated": [ ... ]
 * }
 *
 * Effets de bord :
 *   - Declenche le moteur de detection (6 regles)
 *   - Genere des alertes si necessaire
 *   - Met a jour le risk_score du client
 */
function create(req, res) {
  const { client_id } = req.body;

  // Verifier que le client existe
  const client = Client.findById(client_id);
  if (!client) {
    throw notFound('Client non trouve');
  }

  // Creer la transaction
  const tx = Transaction.create(req.body);

  // Declencher le moteur de detection
  const detectionResult = rules.evaluateAll(tx, client);

  const alertsGenerated = [];

  // Si des regles ont ete declenchees, creer une alerte
  if (detectionResult.rulesTriggered.length > 0) {
    // Generer la justification
    const alertText = justification.generateAlertText(client, detectionResult.rulesDetail);

    // Creer l'alerte
    const alert = Alert.create({
      client_id: client.id,
      transaction_id: tx.id,
      risk_level: detectionResult.riskLevel,
      risk_score: detectionResult.score,
      rulesTriggered: detectionResult.rulesTriggered,
      rulesDetail: detectionResult.rulesDetail,
      justification: alertText,
    });

    alertsGenerated.push(alert);

    // Marquer la transaction comme suspecte
    Transaction.markSuspicious(tx.id);

    // Metre a jour le score du client
    Client.updateRiskScore(client.id, detectionResult.score, detectionResult.riskLevel);
  }

  res.status(201).json({
    transaction: tx,
    alerts_generated: alertsGenerated,
  });
}

module.exports = { findAll, findById, findByClientId, create };
