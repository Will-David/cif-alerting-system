# Backend -- CIF Alerting System

## Vue d'ensemble

API REST du systeme de detection d'operations suspectes pour les IMF du Benin.
Implemente le moteur de regles, le scoring, le matching de noms et la generation de justifications.

## Stack technique

| Composant | Version | Role |
|-----------|---------|------|
| Node.js | 18+ | Runtime |
| Express | 4.18 | Framework HTTP |
| sql.js | 1.9 | Base de donnees SQLite (pur JS) |
| Zod | 3.22 | Validation des inputs |
| Fuse.js | 7.0 | Fuzzy matching |
| string-similarity | 4.0 | Similarite de chaines |
| uuid | 9.0 | Generation d'UUIDs |
| helmet | 7.1 | Headers de securite |
| cors | 2.8 | Cross-Origin Resource Sharing |
| morgan | 1.1 | Logs HTTP |
| compression | 1.7 | Compression gzip |

## Structure

```
backend/
  package.json              Dependances et scripts
  .env.example              Variables d'environnement
  .gitignore
  data/                     Fichier SQLite (genere par seed)
  src/
    index.js                Point d'entree Express
    config/
      index.js              Configuration centrale
      README.md
    db/
      index.js              Module SQLite (init, schema, CRUD bas niveau)
      README.md
    services/
      matching.js           Matching de noms ouest-africains (3 algorithmes)
      rules.js              Moteur de 6 regles de detection
      justification.js      Generation de textes alertes/declarations
      README.md
    models/
      client.js             Operations CRUD clients
      transaction.js        Operations CRUD transactions
      alert.js              Operations CRUD alerts
      declaration.js        Operations CRUD declarations
      sanction.js           Operations CRUD sanctions
      README.md
    controllers/
      healthController.js   GET /api/health
      dashboardController.js GET /api/dashboard
      clientController.js   GET/POST/PUT /api/clients
      transactionController.js GET/POST /api/transactions
      alertController.js    GET/PUT /api/alerts
      declarationController.js GET/PUT/POST /api/declarations
      sanctionController.js GET/POST /api/sanctions
      README.md
    routes/
      index.js              Routeur principal (toutes les routes /api)
      README.md
    middleware/
      validate.js           Validation Zod (body/params/query)
      errorHandler.js       Gestion globale des erreurs
      README.md
    seed/
      index.js              Script de peuplement (15 clients, 56 tx, 10 sanctions)
      README.md
```

## Demarrage

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Le serveur demarre sur `http://localhost:3001`.

## API

Voir `docs/API-FULL.md` pour le contrat exhaustif.

| Endpoint | Methode | Description |
|----------|---------|-------------|
| `/api/health` | GET | Sante du serveur |
| `/api/dashboard` | GET | Stats agregees |
| `/api/clients` | GET/POST | Liste/creation clients |
| `/api/clients/:id` | GET/PUT | Detail/maj client |
| `/api/transactions` | GET/POST | Liste/creation transactions |
| `/api/transactions/client/:id` | GET | Transactions d'un client |
| `/api/alerts` | GET | Liste alertes |
| `/api/alerts/stats` | GET | Statistiques alertes |
| `/api/alerts/:id` | GET | Detail alerte |
| `/api/alerts/:id/validate` | PUT | Valider alerte (genere declaration) |
| `/api/alerts/:id/reject` | PUT | Rejeter alerte |
| `/api/declarations` | GET | Liste declarations |
| `/api/declarations/:id` | GET/PUT | Detail/maj declaration |
| `/api/declarations/:id/submit` | POST | Soumettre declaration |
| `/api/sanctions` | GET | Liste sanctions |
| `/api/sanctions/check/:name` | GET | Verifier un nom |
| `/api/sanctions/sync` | POST | Synchroniser la liste |

## Moteur de detection

6 regles documentees dans `docs/RULES.md` :

1. **unusual_amount** (poids 25) -- Depot > 3x la moyenne
2. **structuring** (poids 40) -- 3+ depots < seuil BCEAO en 24h
3. **velocity** (poids 30) -- Frequence 3x superieure
4. **sanctions_match** (poids 50) -- Nom similaire a une sanction
5. **pep_flag** (poids 20) -- Client PPE (+ seuils reduits 30%)
6. **cumulative_balance** (poids 15) -- Solde global > 5M FCFA

La creation d'une transaction declenche automatiquement le moteur et genere des alertes si necessaire.

## Tests

```bash
npm test          # Tous les tests
npm run test:watch  # En continu
```

## Deploiement

Voir `docs/DEPLOYMENT.md`.
