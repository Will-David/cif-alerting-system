/**
 * Client Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/clients          - Liste les clients (pagination + filtres)
 *   GET    /api/clients/:id      - Detail d'un client (avec transactions + alertes)
 *   POST   /api/clients          - Cree un client
 *   PUT    /api/clients/:id      - Met a jour un client
 *
 * Utilisation :
 *   router.get('/clients', clientController.findAll);
 */

const Client = require('../models/client');
const Transaction = require('../models/transaction');
const Alert = require('../models/alert');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/clients
 *
 * Query : page, limit, search, risk_level, is_pep
 *
 * Reponse 200 :
 * {
 *   "clients": [...],
 *   "pagination": { "page": 1, "limit": 20, "total": 45, "pages": 3 }
 * }
 */
function findAll(req, res) {
  const { page, limit, search, risk_level, is_pep } = req.query;

  const result = Client.findAll({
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
 *
 * Reponse 200 :
 * {
 *   "client": { ... },
 *   "transactions": [...],
 *   "alerts": [...],
 *   "total_balance": 150000
 * }
 */
function findById(req, res) {
  const client = Client.findById(req.params.id);
  if (!client) {
    throw notFound('Client non trouve');
  }

  const txResult = Transaction.findByClientId(client.id, { limit: 100 });
  const alertResult = Alert.findByClientId(client.id, { limit: 100 });

  res.json({
    client,
    transactions: txResult.transactions,
    alerts: alertResult.alerts,
    total_balance: client.total_balance,
  });
}

/**
 * POST /api/clients
 *
 * Body : { first_name, last_name, date_of_birth?, national_id?, phone?, address?, is_pep?, pep_function? }
 *
 * Reponse 201 :
 * { "client": { ... } }
 */
function create(req, res) {
  const { first_name, last_name, national_id } = req.body;

  // Verifier l'unicite du national_id
  if (national_id) {
    const existing = Client.findByNationalId(national_id);
    if (existing) {
      return res.status(409).json({
        error: 'Ce national_id existe deja',
      });
    }
  }

  const client = Client.create(req.body);
  res.status(201).json({ client });
}

/**
 * PUT /api/clients/:id
 *
 * Body : champs optionnels a mettre a jour
 *
 * Reponse 200 :
 * { "client": { ... } }
 */
function update(req, res) {
  const client = Client.update(req.params.id, req.body);
  if (!client) {
    throw notFound('Client non trouve');
  }
  res.json({ client });
}

module.exports = { findAll, findById, create, update };
