/**
 * Health Controller -- CIF Alerting System.
 *
 * Endpoint GET /api/health :
 *   Retourne l'etat du serveur, de la base de donnees et le uptime.
 *
 * Utilisation :
 *   router.get('/health', healthController.health);
 */

const db = require('../db');

/**
 * GET /api/health
 *
 * Reponse 200 :
 * {
 *   "status": "ok",
 *   "version": "0.1.0",
 *   "uptime": 12345.67,
 *   "database": "connected"
 * }
 */
function health(req, res) {
  res.json({
    status: 'ok',
    version: '0.1.0',
    uptime: process.uptime(),
    database: db.isConnected() ? 'connected' : 'disconnected',
  });
}

module.exports = { health };
