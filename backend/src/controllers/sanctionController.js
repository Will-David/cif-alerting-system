/**
 * Sanctions Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/sanctions               - Liste les sanctions
 *   GET    /api/sanctions/check/:name   - Verifie un nom contre la liste
 *   POST   /api/sanctions/sync          - Synchronise la liste
 */

const Sanction = require('../models/sanction');

/**
 * GET /api/sanctions
 */
async function findAll(req, res) {
  const { page, limit, type, status } = req.query;

  const result = await Sanction.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 50,
    type: type || null,
    status: status || null,
  });

  res.json(result);
}

/**
 * GET /api/sanctions/check/:name
 */
async function checkName(req, res) {
  const { name } = req.params;
  const result = await Sanction.checkName(decodeURIComponent(name));
  res.json(result);
}

/**
 * POST /api/sanctions/sync
 */
async function sync(req, res) {
  const result = await Sanction.sync();
  res.json(result);
}

module.exports = { findAll, checkName, sync };
