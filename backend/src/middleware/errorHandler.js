/**
 * Middleware global de gestion des erreurs -- CIF Alerting System.
 *
 * Attrape toutes les erreurs non gerees dans les routes
 * et retourne une reponse JSON standardisee.
 *
 * Utilisation :
 *   const { errorHandler } = require('./middleware/errorHandler');
 *   app.use(errorHandler);
 */

/**
 * Middleware de gestion des erreurs.
 * Express le reconnait car il a 4 parametres (err, req, res, next).
 */
function errorHandler(err, req, res, _next) {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Erreur de validation deja geree par validate.js
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // Erreur de contrainte unique (national_id duplique)
  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    return res.status(409).json({
      error: 'Ce national_id existe deja',
    });
  }

  // Erreur de contrainte CHECK (type de transaction invalide, etc.)
  if (err.message && err.message.includes('CHECK constraint failed')) {
    return res.status(400).json({
      error: 'Donnees invalides',
      details: [{ field: 'general', message: err.message }],
    });
  }

  // Erreur 404 personnalisee
  if (err.statusCode === 404) {
    return res.status(404).json({
      error: err.message || 'Ressource non trouvee',
    });
  }

  // Erreur serveur par defaut
  res.status(500).json({
    error: 'Erreur interne du serveur',
  });
}

/**
 * Helper pour creer des erreurs 404 propres.
 */
function notFound(message = 'Ressource non trouvee') {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

module.exports = { errorHandler, notFound };
