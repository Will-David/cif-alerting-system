# Guide de deploiement - CIF Alerting System

Stack : Supabase (PostgreSQL) + Render (Backend API) + Vercel (Frontend React)

---

## Etape 1 : Creer le projet Supabase

1. Aller sur https://supabase.com et creer un compte
2. Cliquer "New Project" et remplir :
   - Organization : creer ou choisir
   - Project name : cif-alerting-system
   - Database password : choisir un mot de passe fort
   - Region : West Africa (ou la plus proche)
3. Attendre que le projet soit pret (1-2 minutes)
4. Copier les informations de connexion :
   - Aller dans Project Settings > Database
   - Copier la "Connection string" > URI
   - Elle ressemble a : postgresql://postgres.[REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres

## Etape 2 : Peupler la base Supabase

1. Dans le dashboard Supabase, aller dans SQL Editor
2. Copier le contenu de backend/src/db/migrate.sql
3. Coller dans l'editeur SQL et cliquer "Run" pour creer les tables
4. Copier le contenu de backend/seed.sql
5. Coller dans l'editeur SQL et cliquer "Run" pour peupler les donnees
6. Verifier dans Table Editor que les 6 tables sont creees avec les donnees

## Etape 3 : Deployer le backend sur Render

1. Aller sur https://render.com et creer un compte
2. Cliquer "New" > "Web Service"
3. Connecter le depot GitHub (cif-alerting-system)
4. Remplir les parametres :
   - Name : cif-backend
   - Runtime : Node
   - Build Command : cd backend && npm install
   - Start Command : cd backend && node src/index.js
   - Plan : Free
5. Ajouter les variables d'environnement :
   - NODE_ENV = production
   - DATABASE_URL = (la connexion Supabase copiee a l'etape 1)
   - PORT = 10000
6. Cliquer "Create Web Service"
7. Attendre le premier deploiement (2-3 minutes)
8. Copier l'URL du service (ex: https://cif-backend.onrender.com)

## Etape 4 : Mettre a jour vercel.json avec l'URL du backend

1. Ouvrir frontend/vercel.json
2. Remplacer https://cif-backend.onrender.com par l'URL reelle du backend Render
3. Pusher le changement

## Etape 5 : Deployer le frontend sur Vercel

1. Aller sur https://vercel.com et creer un compte
2. Cliquer "New Project"
3. Importer le depot GitHub (cif-alerting-system)
4. Configurer :
   - Framework Preset : Vite
   - Root Directory : frontend
   - Build Command : npm run build
   - Output Directory : dist
5. Cliquer "Deploy"
6. Attendre le deploiement (1 minute)
7. Copier l'URL du frontend (ex: https://cif-alerting.vercel.app)

## Etape 6 : Tester le deploiement

1. Ouvrir l'URL Vercel dans le navigateur
2. Verifier que le Dashboard affiche les stats
3. Tester la page Alertes
4. Tester la page Clients
5. Tester la verification de sanctions

---

## Variables d'environnement

### Backend (Render)

| Variable | Valeur | Description |
|----------|--------|-------------|
| NODE_ENV | production | Environnement |
| DATABASE_URL | postgresql://... | Connexion Supabase |
| PORT | 10000 | Port du serveur |

### Frontend (Vercel)

Aucune variable d'environnement necessaire. Le proxy est dans vercel.json.

---

## Troubleshooting

### Le backend ne demarre pas sur Render

- Verifier les logs dans le dashboard Render
- Verifier que DATABASE_URL est correct
- Verifier que les tables ont ete creees dans Supabase

### Le frontend ne charge pas les donnees

- Verifier que le backend est actif sur Render
- Verifier que vercel.json pointe vers la bonne URL backend
- Ouvrir les outils developpeur (F12) et verifier les appels API

### Erreur CORS

- Le backend doit accepter les requetes depuis Vercel
- Verifier que CORS est configure dans backend/src/index.js

---

## Architecture de production

```
Navigateur
    |
    v
Vercel (https://cif-alerting.vercel.app)
    |
    |-- Frontend React (fichiers statiques CDN)
    |
    |-- Proxy /api/* --> Render Backend
                          |
                          v
                    Render (https://cif-backend.onrender.com)
                          |
                          |-- Express.js (API REST)
                          |
                          v
                    Supabase PostgreSQL
```
