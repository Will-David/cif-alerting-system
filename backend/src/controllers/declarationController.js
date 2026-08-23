/**
 * Declaration Controller -- CIF Alerting System.
 *
 * Endpoints :
 *   GET    /api/declarations         - Liste les declarations
 *   GET    /api/declarations/:id     - Detail d'une declaration
 *   PUT    /api/declarations/:id     - Met a jour le contenu
 *   POST   /api/declarations/:id/submit - Soumet la declaration
 *
 * Utilisation :
 *   router.get('/declarations', declarationController.findAll);
 */

const Declaration = require('../models/declaration');
const Alert = require('../models/alert');
const { notFound } = require('../middleware/errorHandler');

/**
 * GET /api/declarations
 *
 * Query : page, limit, status
 *
 * Reponse 200 :
 * { "declarations": [...], "pagination": { ... } }
 */
function findAll(req, res) {
  const { page, limit, status } = req.query;

  const result = Declaration.findAll({
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 20,
    status: status || null,
  });

  res.json(result);
}

/**
 * GET /api/declarations/:id
 *
 * Reponse 200 : { "declaration": { ... } }
 */
function findById(req, res) {
  const declaration = Declaration.findById(req.params.id);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }
  res.json({ declaration });
}

/**
 * PUT /api/declarations/:id
 *
 * Body : { content, notes? }
 *
 * Reponse 200 : { "declaration": { ... } }
 */
function update(req, res) {
  const declaration = Declaration.update(req.params.id, req.body);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }
  res.json({ declaration });
}

/**
 * POST /api/declarations/:id/submit
 *
 * Pas de body.
 *
 * Reponse 200 :
 * {
 *   "declaration": {
 *     "status": "submitted",
 *     "submitted_at": "2024-08-23T12:00:00Z",
 *     ...
 *   }
 * }
 *
 * Effets de bord :
 *   - Statut declaration passe a 'submitted'
 *   - Statut alerte associee passe a 'filed'
 */
function submit(req, res) {
  const declaration = Declaration.findById(req.params.id);
  if (!declaration) {
    throw notFound('Declaration non trouvee');
  }

  // Soumettre la declaration
  const updatedDeclaration = Declaration.submit(req.params.id);

  // Mettre a jour l'alerte associee
  if (declaration.alert_id) {
    Alert.markFiled(declaration.alert_id);
  }

  res.json({ declaration: updatedDeclaration });
}

module.exports = { findAll, findById, update, submit };
