# Documentation -- CIF Alerting System

## Vue d'ensemble

Ce dossier contient toute la documentation technique du projet. Chaque fichier couvre un aspect specifique du systeme. Lisez-les dans l'ordre pour une comprehension complete.

## Index des documents

### 1. Architecture generale

**Fichier :** `ARCHITECTURE.md`

Vue d'ensemble du systeme : couches technique, principle offline-first, structure des dossiers, flux de detection, technologies utilisees et patterns architecturaux.

**A lire en premier** pour comprendre comment tout s'assemble.

### 2. API REST

**Fichiers :** `API.md` et `API-FULL.md`

`API-FULL.md` est le contrat exhaustif. Chaque endpoint avec tous les champs, types, status codes, erreurs. A lire en premier.

`API.md` est la vue d'ensemble. Resume rapide de tous les endpoints :
- Clients (CRUD)
- Transactions (CRUD + detection)
- Alerts (liste, detail, validation, rejet)
- Declarations (brouillons CENTIF)
- Sanctions (liste, verification, synchronisation)
- Dashboard (statistiques agregees)

Chaque endpoint inclut les parametres, les exemples de requete/reponse et les codes HTTP.

### 3. Base de donnees

**Fichier :** `DATABASE.md`

Schema complet de la base SQLite :
- 6 tables (clients, transactions, alerts, declarations, sanctions, rules_config)
- Index et contraintes
- Relations entre tables
- Requetes SQL courantes
- Guide de migration et backup

### 4. Frontend React

**Fichiers :** `FRONTEND.md` et `FRONTEND-CONTRACT.md`

`FRONTEND-CONTRACT.md` est le contrat pour le frontend dev. Chaque endpoint appele, les types TypeScript, les donnees mock, les constantes UI. A lire en premier.

`FRONTEND.md` est la structure technique (composants, pages, routing) :
- 5 pages (Dashboard, Alerts, AlertDetail, Clients, Declarations)
- Composants UI reutilisables
- Client API
- Theme et design (couleurs, typographie)
- Responsive et accessibilite
- Routes

### 5. Regles de detection

**Fichier :** `RULES.md`

Documentation detaillee des 6 regles :
1. Montant inhabituel
2. Structuring (fractionnement)
3. Velo cite anormale
4. Match sur liste de sanctions
5. Client PPE
6. Solde global cumule

Chaque regle inclut la logique, les parametres configurables, des exemples concrets et les justifications generees.

### 6. Systeme de scoring

**Fichier :** `SCORING.md**

Mecanisme de transformation des regles en niveaux de risque :
- Ponderation des regles
- Paliers (faible/moyen/eleve)
- Calcul detaille avec code
- Scoring agrege par client
- Ajustements et modificateurs

### 7. Matching de noms

**Fichier :** `MATCHING.md`

Module de comparaison de noms optimise pour l'Afrique de l'Ouest :
- Approche hybride (exact + fuzzy + phonetique)
- Variantes de noms ouest-africains
- Algorithmes et bibliotheques
- Tests de calibration
- Cas limites

### 8. Donnees synthetiques

**Fichier :** `DATA.md`

Jeux de donnees de test :
- 15 clients avec profils varies
- 50 transactions
- 10 sanctions avec variantes
- 7 scenarios de demo detailles
- Donnees de calibration

### 9. Deploiement

**Fichier :** `DEPLOYMENT.md`

Guide complet de mise en production :
- Deploiement local (offline-first)
- Deploiement en ligne (Render + Vercel)
- Configuration production
- Monitoring et logs
- Backup
- Depannage

## Autres ressources

| Document | Emplacement | Description |
|----------|-------------|-------------|
| README racine | `../README.md` | Vue d'ensemble du projet |
| Reglement hackathon | `../projet-hackathon-cif-thematique1.pdf` | Cahier des charges |
| Backend docs | `../backend/README.md` | Documentation du backend |
| Frontend docs | `../frontend/README.md` | Documentation du frontend |
| Data docs | `../data/README.md` | Documentation des donnees |

## Pour les LLM

Si vous etes un LLM qui travaillez sur ce projet, voici l'ordre recommande :

1. Lire `ARCHITECTURE.md` pour la vue d'ensemble
2. Lire `API.md` pour comprendre les endpoints
3. Lire `DATABASE.md` pour le schema
4. Lire `RULES.md` pour la logique metier
5. Lire `SCORING.md` pour le scoring
6. Consulter les autres documents selon les besoins

Tous les fichiers sont dans `docs/` et sont references dans ce README.
