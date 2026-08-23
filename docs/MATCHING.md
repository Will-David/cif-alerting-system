# Module de matching de noms -- CIF Alerting System

## 1. Objectif

Comparer les noms des clients aux listes de sanctions (GIABA, ONU) en tolerant les variantes d'orthographe, particulierement pour les **noms ouest-africains**.

**Probleme resolu :** Les outils de matching commerciaux sont calibres sur des noms occidentaux et echouent souvent sur les noms africains (transcription variable, absence de caracteres speciaux, variantes locales).

## 2. Approche hybride

Le module utilise **trois algorithmes complementaires** :

```
+---------------------------------------------------------+
|                  MATCHING ENGINE                         |
|                                                         |
|  +--------------+  +--------------+  +--------------+   |
|  |   Exact      |  |   Fuzzy      |  |   Phonetic   |   |
|  |   Match      |  |   Match      |  |   Match      |   |
|  +------+-------+  +------+-------+  +------+-------+   |
|         |                 |                 |            |
|         +--------+--------+--------+--------+            |
|                  |                 |                     |
|                  v                 v                     |
|         +-------------------------------+               |
|         |     Score hybride combine     |               |
|         +-------------------------------+               |
+---------------------------------------------------------+
```

### 2.1 Exact Match (poids : 30%)
Comparaison exacte apres normalisation.

**Normalisation :**
1. Minuscules
2. Suppression des accents (e accent --> e)
3. Suppression des espaces multiples
4. Suppression des tirets et apostrophes

**Exemple :**
```
"Amidou Zoumarou" --> "amidou zoumarou"
"  Amidou   Zoumarou " --> "amidou zoumarou"
--> Match exact : Score = 100 x 0.30 = 30
```

### 2.2 Fuzzy Match (poids : 40%)
Comparaison par similarite de chaines.

**Algorithmes utilises :**
- **Levenshtein distance** : Nombre d'operations pour transformer un nom en l'autre
- **Jaro-Winkler** : Similarite basee sur les caracteres communs
- **Token Sort** : Compare les tokens (mots) meme si l'ordre change

**Bibliotheque :** `string-similarity` + `fuse.js`

**Exemple :**
```
"Amidou Zoumarou" vs "Hamidou Zoumarrou"
- Levenshtein : distance 2 (H ajoute, r ajoute)
- Jaro-Winkler : 0.92
--> Score : 0.92 x 0.40 = 0.368
```

### 2.3 Phonetic Match (poids : 30%)
Comparaison par sonorite.

**Algorithme :** Double Metaphone adapte pour les noms ouest-africains.

**Variantes phonetiques gerees :**

| Nom de base | Variantes phonetiques |
|-------------|----------------------|
| Zoumarou | Zoumarrou, Zoumaru, Zoumaroo |
| Diallo | Dialo, Jallo, Dyalo |
| Cisse | Cisse, Sisse, Sise |
| Toure | Toure, Toueree, Touree |
| Bamba | Bambaa, Bamba |

**Exemple :**
```
"Amidou Zoumarou" --> Metaphone: "AMT ZMRR"
"Hamidou Zoumarrou" --> Metaphone: "HMT ZMRR"
--> Score phonetique : 0.85 x 0.30 = 0.255
```

## 3. Score hybride

Le score final est la combinaison ponderee des trois scores :

```javascript
function calculateHybridScore(name1, name2) {
  const exactScore = calculateExactScore(name1, name2);
  const fuzzyScore = calculateFuzzyScore(name1, name2);
  const phoneticScore = calculatePhoneticScore(name1, name2);

  const hybridScore =
    (exactScore * 0.30) +
    (fuzzyScore * 0.40) +
    (phoneticScore * 0.30);

  return hybridScore;
}
```

**Exemple complet :**
```
Client : "Amidou Zoumarou"
Sanction : "Hamidou Zoumarrou"

Exact : 0.0 (pas de match exact apres normalisation)
Fuzzy : 0.92
Phonetic : 0.85

Score hybride = (0.0 x 0.30) + (0.92 x 0.40) + (0.85 x 0.30)
             = 0 + 0.368 + 0.255
             = 0.623

Seuil : 0.80 --> PAS DE MATCH (0.623 < 0.80)
```

**Autre exemple :**
```
Client : "Hamidou Zoumarrou"  (variantes ouest-africaines)
Sanction : "Amidou Zoumarou"

Exact : 0.3 (Zoumarrou vs Zoumarou = proche)
Fuzzy : 0.97
Phonetic : 0.95

Score hybride = (0.3 x 0.30) + (0.97 x 0.40) + (0.95 x 0.30)
             = 0.09 + 0.388 + 0.285
             = 0.763

Seuil : 0.80 --> MATCH PROBABLE (0.763 ~ 0.80)
```

## 4. Variantes de noms ouest-africains

### 4.1 Prefixes variables

| Prefixe 1 | Prefixe 2 | Exemple |
|-----------|-----------|---------|
| Hamidou | Amidou | Hamidou --> Amidou |
| Ibrahim | Aboubacar | Ibrahim --> Aboubacar |
| Moussa | Musa | Moussa --> Musa |
| Amadou | Ahmadou | Amadou --> Ahmadou |

### 4.2 Terminaisons variables

| Terminus 1 | Terminus 2 | Exemple |
|-----------|-----------|---------|
| -ou | -o | Zoumarou --> Zoumaro |
| -e accent | -ee | Cisse --> Cisee |
| -a | -aa | Bamba --> Bambaa |
| -lo | -llo | Diallo --> Diallo |

### 4.3 Noms composes

| Forme 1 | Forme 2 | Exemple |
|---------|---------|---------|
| Diallo Sow | Diallo-Sow | Binta Diallo Sow --> Binta Diallo-Sow |
| Toure Diallo | Toure Diallo | Moussa Toure Diallo --> Moussa Toure Diallo |

### 4.4 Variantes geographiques

| Pays | Variante | Exemple |
|------|----------|---------|
| Benin | Yoruba | Ade --> Ade |
| Senegal | Wolof | Xala --> Hala |
| Cote d'Ivoire | Dioula | Kouassi --> Kouacy |

## 5. Implementation technique

### 5.1 Structure du module

```
backend/src/services/matching.js
+-- normalize(name)           # Normalisation de base
+-- calculateExactScore(a, b) # Score exact
+-- calculateFuzzyScore(a, b) # Score fuzzy (Levenshtein + Jaro-Winkler)
+-- calculatePhoneticScore(a, b) # Score phonetique
+-- calculateHybridScore(a, b) # Score combine
+-- checkNameMatch(clientName, sanctionsList) # Verification complete
+-- findBestMatches(clientName, sanctionsList, limit) # Top N matches
```

### 5.2 Fonction principale

```javascript
const matching = {
  // Verifier un client contre toute la liste
  async checkClient(client, sanctionsList, threshold = 0.80) {
    const matches = [];

    for (const sanction of sanctionsList) {
      const score = this.calculateHybridScore(
        client.full_name,
        sanction.name
      );

      // Aussi verifier les alias
      let maxAliasScore = 0;
      if (sanction.aliases) {
        for (const alias of sanction.aliases) {
          const aliasScore = this.calculateHybridScore(
            client.full_name,
            alias
          );
          maxAliasScore = Math.max(maxAliasScore, aliasScore);
        }
      }

      const finalScore = Math.max(score, maxAliasScore);

      if (finalScore >= threshold) {
        matches.push({
          sanction_id: sanction.id,
          sanction_name: sanction.name,
          similarity_score: finalScore,
          algorithm_scores: {
            exact: this.calculateExactScore(client.full_name, sanction.name),
            fuzzy: this.calculateFuzzyScore(client.full_name, sanction.name),
            phonetic: this.calculatePhoneticScore(client.full_name, sanction.name)
          }
        });
      }
    }

    return {
      has_match: matches.length > 0,
      matches: matches.sort((a, b) => b.similarity_score - a.similarity_score)
    };
  },

  // Normalisation
  normalize(name) {
    return name
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Supprimer accents
      .replace(/[^a-z\s]/g, '') // Garder seulement lettres et espaces
      .replace(/\s+/g, ' ') // Espaces multiples --> un seul
      .trim();
  }
};
```

### 5.3 Bibliotheques utilisees

```javascript
// string-similarity pour Levenshtein
const stringSimilarity = require('string-similarity');

// fuse.js pour fuzzy matching avance
const Fuse = require('fuse.js');
```

## 6. Seuils et calibration

| Score | Interpretation | Action |
|-------|----------------|--------|
| 0.90 - 1.00 | Match quasi-certain | Alerte haute priorite |
| 0.80 - 0.89 | Match probable | Alerte a verifier |
| 0.70 - 0.79 | Correspondance possible | Information au compliance officer |
| < 0.70 | Pas de correspondance | Aucune action |

**Seuil configurable :** `data/rules_config.json` --> `similarity_threshold`

## 7. Tests de calibration

### 7.1 Cas positifs (doivent matcher)

| Client | Sanction | Score attendu |
|--------|----------|---------------|
| Amidou Zoumarou | Amidou Zoumarou | 1.00 |
| Hamidou Zoumarrou | Amidou Zoumarou | > 0.80 |
| Amidou Zoumarro | Amidou Zoumarou | > 0.80 |
| Binta Diallo-Sow | Binta Diallo | > 0.80 |
| Moussa Issaka Cisse | Moussa Cisse | > 0.80 |

### 7.2 Cas negatifs (ne doivent PAS matcher)

| Client | Sanction | Score attendu |
|--------|----------|---------------|
| Amadou Kone | Amidou Zoumarou | < 0.70 |
| Fatou Bamba | Moussa Cisse | < 0.50 |
| Ibrahim Toure | Amadou Kone | < 0.50 |

### 7.3 Cas limites (a calibrer)

| Client | Sanction | Score | Decision |
|--------|----------|-------|----------|
| Hamidou Zoumarou | Amidou Zoumarou | ~0.75 | A determiner |

## 8. Ameliorations futures

1. **Apprentissage** : Ajuster les poids selon les retours du compliance officer
2. **Variantes locales** : Enrichir la base de variantes par pays
3. **Noms composes** : Ameliorer la gestion des prenoms composes
4. **Langues locales** : Integrer des dictionnaires en yoruba, wolof, etc.
5. **Performance** : Indexation pour les listes de sanctions volumineuses
