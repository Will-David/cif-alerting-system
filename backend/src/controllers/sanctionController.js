/**
 * Sanctions Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/sanctions               - Liste les sanctions
 *   GET    /api/sanctions/check/:name   - Verifie un nom contre la liste
 *   POST   /api/sanctions/sync          - Synchronise la liste
 *
 * Utilisation :
 *   router.get('/sanctions', sanctionController.findAll);
 */

const Sanction = require('../models/sanction');

/**
 * GET /api/sanctions
 *
 * Query : page, limit, type, status
 *
 * Reponse 200 :
 * { "sanctions": [...], "pagination": { ... } }
 */
function findAll(req, res) {
  const { page, limit, type, status } = req.query;

  const result = Sanction.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 50,
    type: type || null,
    status: status || null,
  });

  res.json(result);
}

/**
 * GET /api/sanctions/check/:name
 *
 * Parametre de route : name (URL encode si necessaire)
 *
 * Reponse 200 :
 * {
 *   "matches": [
 *     {
 *       "sanction_id": "...",
 *       "name": "Amidou Zoumarou",
 *       "similarity_score": 0.92,
 *       "status": "active",
 *       "reason": "...",
 *       "algorithm_scores": { "exact": 0.3, "fuzzy": 0.97, "phonetic": 0.95 }
 *     }
 *   ],
 *   "has_match": true
 * }
 */
function checkName(req, res) {
  const { name } = req.params;
  const result = Sanction.checkName(decodeURIComponent(name));
  res.json(result);
}

/**
 * POST /api/sanctions/sync
 *
 * Pas de body.
 *
 * Reponse 200 :
 * { "synced": true, "count": 10, "synced_at": "..." }
 */
function sync(req, res) {
  const result = Sanction.sync();
  res.json(result);
}

module.exports = { findAll, checkName, sync };
