/**
 * Routeur principal -- CIF Alerting System.
 *
 * Monte toutes les routes API sous /api.
 *
 * Structure :
 *   /api/health
 *   /api/dashboard
 *   /api/clients
 *   /api/transactions
 *   /api/alerts
 *   /api/declarations
 *   /api/sanctions
 *
 * Utilisation :
 *   const routes = require('./routes');
 *   app.use('/api', routes);
 */

const express = require('express');
const router = express.Router();

// Controllers
const healthController = require('../controllers/healthController');
const dashboardController = require('../controllers/dashboardController');
const clientController = require('../controllers/clientController');
const transactionController = require('../controllers/transactionController');
const alertController = require('../controllers/alertController');
const declarationController = require('../controllers/declarationController');
const sanctionController = require('../controllers/sanctionController');

// Validation Zod
const { validate } = require('../middleware/validate');
const {
  clientCreateSchema,
  clientUpdateSchema,
  transactionCreateSchema,
  alertValidateSchema,
  alertRejectSchema,
  declarationUpdateSchema,
} = require('../middleware/schemas');

// ===============================================================
// Health
// ===============================================================
router.get('/health', healthController.health);

// ===============================================================
// Dashboard
// ===============================================================
router.get('/dashboard', dashboardController.dashboard);

// ===============================================================
// Clients
// ===============================================================
router.get('/clients', clientController.findAll);
router.get('/clients/:id', clientController.findById);
router.post('/clients', validate(clientCreateSchema), clientController.create);
router.put('/clients/:id', validate(clientUpdateSchema), clientController.update);

// ===============================================================
// Transactions
// ===============================================================
router.get('/transactions/client/:client_id', transactionController.findByClientId);
router.get('/transactions', transactionController.findAll);
router.get('/transactions/:id', transactionController.findById);
router.post('/transactions', validate(transactionCreateSchema), transactionController.create);

// ===============================================================
// Alerts
// ===============================================================
router.get('/alerts/stats', alertController.stats);
router.get('/alerts', alertController.findAll);
router.get('/alerts/:id', alertController.findById);
router.put('/alerts/:id/validate', validate(alertValidateSchema), alertController.validate);
router.put('/alerts/:id/reject', validate(alertRejectSchema), alertController.reject);

// ===============================================================
// Declarations
// ===============================================================
router.get('/declarations', declarationController.findAll);
router.get('/declarations/:id', declarationController.findById);
router.put('/declarations/:id', validate(declarationUpdateSchema), declarationController.update);
router.post('/declarations/:id/submit', declarationController.submit);

// ===============================================================
// Sanctions
// ===============================================================
router.get('/sanctions/check/:name', sanctionController.checkName);
router.get('/sanctions', sanctionController.findAll);
router.post('/sanctions/sync', sanctionController.sync);

module.exports = router;
