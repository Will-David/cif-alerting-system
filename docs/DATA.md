# Donnees synthetiques -- CIF Alerting System

## 1. Principe

**Aucune donnee reelle n'est utilisee.** Tous les clients, transactions et noms de sanctions sont crees artificiellement pour tester le systeme sans exposer d'informations personnelles.

## 2. Jeux de donnees

### 2.1 clients.json -- Clients fictifs

**15 clients** avec des profils varies pour tester toutes les regles.

**Structure :**
```json
{
  "id": "c001",
  "first_name": "Amadou",
  "last_name": "Kone",
  "date_of_birth": "1985-03-15",
  "national_id": "BJ-1985-03-15-1234",
  "phone": "+229 97 12 34 56",
  "address": "Quartier Haie Vive, Rue 123, Cotonou",
  "account_numbers": ["ACC-001", "ACC-002"],
  "is_pep": false,
  "pep_function": null,
  "risk_profile": "normal",
  "description": "Client standard, transactions regulieres"
}
```

**Profils des clients :**

| ID | Nom | Profil | Regles testees |
|----|-----|--------|----------------|
| c001 | Amadou Kone | normal | Cas de base |
| c002 | Ibrahim Toure | structuring | Regle 2 |
| c003 | Fatou Bamba | velocity | Regle 3 |
| c004 | Hamidou Zoumarou | sanctions_match | Regle 4 |
| c005 | Giscard Agossa | pep | Regle 5 |
| c006 | Amina Sidibe | cumulative_balance | Regle 6 |
| c007 | Moussa Issaka | normal | Cas de base |
| c008 | Kofi Mensah | normal | Cas de base |
| c009 | Adama Diallo | pep_high | Regles 2+5 |
| c010 | Binta Cisse | unusual_amount | Regle 1 |

### 2.2 transactions.json -- Transactions fictives

**50 transactions** reparties pour declencher chaque regle.

**Structure :**
```json
{
  "id": "t001",
  "client_id": "c001",
  "account_number": "ACC-001",
  "type": "deposit",
  "amount": 75000,
  "currency": "FCFA",
  "date": "2024-08-01T09:00:00Z",
  "branch": "Agence Cotonou Centre",
  "description": "Depot especes mensuel",
  "expected_result": "normal"
}
```

### 2.3 sanctions.json -- Liste de sanctions fictive

**10 entrees** avec des noms similaires aux clients de test.

**Structure :**
```json
{
  "id": "s001",
  "name": "Amidou Zoumarou",
  "aliases": ["Amidou Zoumarrou", "Hamidou Zoumarou", "Amidou Zoumaro"],
  "type": "person",
  "country": "Benin",
  "list_source": "GIABA",
  "reason": "Soupcon de blanchiment d'argent",
  "status": "active"
}
```

**Correspondances clients/sanctions :**

| Client | Sanction associee | Score attendu |
|--------|-------------------|---------------|
| Hamidou Zoumarou (c004) | Amidou Zoumarou (s001) | > 0.80 |
| Moussa Issaka (c007) | Moussa Cisse (s002) | < 0.70 |
| Binta Cisse (c010) | Binta Diallo (s003) | < 0.70 |

## 3. Scenarios de demo

### Scenario 1 : Structuring detecte
**Client :** Ibrahim Toure (c002)
**Transactions :** 4 depots de 480 000 FCFA en 24h
**Regle declenchee :** Structuring (R2)
**Score :** 40 (Moyen)
**Justification attendue :** Detection de fractionnement multi-agences

### Scenario 2 : Montant inhabituel
**Client :** Binta Cisse (c010)
**Transaction :** Depot de 900 000 FCFA (habitude: 150 000 FCFA)
**Regle declenchee :** Montant inhabituel (R1)
**Score :** 25 (Faible/Moyen)
**Justification attendue :** Transaction 6x superieure a la moyenne

### Scenario 3 : Velo cite anormale
**Client :** Fatou Bamba (c003)
**Transactions :** 15 transactions en 3 jours (habitude: 2/semaine)
**Regle declenchee :** Velo cite (R3)
**Score :** 30 (Moyen)
**Justification attendue :** Explosion soudaine d'activite

### Scenario 4 : Match sanctions
**Client :** Hamidou Zoumarou (c004)
**Nom sur liste :** Amidou Zoumarou (s001)
**Regle declenchee :** Sanctions (R4)
**Score :** 50 (Eleve)
**Justification attendue :** Correspondance probable avec liste GIABA

### Scenario 5 : Client PPE
**Client :** Giscard Agossa (c005)
**Fonction :** Conseiller municipal
**Regle declenchee :** PPE (R5)
**Score :** 20 (base PPE) + seuils reduits pour autres regles

### Scenario 6 : Solde global cumule
**Client :** Amina Sidibe (c006)
**Comptes :** 3 comptes totalisant > 5 000 000 FCFA
**Regle declenchee :** Solde global (R6)
**Score :** 15 (Faible)

### Scenario 7 : Multi-regles (cas complexe)
**Client :** Adama Diallo (c009) - PPE + structuring
**Regles :** PPE + Structuring
**Score :** 20 + 40 = 60 (Moyen/Eleve)
**Justification attendue :** Pattern suspect sur compte PPE

## 4. Donnees de calibration

### Montants moyens par client (pour Regle 1)

| Client | Montant moyen mensuel | Deviation std |
|--------|----------------------|---------------|
| c001 | 75 000 FCFA | 20 000 |
| c002 | 120 000 FCFA | 30 000 |
| c003 | 45 000 FCFA | 15 000 |
| c010 | 150 000 FCFA | 25 000 |

### Frequence moyenne (pour Regle 3)

| Client | Transactions/semaine |
|--------|---------------------|
| c001 | 2 |
| c003 | 15 (suspect) |
| c007 | 3 |

## 5. Script de seed

Le script `backend/src/seed/index.js` :
1. Cree la base SQLite
2. Insere les 15 clients
3. Insere les 50 transactions
4. Insere les 10 sanctions
5. Configure les 6 regles
6. Execute le moteur de detection
7. Gere les alertes generees

```bash
# Executer le seed
cd backend
npm run seed
```

## 6. Extensibilite

Pour ajouter de nouvelles donnees :
1. Modifier le fichier JSON correspondant dans `data/`
2. Relancer `npm run seed`
3. Les alertes seront regenerees automatiquement
