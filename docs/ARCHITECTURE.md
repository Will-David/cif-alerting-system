# Architecture Technique -- CIF Alerting System

## 1. Vue d'ensemble

Le systeme est une application web **offline-first** composee de trois couches principales :

| Couche | Technologie | Responsabilite |
|--------|-------------|----------------|
| **Frontend** | React + Vite + TailwindCSS | Interface utilisateur (dashboard, alertes, declarations) |
| **Backend** | Node.js + Express | API REST, moteur de regles, scoring, matching |
| **Base de donnees** | SQLite (sql.js) | Persistance locale, fonctionnement hors-ligne |

## 2. Principe Offline-First

```
                    +-----------------+
                    |   Synchro       |
                    |   Sanctions     | <--- Connexion internet (periodique)
                    |   List          |
                    +--------+--------+
                             |
+----------------------------+----------------------------+
|                            v                            |
|  +-------------------------------------------------+   |
|  |              BASE LOCALE SQLite                  |   |
|  |  +---------+ +-------------+ +--------------+   |   |
|  |  | Clients | |Transactions | |    Alerts     |   |   |
|  |  +---------+ +-------------+ +--------------+   |   |
|  |  +------------------+  +---------------------+   |   |
|  |  | Sanctions List   |  |   Rules Config      |   |   |
|  |  +------------------+  +---------------------+   |   |
|  +-------------------------------------------------+   |
|         |              |              |                  |
|         v              v              v                  |
|  +----------+  +------------+  +--------------+        |
|  |  Rule    |  |  Scoring   |  |    Name      |        |
|  |  Engine  |  |  Engine    |  |   Matching   |        |
|  +----------+  +------------+  +--------------+        |
|                            |                            |
|                            v                            |
|              +-------------------------+                |
|              |      REST API           |                |
|              |    (Express.js)         |                |
|              +-------------------------+                |
|                            |                            |
|                            v                            |
|              +-------------------------+                |
|              |      Frontend           |                |
|              |    (React + Vite)       |                |
|              +-------------------------+                |
+---------------------------------------------------------+
```

**Fonctionnement :**
1. Les donnees locales (clients, transactions) sont stockees en SQLite
2. Le moteur de detection tourne localement (pas d'appel API pour chaque transaction)
3. La liste de sanctions est synchronisee periodiquement quand internet est disponible
4. Le frontend communique avec le backend via REST API (meme en local)

## 3. Dossier Backend

```
backend/
+-- src/
|   +-- index.js              # Point d'entree Express
|   +-- config/
|   |   +-- database.js       # Configuration SQLite + Knex
|   +-- routes/
|   |   +-- clients.js        # /api/clients
|   |   +-- transactions.js   # /api/transactions
|   |   +-- alerts.js         # /api/alerts
|   |   +-- sanctions.js      # /api/sanctions
|   +-- controllers/
|   |   +-- clientController.js
|   |   +-- transactionController.js
|   |   +-- alertController.js
|   |   +-- sanctionsController.js
|   +-- services/
|   |   +-- ruleEngine.js     # Moteur de regles
|   |   +-- scoring.js        # Calcul de score
|   |   +-- matching.js       # Matching de noms
|   |   +-- justification.js  # Generation de justifications
|   +-- models/
|   |   +-- db.js             # Queries Knex
|   +-- seed/
|       +-- index.js          # Script de seed data
+-- migrations/
|   +-- 001_initial.js        # Migration schema DB
+-- package.json
+-- .env.example
```

## 4. Dossier Frontend

```
frontend/
+-- src/
|   +-- main.jsx              # Point d'entree React
|   +-- App.jsx               # Router principal
|   +-- index.css             # Styles globaux + Tailwind
|   +-- components/
|   |   +-- layout/
|   |   |   +-- Sidebar.jsx
|   |   |   +-- Header.jsx
|   |   +-- alerts/
|   |   |   +-- AlertList.jsx
|   |   |   +-- AlertCard.jsx
|   |   |   +-- AlertDetail.jsx
|   |   |   +-- AlertBadge.jsx
|   |   +-- dashboard/
|   |   |   +-- StatsCards.jsx
|   |   |   +-- Charts.jsx
|   |   +-- declarations/
|   |   |   +-- DeclarationDraft.jsx
|   |   +-- ui/
|   |       +-- Button.jsx
|   |       +-- Badge.jsx
|   |       +-- Modal.jsx
|   +-- pages/
|   |   +-- DashboardPage.jsx
|   |   +-- AlertsPage.jsx
|   |   +-- AlertDetailPage.jsx
|   |   +-- ClientsPage.jsx
|   |   +-- DeclarationsPage.jsx
|   +-- lib/
|       +-- api.js            # Client API fetch
|       +-- utils.js          # Helpers (formatage dates, etc.)
+-- index.html
+-- vite.config.js
+-- tailwind.config.js
+-- postcss.config.js
+-- package.json
```

## 5. Dossier Data

```
data/
+-- clients.json              # Clients synthetiques
+-- transactions.json         # Transactions synthetiques
+-- sanctions.json            # Liste de sanctions fictive
+-- sanctions_variants.json   # Variantes de noms pour matching
+-- rules_config.json         # Configuration des regles de detection
```

## 6. Flux de detection

```
Nouvelle transaction
        |
        v
+-------------------+
|  Regle 1: Montant |---- Score += X
|  inhabituel       |
+-------------------+
        |
        v
+-------------------+
|  Regle 2:         |
|  Structuring      |---- Score += X
+-------------------+
        |
        v
+-------------------+
|  Regle 3:         |
|  Velo cite        |---- Score += X
+-------------------+
        |
        v
+-------------------+
|  Regle 4:         |
|  Match sanctions  |---- Score += X (fort)
+-------------------+
        |
        v
+-------------------+
|  Regle 5:         |
|  Client PPE       |---- Score += X
+-------------------+
        |
        v
+-------------------+
|  Regle 6:         |
|  Solde global     |---- Score += X
+-------------------+
        |
        v
+-------------------+
|  SCORING FINAL    |
|  Score -> Palier  |
|  (faible/moyen/   |
|   eleve)          |
+-------------------+
        |
        v
+-------------------+
|  CREATION ALERTE  |
|  + Justification  |
|  automatique      |
+-------------------+
```

## 7. Technologies et versions

| Composant | Version | Justification |
|-----------|---------|---------------|
| Node.js | 18+ | LTS, leger |
| Express | 4.18 | Standard, bien documente |
| SQLite | - | Offline-first, pas de serveur |
| React | 18.x | Standard, hooks |
| Vite | 5.x | Build rapide |
| TailwindCSS | 3.4 | UI rapide, responsive |
| Zod | 3.22 | Validation des inputs |

## 8. Patterns architecturaux

### Backend
- **Service Layer** : Logique metier dans `services/`
- **Controller Pattern** : Route handlers dans `controllers/`
- **Repository Pattern** : Acces DB dans `models/db.js`
- **Middleware** : Validation Zod, auth (future)

### Frontend
- **Pages** : Un fichier par route/ecran
- **Components** : Composants reutilisables par domaine
- **Lib** : Utilitaires partages (api client, helpers)

### Base de donnees
- **Migrations** : Versioning du schema
- **Seed** : Donnees de test reproductibles
- **SQLite WAL** : Performance en lecture concurrente
