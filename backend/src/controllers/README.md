# Controllers

Chaque controller gere les requetes HTTP pour une resource et retourne des reponses JSON.

## healthController.js

**GET /api/health** -- Etat du serveur.

```json
{ "status": "ok", "version": "0.1.0", "uptime": 123, "database": "connected" }
```

## dashboardController.js

**GET /api/dashboard** -- Statistiques globales.

Retourne : total_clients, total_transactions, alerts_summary, recent_alerts (5), risk_distribution, monthly_stats.

## clientController.js

| Route | Methode | Description |
|-------|---------|-------------|
| /api/clients | GET | Liste (pagination + search + risk_level + is_pep) |
| /api/clients/:id | GET | Detail (client + transactions + alerts) |
| /api/clients | POST | Cree (validation first_name, last_name requis) |
| /api/clients/:id | PUT | Met a jour |

**Effets de bord :** POST retourne 409 si national_id existe deja.

## transactionController.js

| Route | Methode | Description |
|-------|---------|-------------|
| /api/transactions | GET | Liste (pagination + filtres type/amount/date) |
| /api/transactions/:id | GET | Detail |
| /api/transactions/client/:client_id | GET | Par client |
| /api/transactions | POST | Cree + declenche detection |

**POST /api/transactions** -- La creation declenche automatiquement :
1. Le moteur de 6 regles
2. La creation d'alertes si necessaire
3. La mise a jour du risk_score du client

## alertController.js

| Route | Methode | Description |
|-------|---------|-------------|
| /api/alerts | GET | Liste (pagination + risk_level + status + rule) |
| /api/alerts/stats | GET | Statistiques detaillees |
| /api/alerts/:id | GET | Detail |
| /api/alerts/:id/validate | PUT | Valide (genere declaration CENTIF) |
| /api/alerts/:id/reject | PUT | Rejette (raison requise) |

**PUT /api/alerts/:id/validate** -- Effets de bord :
- Alerte passe en status confirmed
- Declaration CENTIF automatiquement generee

**PUT /api/alerts/:id/reject** -- Retourne 400 si raison manquante ou alerte deja traitee.

## declarationController.js

| Route | Methode | Description |
|-------|---------|-------------|
| /api/declarations | GET | Liste (pagination + status) |
| /api/declarations/:id | GET | Detail |
| /api/declarations/:id | PUT | Met a jour le contenu |
| /api/declarations/:id/submit | POST | Soumet (declenche filed sur l'alerte) |

## sanctionController.js

| Route | Methode | Description |
|-------|---------|-------------|
| /api/sanctions | GET | Liste (pagination + type + status) |
| /api/sanctions/check/:name | GET | Verifie un nom (matching hybride) |
| /api/sanctions/sync | POST | Synchronise la liste |

**Voir :** `docs/API-FULL.md` pour les schemas de request/response complets.
