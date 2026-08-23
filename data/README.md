# Data -- CIF Alerting System

## Vue d'ensemble

Ce dossier contient les fichiers de donnees synthetiques utilises pour tester et demontrer le systeme. **Aucune donnee reelle n'est utilisee.**

## Contenu

```
data/
  rules_config.json       Configuration des 6 regles de detection
  clients.json            15 clients avec profils de risque
  transactions.json       63 transactions couvrant les 7 scenarios
  sanctions.json          10 sanctions (GIABA, ONU) avec aliases
  README.md               Ce fichier
```

## Fichiers

### rules_config.json

Configuration centralisee des 6 regles de detection. Ce fichier permet d'ajuster les seuils et poids sans modifier le code.

```json
{
  "rules": [
    { "name": "unusual_amount", "weight": 25, "params": { "multiplier": 3.0 } },
    { "name": "structuring", "weight": 40, "params": { "min_transactions": 3 } },
    { "name": "velocity", "weight": 30, "params": { "multiplier": 3.0 } },
    { "name": "sanctions_match", "weight": 50, "params": { "similarity_threshold": 0.80 } },
    { "name": "pep_flag", "weight": 20, "params": { "threshold_reduction": 0.7 } },
    { "name": "cumulative_balance", "weight": 15, "params": { "balance_threshold": 5000000 } }
  ],
  "scoring": {
    "levels": { "low": 0-20, "medium": 21-60, "high": 61-100 }
  }
}
```

### clients.json

15 clients avec des profils varies pour tester toutes les regles.

| ID | Nom | Profil | Regles testees |
|----|-----|--------|----------------|
| c001 | Amadou Kone | normal | Cas de base |
| c002 | Ibrahim Toure | structuring | Regle 2 -- 4 depots de 480k en 24h |
| c003 | Fatou Bamba | velocity | Regle 3 -- 15 tx en 3 jours |
| c004 | Hamidou Zoumarou | sanctions_match | Regle 4 -- nom GIABA |
| c005 | Giscard Agossa | pep | Regle 5 -- Conseiller municipal |
| c006 | Amina Sidibe | cumulative_balance | Regle 6 -- 3 comptes, 5.5M FCFA |
| c007 | Moussa Issaka | normal | Cas de base |
| c008 | Kofi Mensah | normal | Cas de base, faible activite |
| c009 | Adama Diallo | pep_high | Regles 2+5 -- PPE + structuring |
| c010 | Binta Cisse | unusual_amount | Regle 1 -- depot 900k vs moyenne 150k |
| c011 | Nana Diallo | normal | Cas de base, faible volume |
| c012 | Aboubacar Sangare | velocity_high | Velocity elevee + montant |
| c013 | Mariama Bamba | normal | Cas de base |
| c014 | Sekou Diallo | pep_normal | PPE sans anomalie |
| c015 | Awa Keita | structuring_small | Structuring a petite echelle |

### transactions.json

63 transactions couvrant les 7 scenarios de demo :

- **Scenario 1** : Structuring -- 4 depots de 480k en 24h (c002)
- **Scenario 2** : Montant inhabituel -- depot de 900k vs moyenne 150k (c010)
- **Scenario 3** : Velocity -- 15 transactions en 3 jours (c003)
- **Scenario 4** : Match sanctions -- nom similaire a GIABA (c004)
- **Scenario 5** : Client PPE -- surveillance renforcee (c005)
- **Scenario 6** : Solde global -- 3 comptes, 5.5M FCFA (c006)
- **Scenario 7** : Multi-regles -- PPE + structuring (c009)

Chaque transaction a un champ `expected_result` indiquant le scenario teste.

### sanctions.json

10 sanctions avec des alias pour tester le matching :

| ID | Nom | Source | Client associe | Score attendu |
|----|-----|--------|----------------|---------------|
| s001 | Amidou Zoumarou | GIABA | c004 (Hamidou Zoumarou) | > 0.80 |
| s002 | Moussa Issaka Cisse | GIABA | c007 (Moussa Issaka) | < 0.70 |
| s003 | Binta Diallo-Sow | ONU | c010 (Binta Cisse) | < 0.70 |
| s004 | Ibrahim Sangare | GIABA | c012 (Aboubacar Sangare) | > 0.80 |
| s005 | Fatoumata Toure | GIABA | -- | -- |
| s006 | Societe Miniere du Benin | GIABA | -- | -- |
| s007 | Moussa Bamba | ONU | -- | -- |
| s008 | Aboubacar Diallo | GIABA | c009 (Adama Diallo) | < 0.70 |
| s009 | Import-Export Kone & Fils | ONU | c001 (Amadou Kone) | < 0.70 |
| s010 | Aissatou Bello | GIABA | -- | -- |

## Utilisation

### Pour le developpement

Le script de seed charge les fichiers JSON et peuple la base SQLite :

```bash
cd backend
npm run seed
```

### Pour ajouter des donnees

1. Modifier le fichier JSON correspondant (clients.json, transactions.json, sanctions.json)
2. Relancer `npm run seed`
3. Les alertes seront regenerees automatiquement

### Pour ajuster les regles

Modifier `rules_config.json` directement. Les changements seront pris en compte au prochain `npm run seed`.

## Conventions

- Les montants sont en FCFA (entiers)
- Les dates sont au format ISO 8601
- Les IDs suivent le format c001, t001, s001 (pas de UUID pour la lisibilite)
- Les noms de sanctions incluent des variantes pour tester le matching
- Les UUIDs sont generes automatiquement lors de l'insertion en base
