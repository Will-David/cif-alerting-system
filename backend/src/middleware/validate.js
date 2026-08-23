/**
 * Middleware de validation Zod -- CIF Alerting System.
 *
 * Valide les request bodies, params et query parameters
 * contre des schemas Zod definis dans les controllers.
 *
 * Utilisation :
 *   const { validate } = require('./middleware/validate');
 *   router.post('/clients', validate(clientSchema), clientController.create);
 */

const { ZodError } = require('zod');

/**
 * Middleware de validation generique.
 *
 * @param {ZodSchema} schema - Schema Zod a valider
 * @param {string} source - 'body', 'params' ou 'query' (defaut: 'body')
 * @returns {Function} Middleware Express
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const data = schema.parse(req[source]);
      req[source] = data; // Remplacer par les donnees parsees (defaults appliques)
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return res.status(400).json({
          error: 'Validation error',
          details,
        });
      }
      next(err);
    }
  };
}

module.exports = { validate };
