# Regles de detection -- CIF Alerting System

## 1. Vue d'ensemble

Le moteur de regles evalue chaque transaction ou client selon 6 regles de detection. Chaque regle declenchee ajoute des points au score global.

```
Transaction/Client
        |
        v
+---------------------------------------------+
|           MOTEUR DE REGLES                   |
|                                              |
|  +-------------------------------------+    |
|  | Regle 1: Montant inhabituel         |    |
|  | Regle 2: Structuring                |    |
|  | Regle 3: Velo cite anormale         |    |
|  | Regle 4: Match sanctions            |    |
|  | Regle 5: Client PPE                 |    |
|  | Regle 6: Solde global cumule        |    |
|  +-------------------------------------+    |
|                    |                         |
|                    v                         |
|           Score total + justification        |
+---------------------------------------------+
```

## 2. Regle 1 -- Montant inhabituel

**Objectif :** Detecter un changement brutal dans le montant des transactions d'un client.

**Logique :**
```
Si (montant_transaction > moyenne_client * SEUIL_MULTIPLICATEUR)
   ET (montant_transaction > SEUIL_ABSOLU)
Alors --> Score += POIDS_R1
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `SEUIL_MULTIPLICATEUR` | 3.0 | Le montant doit etre X fois superieur a la moyenne |
| `SEUIL_ABSOLU` | 100000 FCFA | Montant plancher pour declencher |
| `POIDS_R1` | 25 | Points ajoutes au score |
| `PERIODE_HISTORIQUE` | 90 jours | Periode de calcul de la moyenne |

**Exemple :**
```
Client "Amadou Kone" :
- Moyenne des 90 derniers jours : 50 000 FCFA
- Nouveau depot : 900 000 FCFA
- 900 000 > 50 000 x 3 (150 000) --> OUI
- 900 000 > 100 000 --> OUI
- Regle declenchee --> Score += 25
```

**Justification generee :**
> "Le client [NOM] a effectue une transaction de [MONTANT] FCFA, soit [X] fois superieure a sa moyenne habituelle de [MOYENNE] FCFA sur les 90 derniers jours."

---

## 3. Regle 2 -- Structuring (fractionnement)

**Objectif :** Detecter un client qui fractionne ses transactions pour rester sous le seuil de declaration.

**Logique :**
```
Si (nb_transactions_depot same_client same_day >= SEUIL_NB_TRANSACTIONS)
   ET (total_cumule > SEUIL_CUMUL)
   ET (chaque_transaction < SEUIL_DECLARATION)
Alors --> Score += POIDS_R2
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `SEUIL_NB_TRANSACTIONS` | 3 | Nombre minimum de transactions suspectes |
| `SEUIL_CUMUL` | 400000 FCFA | Total cumule minimum |
| `SEUIL_DECLARATION` | 500000 FCFA | Seuil de declaration BCEAO |
| `POIDS_R2` | 40 | Points ajoutes au score |
| `PERIODE_STRUCTURING` | 24 heures | Fenetre de detection |

**Exemple :**
```
Client "Ibrahim Toure" effectue 4 depots en 24h :
- 09h00 : 480 000 FCFA (Agence Cotonou Centre)
- 11h30 : 480 000 FCFA (Agence Cotonou Centre)
- 14h00 : 480 000 FCFA (Agence Godomey)
- 16h00 : 480 000 FCFA (Agence Godomey)
- Total : 1 920 000 FCFA
- Chaque depot < 500 000 FCFA --> Sous le seuil individuellement
- Mais cumule --> 1 920 000 FCFA --> STRUCTURING detecte
- Score += 40
```

**Justification generee :**
> "Le client [NOM] a effectue [NB] depots de [MONTANT] FCFA chacun en [PERIODE], totalisant [TOTAL] FCFA. Ces transactions, prises isolement, restent sous le seuil de declaration de 500 000 FCFA, mais le cumul revele un pattern de structuring. Les depots ont ete effectues dans [NB_AGENCES] agences differentes."

**Detection multi-agences :**
Le structuring est aggrave si les transactions sont reparties entre plusieurs agences (indique une volonte de dissimulation).

---

## 4. Regle 3 -- Velo cite anormale

**Objectif :** Detecter une augmentation anormale de la frequence des transactions.

**Logique :**
```
Si (nb_transactions_periode > moyenne_periode * SEUIL_VELOCITE)
   ET (nb_transactions_periode > SEUIL_ABSOLU_VELOCITE)
Alors --> Score += POIDS_R3
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `SEUIL_VELOCITE` | 3.0 | Multiplicateur par rapport a la frequence moyenne |
| `SEUIL_ABSOLU_VELOCITE` | 10 transactions | Minimum absolu |
| `POIDS_R3` | 30 | Points ajoutes au score |
| `PERIODE_VELOCITE` | 7 jours | Fenetre d'analyse |

**Exemple :**
```
Client "Fatou Bamba" :
- Frequence habituelle : 2 transactions/semaine
- Sur les 7 derniers jours : 15 transactions
- 15 > 2 x 3 (6) --> OUI
- 15 > 10 --> OUI
- Velo cite anormale detectee --> Score += 30
```

**Justification generee :**
> "Le client [NOM] a effectue [NB] transactions en [PERIODE], soit [X] fois superieure a sa frequence habituelle de [FREQUENCE] transactions par semaine."

---

## 5. Regle 4 -- Matching sur liste de sanctions

**Objectif :** Verifier si un client correspond a une personne ou entite sur une liste de sanctions.

**Logique :**
```
Pour chaque client :
  Pour chaque entree de la liste de sanctions :
    Similarite = calcul_similarity(client.name, sanction.name)
    Si Similarite > SEUIL_SIMILARITE
    Alors --> Score += POIDS_R4 (fort)
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `SEUIL_SIMILARITE` | 0.80 | Score minimum de similarite (0-1) |
| `POIDS_R4` | 50 | Points ajoutes au score (impact fort) |
| `ALGO_MATCHING` | "hybrid" | Algorithm: "exact", "fuzzy", "hybrid" |

**Variantes de noms gerees :**

| Nom sanctionne | Variante client | Similarite |
|----------------|-----------------|------------|
| Amidou Zoumarou | Hamidou Zoumarou | 0.95 |
| Amidou Zoumarou | Amidou Zoumarrou | 0.98 |
| Binta Diallo | Binta Diallo-Sow | 0.85 |
| Moussa Cisse | Moussa Issaka Cisse | 0.82 |

**Justification generee :**
> "Le nom du client [NOM_CLIENT] presente une correspondance probable ([SCORE]%) avec l'entree [NOM_SANCTION] sur la liste [SOURCE] (raison : [RAISON]). Une verification manuelle est recommandee."

---

## 6. Regle 5 -- Client PPE (Personne Politiquement Exposee)

**Objectif :** Identifier et surveiller specifiquement les clients qui sont des PPE.

**Logique :**
```
Si (client.is_pep == true)
   ET (transaction anormale detectee par autre regle)
Alors --> Score += POIDS_R5
   ET Seuil des autres regles reduit de 30%
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `POIDS_R5` | 20 | Points ajoutes au score |
| `REDUCTION_SEUIL_PPE` | 0.7 | Seuil reduit de 30% pour PPE |
| `SURVEILLANCE_RENFORCEE` | true | Activer la surveillance speciale |

**Fonctionnement :**
1. Si le client est PPE, son compte est marque "risque renforce"
2. Les seuils des autres regles sont reduits de 30%
3. Exemple : si le seuil de structuring est de 400 000 FCFA, pour un PPE il devient 280 000 FCFA

**Justification generee :**
> "Le client [NOM] est identifie comme Personne Politiquement Exposee (PPE) - Fonction : [FONCTION]. Selon les directives BCEAO, les comptes PPE font l'objet d'une surveillance renforcee. [DETAILS_ALERTES]"

---

## 7. Regle 6 -- Solde global cumule

**Objectif :** Si un client possede plusieurs comptes, analyser le cumul global plutot que chaque compte isolement.

**Logique :**
```
Pour chaque client :
  total_global = SUM(balance tous les comptes)
  Si (total_global > SEUIL_GLOBAL)
   OU (total_movements_global > SEUIL_MOUVEMENTS)
Alors --> Score += POIDS_R6
```

**Parametres configurables :**

| Parametre | Valeur par defaut | Description |
|-----------|-------------------|-------------|
| `SEUIL_GLOBAL` | 5000000 FCFA | Seuil sur le solde total |
| `SEUIL_MOUVEMENTS` | 2000000 FCFA | Seuil sur les mouvements mensuels |
| `POIDS_R6` | 15 | Points ajoutes au score |

**Exemple :**
```
Client "Amina Sidibe" a 3 comptes :
- Compte 1 (epargne) : 2 000 000 FCFA
- Compte 2 (courant) : 1 500 000 FCFA
- Compte 3 (micro-credit) : 2 000 000 FCFA
- Total global : 5 500 000 FCFA > 5 000 000 FCFA
- Regle declenchee --> Score += 15
```

**Justification generee :**
> "Le client [NOM] possede [NB] comptes avec un solde global cumule de [TOTAL] FCFA. Les mouvements sur l'ensemble de ses comptes representent [MOUVEMENTS] FCFA ce mois-ci, depassant le seuil d'attention."

---

## 8. Configuration des regles

Le fichier `data/rules_config.json` permet de configurer les seuils.

## 9. Combinaison des regles

Le score total est la somme des poids des regles declenchees. Le palier est determine par le score total :

| Score total | Palier | Action |
|-------------|--------|--------|
| 0 - 20 | Faible | Aucune alerte, ou simple information |
| 21 - 60 | Moyen | Alerte a examiner, pas de blocage |
| 61 - 100 | Eleve | Alerte prioritaire, blocage potentiel |

**Exemples de combinaisons :**

| Scenario | Regles declenchees | Score | Palier |
|----------|-------------------|-------|--------|
| Depot 2x la moyenne | unusual_amount | 25 | Faible |
| Structuring simple | structuring | 40 | Moyen |
| Structuring + PPE | structuring + pep_flag | 60 | Moyen |
| Match sanctions | sanctions_match | 50 | Moyen |
| Structuring + sanctions + PPE | 3 regles | 110 --> 100 | Eleve |
