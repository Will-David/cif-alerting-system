# Models

Chaque model encapsule les operations CRUD et le mapping entre SQLite (booleens 0/1) et l'API (booleens JS).

## client.js

| Fonction | Description |
|----------|-------------|
| `findById(id)` | Trouve un client par son UUID |
| `findAll({ page, limit, search, risk_level, is_pep })` | Liste avec pagination et filtres |
| `create({ first_name, last_name, ... })` | Cree un client |
| `update(id, fields)` | Met a jour un client |
| `updateRiskScore(id, score, level)` | Met a jour le score de risque |
| `findByNationalId(national_id)` | Verifie l'existence d'un national_id |

**Format API :**
```json
{
  "id": "uuid", "first_name": "...", "last_name": "...",
  "is_pep": false, "risk_level": "low", "risk_score": 0,
  "total_balance": 0, "account_numbers": ["ACC-001"]
}
```

## transaction.js

| Fonction | Description |
|----------|-------------|
| `findById(id)` | Trouve une transaction |
| `findAll({ page, limit, client_id, type, min_amount, max_amount, date_from, date_to })` | Liste avec filtres |
| `create({ client_id, account_number, type, amount, ... })` | Cree une transaction |
| `markSuspicious(id)` | Marque comme suspecte |
| `findByClientId(clientId, options)` | Transactions d'un client |

## alert.js

| Fonction | Description |
|----------|-------------|
| `findById(id)` | Trouve une alerte (avec nom client) |
| `findAll({ page, limit, risk_level, status, client_id, rule })` | Liste avec filtres |
| `create({ client_id, transaction_id, risk_level, ... })` | Cree une alerte |
| `validate(id, notes, reviewedBy)` | Valide (pending -> confirmed) |
| `reject(id, reason, reviewedBy)` | Rejette (pending -> rejected) |
| `markFiled(id)` | Passe en status filed |
| `getStats()` | Statistiques detaillees |

## declaration.js

| Fonction | Description |
|----------|-------------|
| `findById(id)` | Trouve une declaration |
| `findAll({ page, limit, status })` | Liste avec filtres |
| `create({ alert_id, client_id, content })` | Cree une declaration |
| `update(id, { content })` | Met a jour le contenu |
| `submit(id)` | Soumet (draft -> submitted) |

## sanction.js

| Fonction | Description |
|----------|-------------|
| `findById(id)` | Trouve une sanction |
| `findAll({ page, limit, type, status })` | Liste avec filtres |
| `checkName(name, threshold)` | Verifie un nom (matching hybride) |
| `create({ name, aliases, type, ... })` | Cree une sanction |
| `sync()` | Synchronise la liste |

**Voir :** `docs/API-FULL.md` pour le format complet de chaque objet.
