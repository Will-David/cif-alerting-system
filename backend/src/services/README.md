# Services

Les services contiennent la logique metier du systeme.

## matching.js

Module de matching de noms ouest-africains contre les listes de sanctions.

**Algorithmes :**
- Exact (30%) : comparaison apres normalisation
- Fuzzy (40%) : Levenshtein via string-similarity
- Phonetic (30%) : Metaphone adapte aux noms ouest-africains

**Fonctions principales :**
- `checkClient(clientName, sanctionsList, threshold)` -- verifie un nom contre toute la liste
- `findBestMatches(clientName, sanctionsList, limit)` -- top N correspondances
- `normalize(name)` -- normalisation (accents, casse, espaces)
- `calculateHybridScore(a, b)` -- score combine 0-1

**Voir :** `docs/MATCHING.md`

## rules.js

Moteur de 6 regles de detection d'anomalies. Chaque regle retourne `{ triggered, score, detail }`.

| Regle | Poids | Description |
|-------|-------|-------------|
| unusual_amount | 25 | Depot > 3x la moyenne du client |
| structuring | 40 | 3+ depots < seuil BCEAO en 24h |
| velocity | 30 | Frequence 3x superieure |
| sanctions_match | 50 | Nom similaire a une sanction |
| pep_flag | 20 | Client PPE (+ reduction seuils 30%) |
| cumulative_balance | 15 | Solde global > 5M FCFA |

**Fonction principale :**
```javascript
const result = rules.evaluateAll(transaction, client, { sanctionsList });
// { score: 45, riskLevel: 'medium', rulesTriggered: ['structuring'], rulesDetail: [...] }
```

**Voir :** `docs/RULES.md`, `docs/SCORING.md`

## justification.js

Genere les textes de justification pour les alertes et les declarations CENTIF.

**Fonctions :**
- `generateAlertText(client, rulesDetail)` -- texte d'alerte
- `generateDeclaration(client, alert, transaction)` -- contenu declaration CENTIF

**Voir :** `docs/API-FULL.md` (format des declarations)
