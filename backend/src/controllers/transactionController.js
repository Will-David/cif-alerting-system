/**
 * Transaction Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/transactions              - Liste les transactions (pagination + filtres)
 *   GET    /api/transactions/:id          - Detail d'une transaction
 *   GET    /api/transactions/client/:cid  - Transactions d'un client
 *   POST   /api/transactions              - Cree une transaction (declenche detection)
 */

const Transaction = require('../models/transaction');
const Client = require('../models/client');
const Alert = require('../models/alert');
const rules = require('../services/rules');
const justification = require('../services/justification');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/transactions
 */
async function findAll(req, res) {
  const { page, limit, client_id, type, min_amount, max_amount, date_from, date_to } = req.query;

  const result = await Transaction.findAll({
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
 */
async function findById(req, res) {
  const tx = await Transaction.findById(req.params.id);
  if (!tx) {
    throw notFound('Transaction non trouvee');
  }
  res.json({ transaction: tx });
}

/**
 * GET /api/transactions/client/:client_id
 */
async function findByClientId(req, res) {
  const { page, limit, type, min_amount, max_amount, date_from, date_to } = req.query;

  const result = await Transaction.findByClientId(req.params.client_id, {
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
 * Declenche le moteur de detection automatiquement.
 */
async function create(req, res) {
  const { client_id } = req.body;

  const client = await Client.findById(client_id);
  if (!client) {
    throw notFound('Client non trouve');
  }

  const tx = await Transaction.create(req.body);

  const detectionResult = await rules.evaluateAll(tx, client);

  const alertsGenerated = [];

  if (detectionResult.rulesTriggered.length > 0) {
    const alertText = justification.generateAlertText(client, detectionResult.rulesDetail);

    const alert = await Alert.create({
      client_id: client.id,
      transaction_id: tx.id,
      risk_level: detectionResult.riskLevel,
      risk_score: detectionResult.score,
      rulesTriggered: detectionResult.rulesTriggered,
      rulesDetail: detectionResult.rulesDetail,
      justification: alertText,
    });

    alertsGenerated.push(alert);

    await Transaction.markSuspicious(tx.id);
    await Client.updateRiskScore(client.id, detectionResult.score, detectionResult.riskLevel);
  }

  res.status(201).json({
    transaction: tx,
    alerts_generated: alertsGenerated,
  });
}

module.exports = { findAll, findById, findByClientId, create };
