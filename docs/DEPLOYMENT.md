# Guide de deploiement -- CIF Alerting System

## 1. Vue d'ensemble

Le systeme peut etre deploye de deux manieres :
1. **Local (offline-first) :** Pour une IMF avec connexion limitee
2. **En ligne (demo) :** Pour le jury du hackathon via une URL publique

## 2. Deploiement local

### 2.1 Pre requis

- Node.js 18+ (https://nodejs.org/)
- npm ou yarn
- Un navigateur web moderne

### 2.2 Installation

```bash
# Cloner le depot
git clone https://github.com/equipe/cif-alerting-system.git
cd cif-alerting-system

# Installer les dependances backend
cd backend
npm install

# Installer les dependances frontend
cd ../frontend
npm install

# Retourner a la racine
cd ..
```

### 2.3 Configuration

Creer le fichier `backend/.env` :

```bash
# Backend
PORT=3001
NODE_ENV=development
DB_PATH=./data/data.db

# Frontend (optionnel)
VITE_API_URL=http://localhost:3001/api
```

### 2.4 Initialisation

```bash
# Creer la base de donnees avec les donnees de test
cd backend
npm run seed
```

### 2.5 Lancement

**Terminal 1 - Backend :**
```bash
cd backend
npm run dev
# --> Serveur demarre sur http://localhost:3001
```

**Terminal 2 - Frontend :**
```bash
cd frontend
npm run dev
# --> Frontend accessible sur http://localhost:5173
```

### 2.6 Verification

1. Ouvrir http://localhost:5173
2. Le dashboard doit s'afficher avec les stats
3. Naviguer vers "Alertes" pour voir les alertes generees
4. Tester la creation d'une transaction

## 3. Deploiement en ligne (Demo hackathon)

### 3.1 Choix de la plateforme

| Plateforme | Type | Usage |
|------------|------|-------|
| **Render** | Backend + DB | API Node.js + SQLite |
| **Vercel** | Frontend | Static build React |
| **Railway** | Alternative backend | Plus simple que Render |

### 3.2 Deploiement Backend (Render)

#### Etape 1 : Preparer le backend

Le backend doit etre pret pour la production :

```bash
# Backend package.json scripts
{
  "scripts": {
    "start": "node src/index.js",
    "seed": "node src/seed/index.js"
  }
}
```

#### Etape 2 : Creer un compte Render

1. Aller sur https://render.com
2. Creer un compte gratuit
3. Cliquer "New" --> "Web Service"

#### Etape 3 : Configurer le service

| Champ | Valeur |
|-------|--------|
| Name | `cif-alerting-backend` |
| Region | `Oregon` (ou la plus proche) |
| Runtime | `Node` |
| Build Command | `npm install && npm run seed` |
| Start Command | `npm start` |

#### Etape 4 : Variables d'environnement

Dans le dashboard Render, ajouter :

```
NODE_ENV=production
PORT=10000
DB_PATH=./data/data.db
```

#### Etape 5 : Deployer

- Render va builder et demarrer le service
- L'URL sera quelque chose comme : `https://cif-alerting-backend.onrender.com`
- Tester : `https://cif-alerting-backend.onrender.com/api/dashboard`

### 3.3 Deploiement Frontend (Vercel)

#### Etape 1 : Configurer le frontend

Creer `frontend/.env.production` :

```
VITE_API_URL=https://cif-alerting-backend.onrender.com/api
```

#### Etape 2 : Creer un compte Vercel

1. Aller sur https://vercel.com
2. Creer un compte avec GitHub
3. Cliquer "New Project"

#### Etape 3 : Importer le depot

1. Selectionner le depot GitHub
2. Choisir le dossier `frontend`
3. Configurer :
   - Framework : `Vite`
   - Build Command : `npm run build`
   - Output Directory : `dist`

#### Etape 4 : Deployer

- Vercel va builder et deployer automatiquement
- L'URL sera : `https://cif-alerting-frontend.vercel.app`
- Tester en ouvrant l'URL

### 3.4 Alternative : Railway

Railway est plus simple :

1. Aller sur https://railway.app
2. "New Project" --> "Deploy from GitHub"
3. Selectionner le depot
4. Railway detecte automatiquement Node.js
5. Ajouter les variables d'environnement
6. Deployer

## 4. Configuration Production

### 4.1 Variables d'environnement

| Variable | Developpement | Production |
|----------|---------------|------------|
| `NODE_ENV` | `development` | `production` |
| `PORT` | `3001` | `10000` (Render) |
| `DB_PATH` | `./data/data.db` | `./data/data.db` |
| `VITE_API_URL` | `http://localhost:3001/api` | URL Render |

### 4.2 CORS

Le backend doit accepter les requetes du frontend :

```javascript
// backend/src/index.js
const cors = require('cors');

app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://cif-alerting-frontend.vercel.app'
  ],
  credentials: true
}));
```

### 4.3 Securite (basique pour MVP)

```javascript
// Helmet pour les headers de securite
const helmet = require('helmet');
app.use(helmet());

// Rate limiting simple
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // 100 requetes
});
app.use('/api/', limiter);
```

## 5. Monitoring

### 5.1 Health Check

```javascript
// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '0.1.0',
    uptime: process.uptime(),
    database: 'connected'
  });
});
```

### 5.2 Logs

```javascript
// Morgan pour les logs HTTP
const morgan = require('morgan');
app.use(morgan('combined'));
```

## 6. Backup (offline)

Pour une IMF qui utilise l'outil en local :

```bash
# Backup manuel
cp backend/data/data.db backups/data_$(date +%Y%m%d_%H%M%S).db

# Backup automatique (cron)
0 2 * * * /path/to/backup_script.sh
```

Script de backup :
```bash
#!/bin/bash
BACKUP_DIR="/backups"
DB_PATH="/path/to/backend/data/data.db"
DATE=$(date +%Y%m%d_%H%M%S)
cp $DB_PATH $BACKUP_DIR/data_$DATE.db
# Garder les 30 derniers backups
ls -t $BACKUP_DIR/data_*.db | tail -n +31 | xargs rm
```

## 7. Mise a jour

### 7.1 Mise a jour du code

```bash
# Telecharger les changements
git pull origin main

# Reinstaller les dependances si necessaire
cd backend && npm install
cd ../frontend && npm install

# Relancer les migrations si necessaire
cd backend && npx knex migrate:latest

# Redemarrer
# Backend : Ctrl+C puis npm run dev
# Frontend : automatique avec Vite
```

### 7.2 Mise a jour des sanctions

La liste de sanctions doit etre mise a jour regulierement :

```bash
# Synchroniser les nouvelles sanctions
curl -X POST https://your-backend.onrender.com/api/sanctions/sync
```

## 8. Depannage

### Probleme : "Cannot find module"

```bash
rm -rf node_modules
npm install
```

### Probleme : "Port deja utilise"

```bash
# Linux/Mac
lsof -i :3001
kill -9 <PID>

# Ou changer le port dans .env
PORT=3002
```

### Probleme : "Database is locked"

SQLite ne supporte pas l'ecriture concurrente. Verifier qu'un seul processus utilise la DB.

### Probleme : CORS error

Verifier que le frontend appelle la bonne URL du backend dans `VITE_API_URL`.

## 9. Architecture de deploiement

```
+---------------------------------------------------------+
|                    PRODUCTION                            |
|                                                         |
|  +--------------+         +--------------+              |
|  |   Vercel     |  HTTPS  |   Render     |              |
|  |  (Frontend)  |-------->|  (Backend)   |              |
|  |  React App   |         |  Node.js     |              |
|  +--------------+         |  + SQLite    |              |
|                           +--------------+              |
|                                |                        |
|                                v                        |
|                         +--------------+                |
|                         |  data.db     |                |
|                         |  (persistant)|                |
|                         +--------------+                |
+---------------------------------------------------------+
```

**Note :** Pour le MVP, SQLite suffit. Pour une production a grande echelle, migrer vers PostgreSQL.
