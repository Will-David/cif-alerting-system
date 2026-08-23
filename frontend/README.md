# Frontend -- CIF Alerting System

## Vue d'ensemble

Ce dossier contient l'interface utilisateur React du systeme de detection. Le frontend fournit un dashboard pour les compliance officers afin de consulter, valider ou rejeter des alertes et generer des declarations CENTIF.

## Stack technique

| Composant | Version | Role |
|-----------|---------|------|
| React | 18.x | UI library |
| Vite | 5.x | Bundler et dev server |
| React Router | 6.x | Routing cote client |
| TailwindCSS | 3.4 | Framework CSS utility-first |
| Lucide React | 0.303 | Icones vectorielles |
| date-fns | 3.0 | Manipulation de dates |
| clsx | 2.1 | Construction de classes CSS |

## Structure

```
frontend/
+-- src/
|   +-- main.jsx              # Point d'entree React
|   +-- App.jsx               # Router principal
|   +-- index.css             # Styles globaux + directives Tailwind
|   +-- components/
|   |   +-- layout/
|   |   |   +-- Sidebar.jsx   # Menu lateral de navigation
|   |   |   +-- Header.jsx    # En-tete de page
|   |   +-- alerts/
|   |   |   +-- AlertList.jsx     # Liste des alertes
|   |   |   +-- AlertCard.jsx     # Carte individuelle d'alerte
|   |   |   +-- AlertDetail.jsx   # Vue detaillee d'alerte
|   |   |   +-- AlertBadge.jsx    # Badge niveau de risque
|   |   +-- dashboard/
|   |   |   +-- StatsCards.jsx    # Cartes de statistiques
|   |   |   +-- Charts.jsx        # Graphiques
|   |   +-- declarations/
|   |   |   +-- DeclarationDraft.jsx  # Editeur de brouillon
|   |   +-- ui/
|   |       +-- Button.jsx        # Bouton standardise
|   |       +-- Badge.jsx         # Badge generique
|   |       +-- Modal.jsx         # Fenetre modale
|   +-- pages/
|   |   +-- DashboardPage.jsx     # Ecran d'accueil
|   |   +-- AlertsPage.jsx        # Liste des alertes
|   |   +-- AlertDetailPage.jsx   # Detail d'une alerte
|   |   +-- ClientsPage.jsx       # Liste des clients
|   |   +-- DeclarationsPage.jsx  # Brouillons de declarations
|   +-- lib/
|       +-- api.js                # Client API (fetch)
|       +-- utils.js              # Helpers (formatage, etc.)
+-- index.html                # HTML d'entree
+-- vite.config.js            # Configuration Vite
+-- tailwind.config.js        # Configuration Tailwind
+-- postcss.config.js         # Configuration PostCSS
+-- package.json
+-- .gitignore
+-- README.md                 # Ce fichier
```

## Demarrage

### Installation

```bash
cd frontend
npm install
```

### Lancement

```bash
npm run dev
```

Le frontend demarre sur `http://localhost:5173` et proxy les appels `/api` vers le backend sur `http://localhost:3001`.

### Build de production

```bash
npm run build
```

Le build genere un dossier `dist/` optimise pour le deploiement (Vercel, Netlify, etc.).

## Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | DashboardPage | Stats globales, alertes recentes |
| `/alerts` | AlertsPage | Liste filtrable des alertes |
| `/alerts/:id` | AlertDetailPage | Detail d'une alerte + justification |
| `/clients` | ClientsPage | Liste et detail des clients |
| `/declarations` | DeclarationsPage | Edition des brouillons CENTIF |

## Composants principaux

### AlertBadge
Affiche le niveau de risque avec un code couleur :
- `low` : Vert
- `medium` : Orange
- `high` : Rouge

### StatusBadge
Affiche le statut d'une alerte :
- `pending` : Gris (en attente)
- `confirmed` : Vert (confirmee)
- `rejected` : Rouge (rejetee)
- `filed` : Bleu (envoyee)

### Button
Boutons avec variants : `primary`, `danger`, `secondary`, `ghost`.

## Communication avec le backend

- **`../docs/FRONTEND-CONTRACT.md`** -- Contrat exhaustif pour le frontend (chaque endpoint, chaque type, chaque format d'erreur, donnees mock). Lire ce fichier en premier.
- **`../docs/API.md`** -- Vue d'ensemble des endpoints

Le client API est centralise dans `src/lib/api.js`. Tous les appels passent par ce module.

```javascript
import { api } from './lib/api';

// Exemple : charger les alertes
const data = await api.alerts.list({ status: 'pending' });
// data.alerts = tableau d'objets Alert
// data.stats = { pending, confirmed, rejected, total }
```

## Configuration

| Variable | Defaut | Description |
|----------|--------|-------------|
| `VITE_API_URL` | `http://localhost:3001/api` | URL de base du backend |

En production, definir `VITE_API_URL` dans `.env.production` pour pointer vers le backend deploye.

## Deploiement

Voir `../docs/DEPLOYMENT.md` pour le guide complet. En resume :
1. `npm run build` genere le dossier `dist/`
2. Depenser `dist/` sur Vercel, Netlify ou tout serveur static
3. Configurer `VITE_API_URL` pour pointer vers le backend
