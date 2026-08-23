/**
 * Declaration Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/declarations         - Liste les declarations
 *   GET    /api/declarations/:id     - Detail d'une declaration
 *   PUT    /api/declarations/:id     - Met a jour le contenu
 *   POST   /api/declarations/:id/submit - Soumet la declaration
 */

const Declaration = require('../models/declaration');
const Alert = require('../models/alert');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/declarations
 */
async function findAll(req, res) {
  const { page, limit, status } = req.query;

  const result = await Declaration.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    status: status || null,
  });

  res.json(result);
}

/**
 * GET /api/declarations/:id
 */
async function findById(req, res) {
  const declaration = await Declaration.findById(req.params.id);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }
  res.json({ declaration });
}

/**
 * PUT /api/declarations/:id
 */
async function update(req, res) {
  const declaration = await Declaration.update(req.params.id, req.body);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }
  res.json({ declaration });
}

/**
 * POST /api/declarations/:id/submit
 */
async function submit(req, res) {
  const declaration = await Declaration.findById(req.params.id);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }

  const updatedDeclaration = await Declaration.submit(req.params.id);

  if (declaration.alert_id) {
    await Alert.markFiled(declaration.alert_id);
  }

  res.json({ declaration: updatedDeclaration });
}

module.exports = { findAll, findById, update, submit };
