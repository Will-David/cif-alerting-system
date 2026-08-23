# Backend Source -- CIF Alerting System

## Structure

```
src/
  index.js                   Point d'entree du serveur Express
  config/
    index.js                 Configuration centrale (env + rules_config.json)
  db/
    index.js                 Module SQLite via sql.js (init, schema, CRUD bas niveau)
  services/
    matching.js              Module de matching de noms ouest-africains (3 algorithmes)
    rules.js                 Moteur de 6 regles de detection d'anomalies
    justification.js         Generation de textes pour alertes et declarations CENTIF
  models/
    client.js                Operations CRUD sur la table clients
    transaction.js           Operations CRUD sur la table transactions
    alert.js                 Operations CRUD + validation/rejet sur la table alerts
    declaration.js           Operations CRUD + soumission sur la table declarations
    sanction.js              Operations CRUD + verification de noms sur la table sanctions
  controllers/
    healthController.js      GET /api/health
    dashboardController.js   GET /api/dashboard
    clientController.js      GET/POST/PUT /api/clients
    transactionController.js GET/POST /api/transactions
    alertController.js       GET/PUT /api/alerts + /api/alerts/stats
    declarationController.js GET/PUT/POST /api/declarations
    sanctionController.js    GET/POST /api/sanctions
  routes/
    index.js                 Routeur principal combinant toutes les routes sous /api
  middleware/
    validate.js              Middleware de validation Zod (body/params/query)
    errorHandler.js          Middleware global de gestion des erreurs + helper notFound
  seed/
    index.js                 Script de seed (15 clients, 56 tx, 10 sanctions, alertes)
```

## Demarrage

```bash
# Installer les dependances
npm install

# Peupler la base avec les donnees de test
npm run seed

# Demarrer le serveur (development, avec nodemon)
npm run dev

# Demarrer le serveur (production)
npm start
```

Le serveur demarre sur `http://localhost:3001` (configurable via PORT dans .env).

## Base de donnees

SQLite via `sql.js` (pur JavaScript, pas de compilation native). Le fichier DB est cree dans `backend/data/data.db` au premier demarrage.

**Schema :** 6 tables (clients, transactions, alerts, declarations, sanctions, rules_config). Voir `docs/DATABASE.md` pour le schema complet.

**Seed :** `npm run seed` vide les tables et les recharge avec :
- 15 clients (risque faible/moyen/eleve, PPE)
- 56 transactions (normales + suspectes)
- 10 sanctions (GIABA, ONU)
- 6 regles pre-configurees
- 34+ alertes generees automatiquement

## Modules cles

### Services

**matching.js** -- Compare les noms aux listes de sanctions avec 3 algorithmes combines :
- Exact (30%) : correspondance apres normalisation (accents, casse, espaces)
- Fuzzy (40%) : distance de Levenshtein via string-similarity
- Phonetic (30%) : Metaphone adapte aux noms ouest-africains

**rules.js** -- Moteur de 6 regles (configurables dans `data/rules_config.json`) :
1. unusual_amount (poids 25) : depot > 3x la moyenne du client
2. structuring (poids 40) : 3+ depots < seuil BCEAO en 24h
3. velocity (poids 30) : frequence 3x superieure a l'habitude
4. sanctions_match (poids 50) : nom similaire a une liste de sanctions
5. pep_flag (poids 20) : client PPE avec seuils reduits de 30%
6. cumulative_balance (poids 15) : solde global > 5M FCFA

**justification.js** -- Genere le texte des alertes et les declarations CENTIF.

### Effets de bord de POST /api/transactions

La creation d'une transaction declenche automatiquement :
1. Le moteur de 6 regles
2. La creation d'alertes si des regles sont declenchees
3. La mise a jour du risk_score du client
4. Le marquage de la transaction comme suspecte

### Validation et erreurs

Tous les endpoints utilisent Zod pour la validation. Les erreurs suivent le format standard :
```json
{ "error": "message", "details": [{ "field": "...", "message": "..." }] }
```

Codes HTTP : 200 (OK), 201 (cree), 400 (validation), 404 (non trouve), 409 (conflit), 500 (serveur).

## Test rapide

```bash
# Health
curl http://localhost:3001/api/health

# Dashboard
curl http://localhost:3001/api/dashboard

# Clients
curl 'http://localhost:3001/api/clients?limit=5'

# Creer une transaction (declenche detection)
curl -X POST http://localhost:3001/api/transactions \
  -H 'Content-Type: application/json' \
  -d '{"client_id":"...","account_number":"ACC-001","type":"deposit","amount":900000}'

# Verifier un nom contre les sanctions
curl 'http://localhost:3001/api/sanctions/check/Amidou%20Zoumarou'
```
