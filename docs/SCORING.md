# Systeme de scoring -- CIF Alerting System

## 1. Vue d'ensemble

Le scoring est le mecanisme central qui transforme les resultats des regles de detection en un niveau de risque actionable pour le compliance officer.

```
+---------------------------------------------------------+
|                   SCORING ENGINE                         |
|                                                         |
|   Regle 1 ---+                                         |
|   Regle 2 ---+                                         |
|   Regle 3 ---+--> Score total --> Palier de risque     |
|   Regle 4 ---+                                         |
|   Regle 5 ---+                                         |
|   Regle 6 ---+                                         |
|                                                         |
|   0-20: Faible | 21-60: Moyen | 61-100: Eleve          |
+---------------------------------------------------------+
```

## 2. Principe

Chaque regle declenchee ajoute un **poids** (points) au score total. Le score est ensuite converti en **palier de risque** qui determine l'action a prendre.

**Avantage :** Le systeme est **explicable** -- on peut toujours dire exactement pourquoi un client a recu un certain niveau de risque.

## 3. Ponderation des regles

| Regle | Poids | Justification |
|-------|-------|---------------|
| Regle 1 : Montant inhabituel | 25 | Signal modere, peut etre legitime |
| Regle 2 : Structuring | 40 | Technique frauduleuse reconnue |
| Regle 3 : Velo cite anormale | 30 | Signal de comportement suspect |
| Regle 4 : Match sanctions | 50 | Impact reglementaire fort |
| Regle 5 : Client PPE | 20 | Surveillance renforcee (pas un risque en soi) |
| Regle 6 : Solde global | 15 | Information complementaire |

**Score maximum theorique :** 180 (toutes regles declenchees)
**Score pratique plafonne a :** 100

## 4. Paliers de risque

### Faible (0 - 20 points)

**Signification :**
- Aucune regle declenchee, ou regle mineure isolee
- Comportement normal du client

**Actions :**
- Pas d'alerte generee
- Ou alerte "informationnelle" (optionnel)
- Aucune action requise du compliance officer

**Exemple :**
```
Client "Kofi Mensah" :
- Depot de 150 000 FCFA
- Moyenne : 120 000 FCFA
- 150 000 < 120 000 x 3 (360 000)
- Aucune regle declenchee
- Score : 0 --> Faible --> Pas d'alerte
```

---

### Moyen (21 - 60 points)

**Signification :**
- Une ou deux regles declenchees avec impact modere
- Comportement inhabituel mais pas necessairement frauduleux

**Actions :**
- Alerte generee avec justification
- Le compliance officer doit examiner
- Pas de blocage automatique
- Delai de traitement recommande : 48h

**Exemples :**

**Scenario A : Montant inhabituel seul**
```
Score : 25 (Regle 1 seule)
Action : Alerte a examiner
Justification : "Transaction 3x superieure a la moyenne"
```

**Scenario B : Structuring simple**
```
Score : 40 (Regle 2 seule)
Action : Alerte prioritaire
Justification : "4 depots de 480 000 FCFA en 24h"
```

**Scenario C : Structuring + PPE**
```
Score : 40 + 20 = 60 (Regles 2 + 5)
Action : Alerte haute priorite
Justification : "Structuring detecte sur compte PPE"
```

---

### Eleve (61 - 100 points)

**Signification :**
- Plusieurs regles combinees OU regle a fort impact (sanctions)
- Comportement tres suspect

**Actions :**
- Alerte prioritaire generee
- Le compliance officer doit traiter dans les 24h
- Blocage potentiel en attendant verification
- Declaration CENTIF pre-generee

**Exemples :**

**Scenario A : Match sanctions**
```
Score : 50 (Regle 4 seule)
Action : Alerte haute priorite + blocage potentiel
Justification : "Nom similaire a liste GIABA"
```

**Scenario B : Structuring + Montant + Velo cite**
```
Score : 40 + 25 + 30 = 95
Action : Alerte critique + blocage recommande
Justification : "Pattern multi-regles detecte"
```

**Scenario C : Tout combine**
```
Score : 40 + 25 + 30 + 50 + 20 = 165 --> plafonne a 100
Action : Alerte critique + blocage obligatoire
Justification : "Combinaison suspecte multi-criteres"
```

## 5. Calcul detaille

### Score par transaction

```javascript
function calculateTransactionScore(transaction, client, context) {
  let score = 0;
  const rulesTriggered = [];

  // Regle 1 : Montant inhabituel
  if (isUnusualAmount(transaction, client, context)) {
    score += RULES.unusual_amount.weight;
    rulesTriggered.push({
      rule: 'unusual_amount',
      score: RULES.unusual_amount.weight,
      description: generateUnusualAmountDescription(transaction, client)
    });
  }

  // Regle 2 : Structuring
  if (isStructuring(transaction, client, context)) {
    score += RULES.structuring.weight;
    rulesTriggered.push({
      rule: 'structuring',
      score: RULES.structuring.weight,
      description: generateStructuringDescription(transaction, client, context)
    });
  }

  // Regle 3 : Velo cite
  if (isAbnormalVelocity(transaction, client, context)) {
    score += RULES.velocity.weight;
    rulesTriggered.push({
      rule: 'velocity',
      score: RULES.velocity.weight,
      description: generateVelocityDescription(client)
    });
  }

  // Regle 4 : Sanctions
  const sanctionsMatch = checkSanctionsMatch(client);
  if (sanctionsMatch) {
    score += RULES.sanctions_match.weight;
    rulesTriggered.push({
      rule: 'sanctions_match',
      score: RULES.sanctions_match.weight,
      description: generateSanctionsDescription(client, sanctionsMatch)
    });
  }

  // Regle 5 : PPE (reduction des seuils)
  if (client.is_pep) {
    score += RULES.pep_flag.weight;
    applyPEPThresholdReduction(context);
  }

  // Regle 6 : Solde global
  if (isHighCumulativeBalance(client, context)) {
    score += RULES.cumulative_balance.weight;
    rulesTriggered.push({
      rule: 'cumulative_balance',
      score: RULES.cumulative_balance.weight,
      description: generateCumulativeDescription(client)
    });
  }

  // Plafonnement a 100
  score = Math.min(score, 100);

  return {
    score,
    riskLevel: getRiskLevel(score),
    rulesTriggered,
    rulesDetail: rulesTriggered.map(r => ({
      rule: r.rule,
      score: r.score,
      description: r.description
    }))
  };
}
```

### Conversion score --> palier

```javascript
function getRiskLevel(score) {
  if (score <= 20) return 'low';      // Faible
  if (score <= 60) return 'medium';   // Moyen
  return 'high';                       // Eleve
}
```

## 6. Scoring client (agrege)

Le score d'un client est le score **maximum** de toutes ses alertes actives (non resolues).

```javascript
function calculateClientRiskScore(clientId) {
  const activeAlerts = getActiveAlerts(clientId);

  if (activeAlerts.length === 0) {
    return { score: 0, level: 'low' };
  }

  const maxScore = Math.max(...activeAlerts.map(a => a.risk_score));

  return {
    score: maxScore,
    level: getRiskLevel(maxScore)
  };
}
```

## 7. Ajustements et modificateurs

### Bonus PPE
Un client PPE recoit automatiquement +20 points de base.

### Decroissance temporelle
Les alertes anciennes voient leur score diminuer de 10% par mois sans activite suspecte nouvelle.

### Reduction de seuil PPE
Pour un client PPE, les seuils des autres regles sont reduits de 30% :
```javascript
const adjustedThreshold = baseThreshold * 0.7; // Reduction de 30%
```

## 8. Personnalisation

Les poids et seuils sont configurables dans `data/rules_config.json`. Cela permet d'ajuster le systeme sans modifier le code.

**Pour augmenter la sensibilite au structuring :**
```json
{
  "name": "structuring",
  "weight": 50
}
```

**Pour reduire les faux positifs sur les montants :**
```json
{
  "name": "unusual_amount",
  "params": {
    "multiplier": 4.0
  }
}
```

## 9. Metriques de performance

A mesurer pendant le MVP :

| Metrique | Objectif | Description |
|----------|----------|-------------|
| Taux de faux positifs | < 30% | Alertes rejetees / total alertes |
| Taux de faux negatifs | < 5% | Cas suspects non detectes |
| Temps de calcul | < 100ms | Par transaction |
| Couverture des regles | 100% | Toutes les regles implementees |

## 10. Ameliorations futures

- **Poids adaptatifs** : Ajuster les poids selon le retour des compliance officers
- **Regles personnalisables** : Permettre aux IMF de configurer leurs propres seuils
- **Machine Learning** : Utiliser les donnees historiques pour affiner les poids (apres validation reglementaire)
- **Seuils regionaux** : Adapter les seuils selon le pays UEMOA
