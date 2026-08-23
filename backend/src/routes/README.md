# Routes

## index.js

Routeur principal Express. Monte toutes les routes API sous `/api`.

**Routeur :** `app.use('/api', routes)`

### Routes definies

| Methode | Route | Controller |
|---------|-------|------------|
| GET | /api/health | healthController.health |
| GET | /api/dashboard | dashboardController.dashboard |
| GET | /api/clients | clientController.findAll |
| GET | /api/clients/:id | clientController.findById |
| POST | /api/clients | clientController.create |
| PUT | /api/clients/:id | clientController.update |
| GET | /api/transactions | transactionController.findAll |
| GET | /api/transactions/:id | transactionController.findById |
| GET | /api/transactions/client/:client_id | transactionController.findByClientId |
| POST | /api/transactions | transactionController.create |
| GET | /api/alerts | alertController.findAll |
| GET | /api/alerts/stats | alertController.stats |
| GET | /api/alerts/:id | alertController.findById |
| PUT | /api/alerts/:id/validate | alertController.validate |
| PUT | /api/alerts/:id/reject | alertController.reject |
| GET | /api/declarations | declarationController.findAll |
| GET | /api/declarations/:id | declarationController.findById |
| PUT | /api/declarations/:id | declarationController.update |
| POST | /api/declarations/:id/submit | declarationController.submit |
| GET | /api/sanctions | sanctionController.findAll |
| GET | /api/sanctions/check/:name | sanctionController.checkName |
| POST | /api/sanctions/sync | sanctionController.sync |

**Important :** Les routes `/api/alerts/stats` et `/api/transactions/client/:client_id` sont definies AVANT les routes avec `/:id` pour eviter les conflits de routing.
