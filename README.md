# CIF DigiCoop-WA+ -- AML/FT Alerting System

> Systeme de detection d'operations suspectes pour les Institutions de Microfinance (IMF) de la zone UEMOA

## Objectif

Ce projet est un MVP (Minimum Viable Product) developpe lors du Hackathon National Benin (18-20 septembre 2026) pour la thematique "Filtrage clients & conformite LBC/FT/FP".

Le systeme aide les Compliance Officers des IMF a :
- Detecter les transactions suspectes (structuring, montants inhabituels, velocite anormale)
- Identifier les clients a risque (PPE, matching sur listes de sanctions)
- Generer automatiquement des brouillons de declaration pour la CENTIF

## Architecture

```
+-------------------------------------------------------------+
|                     FRONTEND (React)                        |
|  +--------------+  +--------------+  +--------------+       |
|  |  Dashboard   |  | Alert Detail |  |  Declaration |       |
|  |  (Alertes)   |  |  (Justif.)   |  |   (Brouillon)|       |
|  +--------------+  +--------------+  +--------------+       |
+-------------------------------------------------------------+
                            |
                            v REST API
+-------------------------------------------------------------+
|                     BACKEND (Node.js)                       |
|  +--------------+  +--------------+  +--------------+       |
|  |   Rule       |  |   Scoring    |  |  Name        |       |
|  |   Engine     |  |   Engine     |  |  Matching    |       |
|  +--------------+  +--------------+  +--------------+       |
|                            |                                |
|  +------------------------------------------------------+  |
|  |                  SQLite (offline-first)               |  |
|  |  clients | transactions | alerts | sanctions_list     |  |
|  +------------------------------------------------------+  |
+-------------------------------------------------------------+
```

## Structure du projet

```
+-- backend/              # API Node.js + moteur de detection
+-- frontend/             # Dashboard React
+-- data/                 # Jeux de donnees synthetiques
+-- docs/                 # Documentation complete
|   +-- ARCHITECTURE.md   # Vue d'ensemble technique
|   +-- API.md            # Endpoints REST documentes
|   +-- DATABASE.md       # Schema de la base de donnees
|   +-- FRONTEND.md       # Structure des composants
|   +-- RULES.md          # Regles de detection
|   +-- SCORING.md        # Systeme de scoring
|   +-- MATCHING.md       # Module de matching de noms
|   +-- DATA.md           # Donnees synthetiques
|   +-- DEPLOYMENT.md     # Guide de deploiement
+-- projet-hackathon-cif-thematique1.pdf
```

## Demarrage rapide

### Pre requis
- Node.js 18+
- npm ou yarn

### Installation

```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

### Lancement

```bash
# Backend (avec donnees de test)
cd backend
npm run seed
npm run dev

# Frontend (dans un autre terminal)
cd frontend
npm run dev
```

## Donnees

Ce projet utilise uniquement des **donnees synthetiques** (aucune donnee reelle de clients). Voir `docs/DATA.md` pour le detail des jeux de test.

## Conformite

- Aucune donnee personnelle reelle n'est utilisee
- Le systeme est concu pour le respect des recommandations GAFI
- Principe d'inclusion financiere preserve (scoring par paliers, pas de blocage injustifie)

## Documentation

Pour comprendre le projet dans son ensemble, consultez les fichiers dans `docs/` :

1. [Architecture generale](docs/ARCHITECTURE.md)
2. [API REST](docs/API.md)
3. [Base de donnees](docs/DATABASE.md)
4. [Frontend React](docs/FRONTEND.md)
5. [Regles de detection](docs/RULES.md)
6. [Systeme de scoring](docs/SCORING.md)
7. [Matching de noms](docs/MATCHING.md)
8. [Donnees synthetiques](docs/DATA.md)
9. [Deploiement](docs/DEPLOYMENT.md)

## Equipe

- **Aryl** -- Backend & moteur de regles
- **Ange-Marie & Will-David** -- Frontend & UX
- **Exauce** (lead) -- Data, scoring & matching
- **Giscard** -- Securite, conformite & business

---

*Projet realise pour le Hackathon National Benin - CIF DigiCoop-WA+*
