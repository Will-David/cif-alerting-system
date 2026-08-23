/**
 * Client Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/clients          - Liste les clients (pagination + filtres)
 *   GET    /api/clients/:id      - Detail d'un client (avec transactions + alertes)
 *   POST   /api/clients          - Cree un client
 *   PUT    /api/clients/:id      - Met a jour un client
 */

const Client = require('../models/client');
const Transaction = require('../models/transaction');
const Alert = require('../models/alert');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/clients
 */
async function findAll(req, res) {
  const { page, limit, search, risk_level, is_pep } = req.query;

  const result = await Client.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    search: search || null,
    risk_level: risk_level || null,
    is_pep: is_pep !== undefined ? is_pep === 'true' : null,
  });

  res.json(result);
}

/**
 * GET /api/clients/:id
 */
async function findById(req, res) {
  const client = await Client.findById(req.params.id);
  if (!client) {
    throw notFound('Client non trouve');
  }

  const txResult = await Transaction.findByClientId(client.id, { limit: 100 });
  const alertResult = await Alert.findByClientId(client.id, { limit: 100 });

  res.json({
    client,
    transactions: txResult.transactions,
    alerts: alertResult.alerts,
    total_balance: client.total_balance,
  });
}

/**
 * POST /api/clients
 */
async function create(req, res) {
  const { first_name, last_name, national_id } = req.body;

  if (national_id) {
    const existing = await Client.findByNationalId(national_id);
    if (existing) {
      return res.status(409).json({
        error: 'Ce national_id existe deja',
      });
    }
  }

  const client = await Client.create(req.body);
  res.status(201).json({ client });
}

/**
 * PUT /api/clients/:id
 */
async function update(req, res) {
  const client = await Client.update(req.params.id, req.body);
  if (!client) {
    throw notFound('Client non trouve');
  }
  res.json({ client });
}

module.exports = { findAll, findById, create, update };
